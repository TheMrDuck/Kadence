/**
 * GET /api/users/profile
 * Get the current user's profile with stats
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getUserProfile } from '@/lib/services/users';
import { handleError, AuthenticationError } from '@/lib/api-errors';

export async function GET(request: NextRequest) {
  try {
    const userId = await requireAuth(request);
    const profile = await getUserProfile(userId);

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
