// Secure error handling to prevent information disclosure
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

export function handleError(error: unknown): { message: string; statusCode: number } {
  // Log the full error for debugging (server-side only)
  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', error);
  }

  // Don't expose internal errors to clients
  if (error instanceof AppError) {
    return {
      message: error.message,
      statusCode: error.statusCode,
    };
  }

  // Generic error message for unknown errors
  return {
    message: 'An unexpected error occurred. Please try again.',
    statusCode: 500,
  };
}

// Common error types
export const Errors = {
  UNAUTHORIZED: new AppError('Unauthorized access', 401),
  FORBIDDEN: new AppError('Access forbidden', 403),
  NOT_FOUND: new AppError('Resource not found', 404),
  VALIDATION_ERROR: new AppError('Invalid input provided', 400),
  RATE_LIMIT_EXCEEDED: new AppError('Too many requests', 429),
  INTERNAL_ERROR: new AppError('Internal server error', 500),
};
