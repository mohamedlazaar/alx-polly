/**
 * Example usage of the poll client functions.
 * This demonstrates how to use the voting and poll results functions in different scenarios.
 */

import { 
  castVote, 
  getPollResults, 
  formatPollResultsForDisplay,
  hasPollVotes,
  getWinningOptions 
} from './poll-client';

/**
 * Example: Basic voting functionality
 */
export async function exampleBasicVoting() {
  console.log("=== Basic Voting Example ===");
  
  const pollId = "123e4567-e89b-12d3-a456-426614174000";
  const optionIndex = 2; // User selects the 3rd option (0-based index)
  
  const result = await castVote(pollId, optionIndex);
  
  if (result.success) {
    console.log("✅ Vote submitted successfully!");
    console.log(`Message: ${result.message}`);
  } else {
    console.log("❌ Vote failed!");
    console.log(`Error: ${result.error}`);
  }
}

/**
 * Example: Voting with error handling
 */
export async function exampleVotingWithErrorHandling() {
  console.log("\n=== Voting with Error Handling Example ===");
  
  // Test cases for different error scenarios
  const testCases = [
    { pollId: "", optionIndex: 0, description: "Empty poll ID" },
    { pollId: "invalid-id", optionIndex: 0, description: "Invalid poll ID format" },
    { pollId: "123e4567-e89b-12d3-a456-426614174000", optionIndex: -1, description: "Negative option index" },
    { pollId: "123e4567-e89b-12d3-a456-426614174000", optionIndex: 10, description: "Option index out of range" }
  ];
  
  for (const testCase of testCases) {
    console.log(`\nTesting: ${testCase.description}`);
    const result = await castVote(testCase.pollId, testCase.optionIndex);
    
    if (result.success) {
      console.log("✅ Unexpected success");
    } else {
      console.log(`❌ Expected error: ${result.error}`);
    }
  }
}

/**
 * Example: Fetching poll results
 */
export async function exampleFetchPollResults() {
  console.log("\n=== Fetch Poll Results Example ===");
  
  const pollId = "123e4567-e89b-12d3-a456-426614174000";
  
  const result = await getPollResults(pollId);
  
  if (result.success && result.data) {
    console.log("✅ Poll results fetched successfully!");
    
    const formattedResults = formatPollResultsForDisplay(result.data);
    
    console.log(`\nPoll: ${formattedResults.poll.question}`);
    console.log(`Total votes: ${formattedResults.totalVotes}`);
    console.log(`User has voted: ${formattedResults.hasUserVoted}`);
    
    if (formattedResults.hasUserVoted) {
      console.log(`User voted for option: ${formattedResults.userVoteIndex}`);
    }
    
    console.log("\nResults:");
    formattedResults.results.forEach((option, index) => {
      const voteIndicator = option.isUserVote ? " (Your vote)" : "";
      console.log(`${index + 1}. ${option.text}: ${option.votes} votes (${option.percentage}%)${voteIndicator}`);
    });
    
    // Check for winning options
    const winningOptions = getWinningOptions(result.data);
    if (winningOptions.length > 0) {
      console.log(`\n🏆 Winning option(s): ${winningOptions.map(opt => opt.text).join(", ")}`);
    }
    
  } else {
    console.log("❌ Failed to fetch poll results!");
    console.log(`Error: ${result.error}`);
  }
}

/**
 * Example: Complete voting workflow
 */
export async function exampleCompleteVotingWorkflow() {
  console.log("\n=== Complete Voting Workflow Example ===");
  
  const pollId = "123e4567-e89b-12d3-a456-426614174000";
  
  // Step 1: Fetch initial poll results
  console.log("Step 1: Fetching initial poll results...");
  const initialResults = await getPollResults(pollId);
  
  if (!initialResults.success) {
    console.log(`❌ Failed to fetch poll: ${initialResults.error}`);
    return;
  }
  
  console.log(`Initial total votes: ${initialResults.data!.total_votes}`);
  console.log(`User has already voted: ${initialResults.data!.user_vote !== undefined}`);
  
  // Step 2: Cast a vote (if user hasn't voted)
  if (initialResults.data!.user_vote === undefined) {
    console.log("\nStep 2: Casting vote...");
    const voteResult = await castVote(pollId, 1); // Vote for option 1
    
    if (voteResult.success) {
      console.log("✅ Vote cast successfully!");
      
      // Step 3: Fetch updated results
      console.log("\nStep 3: Fetching updated results...");
      const updatedResults = await getPollResults(pollId);
      
      if (updatedResults.success) {
        console.log(`Updated total votes: ${updatedResults.data!.total_votes}`);
        console.log(`User's vote: Option ${updatedResults.data!.user_vote}`);
      }
    } else {
      console.log(`❌ Vote failed: ${voteResult.error}`);
    }
  } else {
    console.log("User has already voted, skipping vote step.");
  }
}

