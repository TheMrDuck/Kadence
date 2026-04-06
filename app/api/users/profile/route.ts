/**
 * GET /api/users/profile
 * Get the current user's profile with stats
 * Uses React.cache() for per-request deduplication
 */

import { cache } from 'react';
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getUserProfile } from '@/lib/services/users';
import { handleError, AuthenticationError } from '@/lib/api-errors';

// Wrap getUserProfile with React.cache() for per-request deduplication
// If the same userId is requested multiple times in one request, only fetch once
const getCachedUserProfile = cache((userId: string) =>
  getUserProfile(userId)
);

export async function GET(request: NextRequest) {
  try {
    const userId = await requireAuth(request);
    const profile = await getCachedUserProfile(userId);

    return NextResponse.json({
      success: true,
      data: profile,
    });
  } catch (error) {
    // Handle specific auth errors with proper 401 status
    if (error instanceof Error) {
      const message = error.message;
      if (message === 'Unauthorized' || 
          message.includes('Token expired') ||
          message.includes('User account deleted') ||
          message.includes('log in again')) {
        return NextResponse.json(
          { success: false, error: 'Authentication required' },
          { status: 401 }
        );
      }
    }
    return handleError(error);
  }
}
