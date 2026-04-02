/**
 * GET /api/users/history
 * Get current user's collaboration history
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getUserCollaborationHistory } from '@/lib/services/users';
import { handleError, AuthenticationError } from '@/lib/api-errors';

export async function GET(request: NextRequest) {
  try {
    const userId = await requireAuth(request);
    const history = await getUserCollaborationHistory(userId);

    return NextResponse.json({
      success: true,
      data: history,
      count: history.length,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return handleError(new AuthenticationError());
    }
    return handleError(error);
  }
}