/**
 * Example: Poll results analysis
 */
export async function examplePollResultsAnalysis() {
  console.log("\n=== Poll Results Analysis Example ===");
  
  const pollId = "123e4567-e89b-12d3-a456-426614174000";
  
  const result = await getPollResults(pollId);
  
  if (!result.success || !result.data) {
    console.log(`❌ Failed to fetch poll results: ${result.error}`);
    return;
  }
  
  const pollData = result.data;
  
  // Basic analysis
  console.log(`📊 Poll Analysis for: ${pollData.poll.question}`);
  console.log(`Total votes: ${pollData.total_votes}`);
  console.log(`Number of options: ${pollData.options.length}`);
  
  // Check if poll has votes
  if (hasPollVotes(pollData)) {
    console.log("✅ Poll has received votes");
    
    // Find winning options
    const winners = getWinningOptions(pollData);
    console.log(`🏆 Winner(s): ${winners.map(w => w.text).join(", ")}`);
    
    // Calculate statistics
    const totalVotes = pollData.total_votes;
    const optionStats = pollData.options.map(option => ({
      text: option.text,
      votes: option.votes,
      percentage: option.percentage,
      isWinner: winners.some(w => w.index === option.index)
    }));
    
    // Sort by votes (descending)
    optionStats.sort((a, b) => b.votes - a.votes);
    
    console.log("\n📈 Results (sorted by votes):");
    optionStats.forEach((option, index) => {
      const rank = index + 1;
      const winnerIcon = option.isWinner ? "🥇" : "";
      console.log(`${rank}. ${option.text}: ${option.votes} votes (${option.percentage}%) ${winnerIcon}`);
    });
    
  } else {
    console.log("📭 Poll has no votes yet");
  }
}

/**
 * Example: React component usage pattern
 */
export function exampleReactComponentUsage() {
  console.log("\n=== React Component Usage Pattern ===");
  
  // This shows how you might use these functions in a React component
  const exampleCode = `
import { useState, useEffect } from 'react';
import { castVote, getPollResults, formatPollResultsForDisplay } from '@/lib/poll-client';

export function PollVotingComponent({ pollId }: { pollId: string }) {
  const [pollData, setPollData] = useState(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isVoting, setIsVoting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPollResults();
  }, [pollId]);

  const loadPollResults = async () => {
    const result = await getPollResults(pollId);
    if (result.success) {
      setPollData(result.data);
    } else {
      setError(result.error || 'Failed to load poll');
    }
  };

  const handleVote = async () => {
    if (selectedOption === null) return;
    
    setIsVoting(true);
    setError(null);
    
    const result = await castVote(pollId, selectedOption);
    
    if (result.success) {
      // Reload results to show updated vote counts
      await loadPollResults();
    } else {
      setError(result.error || 'Failed to cast vote');
    }
    
    setIsVoting(false);
  };

  if (!pollData) {
    return <div>Loading poll...</div>;
  }

  const formatted = formatPollResultsForDisplay(pollData);

  return (
    <div>
      <h2>{formatted.poll.question}</h2>
      
      {formatted.hasUserVoted ? (
        <div>
          <h3>Results:</h3>
          {formatted.results.map((option, index) => (
            <div key={index}>
              {option.text}: {option.votes} votes ({option.percentage}%)
              {option.isUserVote && " (Your vote)"}
            </div>
          ))}
        </div>
      ) : (
        <div>
          {formatted.poll.options.map((option, index) => (
            <button
              key={index}
              onClick={() => setSelectedOption(index)}
              className={selectedOption === index ? 'selected' : ''}
            >
              {option}
            </button>
          ))}
          <button onClick={handleVote} disabled={isVoting}>
            {isVoting ? 'Voting...' : 'Vote'}
          </button>
        </div>
      )}
      
      {error && <div className="error">{error}</div>}
    </div>
  );
}`;

  console.log("Example React component code:");
  console.log(exampleCode);
}

// Main function to run all examples
export async function runAllPollClientExamples() {
  console.log("Poll Client Functions Examples");
  console.log("=".repeat(50));
  
  try {
    await exampleBasicVoting();
    await exampleVotingWithErrorHandling();
    await exampleFetchPollResults();
    await exampleCompleteVotingWorkflow();
    await examplePollResultsAnalysis();
    exampleReactComponentUsage();
  } catch (error) {
    console.error("Error running examples:", error);
  }
  
  console.log("\nNote: Update the pollId variables with actual poll IDs from your database before running these examples.");
}

// Export individual functions for selective usage
export {
  exampleBasicVoting,
  exampleVotingWithErrorHandling,
  exampleFetchPollResults,
  exampleCompleteVotingWorkflow,
  examplePollResultsAnalysis,
  exampleReactComponentUsage
};
