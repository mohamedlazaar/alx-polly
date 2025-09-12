"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { handleError, Errors } from "@/lib/error-handler";
import { PaginatedPollsResponse, PaginationInfo, PollResult } from "../types";

// Input validation and sanitization
function sanitizeInput(input: string): string {
  return input.trim().replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
}

function validatePollInput(question: string, options: string[]): { isValid: boolean; error?: string } {
  if (!question || question.length < 3 || question.length > 500) {
    return { isValid: false, error: "Question must be between 3 and 500 characters." };
  }
  
  if (options.length < 2 || options.length > 10) {
    return { isValid: false, error: "Poll must have between 2 and 10 options." };
  }
  
  for (const option of options) {
    if (!option || option.length < 1 || option.length > 200) {
      return { isValid: false, error: "Each option must be between 1 and 200 characters." };
    }
  }
  
  return { isValid: true };
}

// CREATE POLL
export async function createPoll(formData: FormData) {
  const supabase = await createClient();

  const question = sanitizeInput(formData.get("question") as string);
  const options = formData.getAll("options").filter(Boolean).map(opt => sanitizeInput(opt as string));

  // Validate input
  const validation = validatePollInput(question, options);
  if (!validation.isValid) {
    return { error: validation.error };
  }

  // Get user from session
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) {
    return { error: userError.message };
  }
  if (!user) {
    return { error: "You must be logged in to create a poll." };
  }

  const { error } = await supabase.from("polls").insert([
    {
      user_id: user.id,
      question,
      options,
    },
  ]);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/polls");
  return { error: null };
}

// GET USER POLLS
export async function getUserPolls() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { polls: [], error: "Not authenticated" };

  const { data, error } = await supabase
    .from("polls")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) return { polls: [], error: error.message };
  return { polls: data ?? [], error: null };
}

// GET POLL BY ID
export async function getPollById(id: string) {
  const supabase = await createClient();
  
  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) {
    return { poll: null, error: "Invalid poll ID format." };
  }
  
  const { data, error } = await supabase
    .from("polls")
    .select("*")
    .eq("id", id)
    .single();

  if (error) return { poll: null, error: error.message };
  return { poll: data, error: null };
}

// SUBMIT VOTE
export async function submitVote(pollId: string, optionIndex: number) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Validate poll exists and get poll data
  const { data: poll, error: pollError } = await supabase
    .from("polls")
    .select("*")
    .eq("id", pollId)
    .single();

  if (pollError || !poll) {
    return { error: "Poll not found." };
  }

  // Validate option index
  if (optionIndex < 0 || optionIndex >= poll.options.length) {
    return { error: "Invalid option selected." };
  }

  // Check if user has already voted (if logged in)
  if (user) {
    const { data: existingVote } = await supabase
      .from("votes")
      .select("id")
      .eq("poll_id", pollId)
      .eq("user_id", user.id)
      .single();

    if (existingVote) {
      return { error: "You have already voted on this poll." };
    }
  }

  const { error } = await supabase.from("votes").insert([
    {
      poll_id: pollId,
      user_id: user?.id ?? null,
      option_index: optionIndex,
    },
  ]);

  if (error) return { error: error.message };
  return { error: null };
}

// DELETE POLL
export async function deletePoll(id: string) {
  const supabase = await createClient();
  
  // Get user from session
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) {
    return { error: userError.message };
  }
  if (!user) {
    return { error: "You must be logged in to delete a poll." };
  }

  // Only allow deleting polls owned by the user
  const { error } = await supabase
    .from("polls")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
    
  if (error) return { error: error.message };
  revalidatePath("/polls");
  return { error: null };
}

// UPDATE POLL
export async function updatePoll(pollId: string, formData: FormData) {
  const supabase = await createClient();

  const question = sanitizeInput(formData.get("question") as string);
  const options = formData.getAll("options").filter(Boolean).map(opt => sanitizeInput(opt as string));

  // Validate input
  const validation = validatePollInput(question, options);
  if (!validation.isValid) {
    return { error: validation.error };
  }

  // Get user from session
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) {
    return { error: userError.message };
  }
  if (!user) {
    return { error: "You must be logged in to update a poll." };
  }

  // Only allow updating polls owned by the user
  const { error } = await supabase
    .from("polls")
    .update({ question, options })
    .eq("id", pollId)
    .eq("user_id", user.id);

  if (error) {
    return { error: error.message };
  }

  return { error: null };
}

// GET PAGINATED POLLS
export async function getPaginatedPolls(skip: number = 0, limit: number = 10): Promise<{
  data?: PaginatedPollsResponse;
  error?: string;
}> {
  const supabase = await createClient();

  // Validate pagination parameters
  if (skip < 0) {
    return { error: "Skip parameter must be non-negative" };
  }

  if (limit <= 0 || limit > 100) {
    return { error: "Limit must be between 1 and 100" };
  }

  try {
    // Get total count
    const { count: totalCount, error: countError } = await supabase
      .from("polls")
      .select("*", { count: "exact", head: true });

    if (countError) {
      return { error: countError.message };
    }

    // Get paginated polls
    const { data: polls, error: pollsError } = await supabase
      .from("polls")
      .select("*")
      .order("created_at", { ascending: false })
      .range(skip, skip + limit - 1);

    if (pollsError) {
      return { error: pollsError.message };
    }

    const total = totalCount || 0;
    const hasMore = skip + limit < total;

    const pagination: PaginationInfo = {
      skip,
      limit,
      total,
      has_more: hasMore,
      current_page: Math.floor(skip / limit) + 1
    };

    const response: PaginatedPollsResponse = {
      polls: polls || [],
      pagination
    };

    return { data: response };
  } catch (error) {
    return { error: handleError(error).message };
  }
}

// GET ALL POLLS (for admin or public listing)
export async function getAllPolls(): Promise<{
  polls?: any[];
  error?: string;
}> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("polls")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return { error: error.message };
  }

  return { polls: data || [] };
}

// GET POLL RESULTS WITH VOTE COUNTS
export async function getPollResults(pollId: string): Promise<{
  data?: PollResult;
  error?: string;
}> {
  const supabase = await createClient();

  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(pollId)) {
    return { error: "Invalid poll ID format." };
  }

  try {
    // Get poll data
    const { data: poll, error: pollError } = await supabase
      .from("polls")
      .select("*")
      .eq("id", pollId)
      .single();

    if (pollError || !poll) {
      return { error: "Poll not found." };
    }

    // Get all votes for this poll
    const { data: votes, error: votesError } = await supabase
      .from("votes")
      .select("option_index, user_id")
      .eq("poll_id", pollId);

    if (votesError) {
      return { error: votesError.message };
    }

    // Count votes per option
    const voteCounts = new Map<number, number>();
    votes?.forEach(vote => {
      const count = voteCounts.get(vote.option_index) || 0;
      voteCounts.set(vote.option_index, count + 1);
    });

    const totalVotes = votes?.length || 0;

    // Build results with vote counts and percentages
    const options = poll.options.map((optionText, index) => {
      const votes = voteCounts.get(index) || 0;
      const percentage = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
      
      return {
        index,
        text: optionText,
        votes,
        percentage
      };
    });

    // Check if current user has voted
    const { data: { user } } = await supabase.auth.getUser();
    let userVote: number | undefined;
    
    if (user) {
      const userVoteData = votes?.find(vote => vote.user_id === user.id);
      userVote = userVoteData?.option_index;
    }

    const result: PollResult = {
      poll,
      options,
      total_votes: totalVotes,
      user_vote: userVote
    };

    return { data: result };
  } catch (error) {
    return { error: handleError(error).message };
  }
}
