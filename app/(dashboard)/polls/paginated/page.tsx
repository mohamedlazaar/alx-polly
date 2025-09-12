import { Suspense } from 'react';
import { getPaginatedPolls } from '@/app/lib/actions/poll-actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

interface PaginatedPollsPageProps {
  searchParams: {
    skip?: string;
    limit?: string;
  };
}

export default async function PaginatedPollsPage({ searchParams }: PaginatedPollsPageProps) {
  const skip = parseInt(searchParams.skip || '0');
  const limit = parseInt(searchParams.limit || '10');

  const { data, error } = await getPaginatedPolls(skip, limit);

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Polls</h1>
        </div>
        <div className="text-red-500">Error: {error}</div>
      </div>
    );
  }

  const { polls, pagination } = data!;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">All Polls</h1>
        <Button asChild>
          <Link href="/create">Create New Poll</Link>
        </Button>
      </div>

      {/* Pagination Info */}
      <div className="text-sm text-slate-500">
        Showing {polls.length} of {pagination.total} polls
        {pagination.total > 0 && (
          <> (Page {pagination.current_page})</>
        )}
      </div>

      {/* Polls Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {polls.length > 0 ? (
          polls.map((poll) => (
            <Card key={poll.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="text-lg line-clamp-2">{poll.question}</CardTitle>
                <CardDescription>
                  {poll.options.length} options • Created by {poll.user_id.slice(0, 8)}...
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Options:</h4>
                  <ul className="text-sm text-slate-600 space-y-1">
                    {poll.options.slice(0, 3).map((option, index) => (
                      <li key={index} className="truncate">
                        {index + 1}. {option}
                      </li>
                    ))}
                    {poll.options.length > 3 && (
                      <li className="text-slate-400">
                        ... and {poll.options.length - 3} more
                      </li>
                    )}
                  </ul>
                </div>
                <div className="mt-4">
                  <Button asChild size="sm" className="w-full">
                    <Link href={`/polls/${poll.id}`}>View Poll</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center col-span-full">
            <h2 className="text-xl font-semibold mb-2">No polls found</h2>
            <p className="text-slate-500 mb-6">No polls are available at the moment</p>
            <Button asChild>
              <Link href="/create">Create First Poll</Link>
            </Button>
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {pagination.total > 0 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-slate-500">
            Page {pagination.current_page} of {Math.ceil(pagination.total / limit)}
          </div>
          <div className="flex gap-2">
            {skip > 0 && (
              <Button asChild variant="outline">
                <Link href={`/polls/paginated?skip=${Math.max(0, skip - limit)}&limit=${limit}`}>
                  Previous
                </Link>
              </Button>
            )}
            {pagination.has_more && (
              <Button asChild variant="outline">
                <Link href={`/polls/paginated?skip=${skip + limit}&limit=${limit}`}>
                  Next
                </Link>
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
