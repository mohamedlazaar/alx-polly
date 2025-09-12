// User types
export interface User {
  id: string;
  name: string;
  email: string;
  image?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Poll types - matching actual database structure
export interface Poll {
  id: string;
  question: string;
  options: string[];
  user_id: string;
  created_at: string;
}

// Legacy poll types for backward compatibility
export interface PollOption {
  id: string;
  text: string;
  votes: number;
}

export interface LegacyPoll {
  id: string;
  title: string;
  description?: string;
  options: PollOption[];
  createdBy: string; // User ID
  createdAt: Date;
  updatedAt: Date;
  endDate?: Date;
  settings: PollSettings;
}

export interface PollSettings {
  allowMultipleVotes: boolean;
  requireAuthentication: boolean;
}

// Vote types
export interface Vote {
  id: string;
  poll_id: string;
  user_id: string | null;
  option_index: number;
  created_at: string;
}

// Poll results types
export interface PollResult {
  poll: Poll;
  options: Array<{
    index: number;
    text: string;
    votes: number;
    percentage: number;
  }>;
  total_votes: number;
  user_vote?: number; // Index of user's vote if they voted
}

// Form types
export interface CreatePollFormData {
  title: string;
  description?: string;
  options: string[];
  settings: PollSettings;
  endDate?: string;
}

export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  name: string;
  email: string;
  password: string;
}

// Pagination types
export interface PaginationInfo {
  skip: number;
  limit: number;
  total: number;
  has_more: boolean;
  current_page: number;
}

export interface PaginatedPollsResponse {
  polls: Poll[];
  pagination: PaginationInfo;
}