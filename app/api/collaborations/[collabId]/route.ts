import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import {
  getCollaboration,
  submitSolution,
  rateSubmission,
  recordDecision,
} from '@/lib/services/collaborations';

/**
 * GET /api/collaborations/[collabId]
 * Get a single collaboration with all submissions
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ collabId: string }> }
) {
  try {
    const userId = await requireAuth(request);
    const { collabId } = await params;

    const collaboration = await getCollaboration(collabId, userId);

    return NextResponse.json({
      success: true,
      data: collaboration,
    });
  } catch (error) {
    console.error('Error fetching collaboration:', error);

    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to fetch collaboration' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/collaborations/[collabId]/submit
 * Submit a solution for the collaboration
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ collabId: string }> }
) {
  try {
    const userId = await requireAuth(request);
    const { collabId } = await params;
    const { artifacts, notes } = await request.json();

    if (!artifacts) {
      return NextResponse.json(
        { error: 'Missing artifacts field' },
        { status: 400 }
      );
    }

    const submission = await submitSolution(collabId, userId, artifacts, notes);

    return NextResponse.json(
      {
        success: true,
        message: 'Solution submitted',
        data: submission,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error submitting solution:', error);

    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to submit solution' },
      { status: 500 }
    );
  }
}
