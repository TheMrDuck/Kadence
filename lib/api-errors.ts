/**
 * API Error Handling Utilities
 * Centralized error handling for consistent error responses
 */

import { NextResponse } from 'next/server';

export class APIError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'APIError';
  }
}

export class ValidationError extends APIError {
  constructor(message: string, details?: Record<string, any>) {
    super(400, message, details);
    this.name = 'ValidationError';
  }
}

export class AuthenticationError extends APIError {
  constructor(message = 'Authentication required') {
    super(401, message);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends APIError {
  constructor(message = 'You do not have permission to access this resource') {
    super(403, message);
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends APIError {
  constructor(resource: string) {
    super(404, `${resource} not found`);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends APIError {
  constructor(message: string) {
    super(409, message);
    this.name = 'ConflictError';
  }
}

export class RateLimitError extends APIError {
  constructor(message = 'Too many requests. Please try again later.', retryAfterSeconds?: number) {
    super(429, message, retryAfterSeconds ? { retryAfter: retryAfterSeconds } : undefined);
    this.name = 'RateLimitError';
  }
}

export class ServerError extends APIError {
  constructor(message = 'Internal server error') {
    super(500, message);
    this.name = 'ServerError';
  }
}

/**
 * Handle API errors consistently
 */
export function handleError(error: unknown): NextResponse {
  console.error('API Error:', error);

  // APIError instances (custom)
  if (error instanceof APIError) {
    return NextResponse.json(
      {
        error: error.message,
        ...(error.details && { details: error.details }),
      },
      { status: error.statusCode }
    );
  }

  // Zod validation errors
  if (error && typeof error === 'object' && 'issues' in error && Array.isArray((error as any).issues)) {
    const zodError = error as any;
    const formatted = zodError.issues.map((issue: any) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    return NextResponse.json(
      { error: 'Validation failed', details: formatted },
      { status: 400 }
    );
  }

  // SyntaxError (malformed JSON)
  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { error: 'Invalid request body' },
      { status: 400 }
    );
  }

  // Generic error fallback
  return NextResponse.json(
    { error: 'Internal server error' },
    { status: 500 }
  );
}

/**
 * Validate required fields in request body
 */
export function validateRequiredFields(
  data: Record<string, any>,
  fields: string[]
): { valid: boolean; error?: ValidationError } {
  const missing = fields.filter((field) => !data[field]);

  if (missing.length > 0) {
    return {
      valid: false,
      error: new ValidationError('Missing required fields', {
        missing,
        provided: Object.keys(data),
      }),
    };
  }

  return { valid: true };
}

/**
 * Validate score values (1-10)
 */
export function validateScores(scores: Record<string, number>): {
  valid: boolean;
  error?: ValidationError;
} {
  const minScore = 1;
  const maxScore = 10;

  for (const [key, value] of Object.entries(scores)) {
    if (typeof value !== 'number' || value < minScore || value > maxScore) {
      return {
        valid: false,
        error: new ValidationError('Invalid score value', {
          field: key,
          value,
          min: minScore,
          max: maxScore,
        }),
      };
    }
  }

  return { valid: true };
}

/**
 * Validate email format
 */
export function validateEmail(email: string): {
  valid: boolean;
  error?: ValidationError;
} {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(email)) {
    return {
      valid: false,
      error: new ValidationError('Invalid email format', { email }),
    };
  }

  return { valid: true };
}

/**
 * Ensure user has authorization for resource
 */
export function checkAuthorization(
  resourceOwnerId: string,
  requestUserId: string,
  collaboratorIds?: string[]
): { authorized: boolean; error?: AuthorizationError } {
  const isOwner = resourceOwnerId === requestUserId;
  const isCollaborator = collaboratorIds?.includes(requestUserId);

  if (!isOwner && !isCollaborator) {
    return {
      authorized: false,
      error: new AuthorizationError(),
    };
  }

  return { authorized: true };
}

/**
 * Shared API route handler wrapper
 * - Catches all errors and returns consistent JSON responses
 * - Handles Zod validation errors automatically
 * - Handles SyntaxError (malformed JSON) automatically
 */
type RouteHandler = (req: Request, context?: any) => Promise<NextResponse>;

export function withApiHandler(handler: RouteHandler): RouteHandler {
  return async (req: Request, context?: any) => {
    try {
      return await handler(req, context);
    } catch (error: unknown) {
      return handleError(error);
    }
  };
}
