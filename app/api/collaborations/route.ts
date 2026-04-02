import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import {
  createCollaboration,
  getUserCollaborations,
  getUserCollaborationStats,
} from '@/lib/services/collaborations';

/**
 * GET /api/collaborations
 * Get all collaborations for the authenticated user
 * Uses Promise.all() to parallelize independent queries
 */
export async function GET(request: NextRequest) {
  try {
    const userId = await requireAuth(request);

    // Parallelize independent queries with Promise.all()
    const [collaborations, stats] = await Promise.all([
      getUserCollaborations(userId),
      getUserCollaborationStats(userId),
    ]);

    return NextResponse.json({
      success: true,
      data: collaborations,
      stats,
      count: collaborations.length,
    });
  } catch (error) {
    console.error('Error fetching collaborations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch collaborations' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/collaborations
 * Create a new collaboration session
 *
 * Request body:
 * {
 *   "planTaskId": string,
 *   "otherUserId": string
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const userId = await requireAuth(request);
    const { planTaskId, otherUserId } = await request.json();

    if (!planTaskId || !otherUserId) {
      return NextResponse.json(
        { error: 'Missing required fields: planTaskId, otherUserId' },
        { status: 400 }
      );
    }

    const collaboration = await createCollaboration(planTaskId, userId, otherUserId);

    return NextResponse.json(
      {
        success: true,
        message: 'Collaboration created',
        data: collaboration,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating collaboration:', error);

    if (error instanceof Error) {
      if (error.message.includes('Cannot collaborate with yourself')) {
        return NextResponse.json(
          { error: error.message },
          { status: 400 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Failed to create collaboration' },
      { status: 500 }
    );
  }
}
