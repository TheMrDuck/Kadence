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
    if (error instanceof Error && error.message === 'Unauthorized') {
      return handleError(new AuthenticationError());
    }
    return handleError(error);
  }
}
