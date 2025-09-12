/**
 * Test snippet for the poll client functions.
 * This demonstrates basic usage and can be used for testing.
 */

import { castVote, getPollResults, formatPollResultsForDisplay } from './poll-client';

/**
 * Test snippet: Basic voting and results retrieval
 * 
 * This example shows how to:
 * 1. Cast a vote on a poll
 * 2. Retrieve poll results with vote counts
 * 3. Format results for display
 */
export async function testPollClientFunctions() {
  // Replace with an actual poll ID from your database
  const testPollId = "123e4567-e89b-12d3-a456-426614174000";
  
  console.log("🧪 Testing Poll Client Functions");
  console.log("=".repeat(40));
  
  try {
    // Step 1: Fetch poll results
    console.log("1. Fetching poll results...");
    const resultsResponse = await getPollResults(testPollId);
    
    if (resultsResponse.success && resultsResponse.data) {
      console.log("✅ Poll results fetched successfully");
      
      const formatted = formatPollResultsForDisplay(resultsResponse.data);
      console.log(`   Poll: ${formatted.poll.question}`);
      console.log(`   Total votes: ${formatted.totalVotes}`);
      console.log(`   User has voted: ${formatted.hasUserVoted}`);
      
      // Step 2: Cast a vote (if user hasn't voted)
      if (!formatted.hasUserVoted) {
        console.log("\n2. Casting vote...");
        const voteResponse = await castVote(testPollId, 0); // Vote for first option
        
        if (voteResponse.success) {
          console.log("✅ Vote cast successfully");
          console.log(`   Message: ${voteResponse.message}`);
          
          // Step 3: Fetch updated results
          console.log("\n3. Fetching updated results...");
          const updatedResults = await getPollResults(testPollId);
          
          if (updatedResults.success && updatedResults.data) {
            const updatedFormatted = formatPollResultsForDisplay(updatedResults.data);
            console.log("✅ Updated results fetched");
            console.log(`   New total votes: ${updatedFormatted.totalVotes}`);
            console.log(`   User's vote: Option ${updatedFormatted.userVoteIndex}`);
          }
        } else {
          console.log("❌ Vote failed");
          console.log(`   Error: ${voteResponse.error}`);
        }
      } else {
        console.log("2. User has already voted, skipping vote step");
        console.log(`   User voted for option: ${formatted.userVoteIndex}`);
      }
      
    } else {
      console.log("❌ Failed to fetch poll results");
      console.log(`   Error: ${resultsResponse.error}`);
    }
    
  } catch (error) {
    console.error("❌ Test failed with error:", error);
  }
  
  console.log("\n" + "=".repeat(40));
  console.log("Test completed!");
}

/**
 * Quick test for error handling
 */
export async function testErrorHandling() {
  console.log("\n🧪 Testing Error Handling");
  console.log("=".repeat(30));
  
  // Test invalid poll ID
  console.log("Testing invalid poll ID...");
  const invalidResult = await getPollResults("invalid-id");
  console.log(`Result: ${invalidResult.success ? 'Unexpected success' : 'Expected failure'}`);
  console.log(`Error: ${invalidResult.error}`);
  
  // Test invalid vote
  console.log("\nTesting invalid vote...");
  const invalidVote = await castVote("valid-id", -1);
  console.log(`Result: ${invalidVote.success ? 'Unexpected success' : 'Expected failure'}`);
  console.log(`Error: ${invalidVote.error}`);
}

// Run tests if this file is executed directly
if (typeof window === 'undefined') {
  // Node.js environment
  testPollClientFunctions()
    .then(() => testErrorHandling())
    .catch(console.error);
}
