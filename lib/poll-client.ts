/**
 * Client-side utilities for fetching poll data.
 * This provides functions for client components to fetch polls with pagination.
 */

import { Poll, PaginatedPollsResponse, PaginationInfo, PollResult } from '@/app/lib/types';

// Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

/**
 * Client-side function to fetch paginated polls
 * This would typically call a Next.js API route
 */
export async function fetchPollsClient(
  skip: number = 0,
  limit: number = 10
): Promise<{
  success: boolean;
  data?: PaginatedPollsResponse;
  error?: string;
}> {
  try {
    // In a real implementation, this would call a Next.js API route
    // For now, we'll return a mock response structure
    return {
      success: false,
      error: "Client-side polling not implemented. Use server actions instead."
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Utility function to format poll data for display
 */
export function formatPollForDisplay(poll: Poll) {
  return {
    id: poll.id,
    question: poll.question,
    options: poll.options,
    author: poll.user_id,
    createdAt: new Date(poll.created_at).toLocaleDateString(),
    optionCount: poll.options.length
  };
}

/**
 * Utility function to search polls by question
 */
export function searchPolls(polls: Poll[], searchTerm: string): Poll[] {
  if (!searchTerm.trim()) return polls;
  
  const term = searchTerm.toLowerCase();
  return polls.filter(poll => 
    poll.question.toLowerCase().includes(term) ||
    poll.options.some(option => option.toLowerCase().includes(term))
  );
}

/**
 * Utility function to sort polls
 */
export function sortPolls(
  polls: Poll[], 
  sortBy: 'newest' | 'oldest' | 'most_options' | 'least_options'
): Poll[] {
  const sorted = [...polls];
  
  switch (sortBy) {
    case 'newest':
      return sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    case 'oldest':
      return sorted.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    case 'most_options':
      return sorted.sort((a, b) => b.options.length - a.options.length);
    case 'least_options':
      return sorted.sort((a, b) => a.options.length - b.options.length);
    default:
      return sorted;
  }
}

/**
 * Utility function to validate poll structure
 */
export function validatePollStructure(poll: any): poll is Poll {
  if (!poll || typeof poll !== 'object') return false;

  const requiredFields = ['id', 'question', 'options', 'user_id', 'created_at'];
  
  for (const field of requiredFields) {
    if (!(field in poll)) return false;
  }

  // Validate field types
  if (typeof poll.id !== 'string' || !poll.id) return false;
  if (typeof poll.question !== 'string' || !poll.question) return false;
  if (!Array.isArray(poll.options) || poll.options.length === 0) return false;
  if (typeof poll.user_id !== 'string' || !poll.user_id) return false;
  if (typeof poll.created_at !== 'string') return false;

  return true;
}

/**
 * Utility function to calculate pagination info
 */
export function calculatePagination(
  currentSkip: number,
  limit: number,
  total: number
): PaginationInfo {
  return {
    skip: currentSkip,
    limit,
    total,
    has_more: currentSkip + limit < total,
    current_page: Math.floor(currentSkip / limit) + 1
  };
}

/**
 * 🗳️ Client-side function to cast a vote on an existing poll.
 * 
 * This function handles the voting process by calling the server action,
 * providing proper error handling and user feedback.
 * 
 * @param pollId - The unique identifier of the poll
 * @param optionIndex - The zero-based index of the selected option
 * @returns Promise with success status and error message if applicable
 */
export async function castVote(
  pollId: string,
  optionIndex: number
): Promise<{
  success: boolean;
  error?: string;
  message?: string;
}> {
  try {
    // Validate inputs
    if (!pollId || typeof pollId !== 'string') {
      return {
        success: false,
        error: 'Invalid poll ID provided'
      };
    }

    if (typeof optionIndex !== 'number' || optionIndex < 0) {
      return {
        success: false,
        error: 'Invalid option index provided'
      };
    }

    // Import the server action dynamically to avoid issues with 'use server'
    const { submitVote } = await import('@/app/lib/actions/poll-actions');
    
    // Call the server action
    const result = await submitVote(pollId, optionIndex);

    if (result.error) {
      return {
        success: false,
        error: result.error
      };
    }

    return {
      success: true,
      message: 'Vote submitted successfully!'
    };

  } catch (error) {
    console.error('Error casting vote:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred while voting'
    };
  }
}

/**
 * 📊 Client-side function to retrieve poll results with vote counts and percentages.
 * 
 * This function fetches comprehensive poll results including vote counts,
 * percentages, and whether the current user has already voted.
 * 
 * @param pollId - The unique identifier of the poll
 * @returns Promise with poll results data or error information
 */
export async function getPollResults(
  pollId: string
): Promise<{
  success: boolean;
  data?: PollResult;
  error?: string;
}> {
  try {
    // Validate poll ID
    if (!pollId || typeof pollId !== 'string') {
      return {
        success: false,
        error: 'Invalid poll ID provided'
      };
    }

    // Import the server action dynamically
    const { getPollResults } = await import('@/app/lib/actions/poll-actions');
    
    // Call the server action
    const result = await getPollResults(pollId);

    if (result.error) {
      return {
        success: false,
        error: result.error
      };
    }

    return {
      success: true,
      data: result.data
    };

  } catch (error) {
    console.error('Error fetching poll results:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred while fetching poll results'
    };
  }
}

/**
 * Utility function to format poll results for display
 */
export function formatPollResultsForDisplay(results: PollResult) {
  return {
    poll: {
      id: results.poll.id,
      question: results.poll.question,
      options: results.poll.options,
      author: results.poll.user_id,
      createdAt: new Date(results.poll.created_at).toLocaleDateString()
    },
    results: results.options.map(option => ({
      text: option.text,
      votes: option.votes,
      percentage: option.percentage,
      isUserVote: option.index === results.user_vote
    })),
    totalVotes: results.total_votes,
    hasUserVoted: results.user_vote !== undefined,
    userVoteIndex: results.user_vote
  };
}

/**
 * Utility function to check if a poll has any votes
 */
export function hasPollVotes(results: PollResult): boolean {
  return results.total_votes > 0;
}

/**
 * Utility function to get the winning option(s) - handles ties
 */
export function getWinningOptions(results: PollResult) {
  if (results.total_votes === 0) return [];
  
  const maxVotes = Math.max(...results.options.map(option => option.votes));
  return results.options.filter(option => option.votes === maxVotes);
}
