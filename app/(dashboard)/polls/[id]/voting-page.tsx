'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  castVote, 
  getPollResults, 
  formatPollResultsForDisplay,
  hasPollVotes,
  getWinningOptions 
} from '@/lib/poll-client';
import { PollResult } from '@/app/lib/types';

interface PollVotingPageProps {
  pollId: string;
}

export default function PollVotingPage({ pollId }: PollVotingPageProps) {
  const [pollData, setPollData] = useState<PollResult | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isVoting, setIsVoting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    loadPollResults();
  }, [pollId]);

  const loadPollResults = async () => {
    setIsLoading(true);
    setError(null);
    
    const result = await getPollResults(pollId);
    
    if (result.success && result.data) {
      setPollData(result.data);
      // If user has already voted, show their selection
      if (result.data.user_vote !== undefined) {
        setSelectedOption(result.data.user_vote);
      }
    } else {
      setError(result.error || 'Failed to load poll');
    }
    
    setIsLoading(false);
  };

  const handleVote = async () => {
    if (selectedOption === null || !pollData) return;
    
    setIsVoting(true);
    setError(null);
    setSuccessMessage(null);
    
    const result = await castVote(pollId, selectedOption);
    
    if (result.success) {
      setSuccessMessage(result.message || 'Vote submitted successfully!');
      // Reload results to show updated vote counts
      await loadPollResults();
    } else {
      setError(result.error || 'Failed to cast vote');
    }
    
    setIsVoting(false);
  };

  const getPercentage = (votes: number, total: number) => {
    if (total === 0) return 0;
    return Math.round((votes / total) * 100);
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">Loading poll...</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!pollData) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Alert>
          <AlertDescription>Poll not found.</AlertDescription>
        </Alert>
      </div>
    );
  }

  const formatted = formatPollResultsForDisplay(pollData);
  const hasVotes = hasPollVotes(pollData);
  const winningOptions = getWinningOptions(pollData);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{formatted.poll.question}</CardTitle>
          <CardDescription>
            Created by {formatted.poll.author.slice(0, 8)}... on {formatted.poll.createdAt}
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {successMessage && (
            <Alert className="mb-4">
              <AlertDescription>{successMessage}</AlertDescription>
            </Alert>
          )}

          {formatted.hasUserVoted ? (
            // Show results
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Poll Results</h3>
                <span className="text-sm text-slate-500">
                  {formatted.totalVotes} total vote{formatted.totalVotes !== 1 ? 's' : ''}
                </span>
              </div>
              
              {hasVotes ? (
                <div className="space-y-3">
                  {formatted.results.map((option, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className={`font-medium ${option.isUserVote ? 'text-blue-600' : ''}`}>
                          {option.text}
                          {option.isUserVote && ' (Your vote)'}
                        </span>
                        <span className="text-sm text-slate-600">
                          {option.percentage}% ({option.votes} vote{option.votes !== 1 ? 's' : ''})
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-3">
                        <div 
                          className={`h-3 rounded-full transition-all duration-300 ${
                            option.isUserVote ? 'bg-blue-600' : 'bg-slate-400'
                          }`}
                          style={{ width: `${option.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  
                  {winningOptions.length > 0 && (
                    <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                      <div className="flex items-center">
                        <span className="text-yellow-800 font-medium">
                          🏆 Winner{winningOptions.length > 1 ? 's' : ''}: {winningOptions.map(w => w.text).join(', ')}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <p>No votes yet. Be the first to vote!</p>
                </div>
              )}
            </div>
          ) : (
            // Show voting interface
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Select your choice:</h3>
              
              <div className="space-y-2">
                {formatted.poll.options.map((option, index) => (
                  <div 
                    key={index}
                    className={`p-4 border rounded-lg cursor-pointer transition-all ${
                      selectedOption === index 
                        ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200' 
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                    onClick={() => setSelectedOption(index)}
                  >
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full border-2 mr-3 ${
                        selectedOption === index 
                          ? 'border-blue-500 bg-blue-500' 
                          : 'border-slate-300'
                      }`}>
                        {selectedOption === index && (
                          <div className="w-2 h-2 bg-white rounded-full m-0.5" />
                        )}
                      </div>
                      <span className="font-medium">{option}</span>
                    </div>
                  </div>
                ))}
              </div>
              
              <Button 
                onClick={handleVote} 
                disabled={selectedOption === null || isVoting}
                className="w-full"
                size="lg"
              >
                {isVoting ? 'Submitting Vote...' : 'Submit Vote'}
              </Button>
            </div>
          )}
        </CardContent>
        
        <CardFooter className="text-sm text-slate-500 flex justify-between">
          <span>Poll ID: {formatted.poll.id}</span>
          <span>Created on {formatted.poll.createdAt}</span>
        </CardFooter>
      </Card>
    </div>
  );
}
