/**
 * GET /api/users/leaderboard
 * Get top users by collaboration wins
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getLeaderboard } from '@/lib/services/users';
import { handleError, AuthenticationError } from '@/lib/api-errors';

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);

    const limit = request.nextUrl.searchParams.get('limit') || '10';
    const leaderboard = await getLeaderboard(parseInt(limit));

    return NextResponse.json({
      success: true,
      data: leaderboard,
      count: leaderboard.length,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return handleError(new AuthenticationError());
    }
    return handleError(error);
  }
}
