import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { recordDecision } from '@/lib/services/collaborations';

/**
 * POST /api/collaborations/[collabId]/decide
 * Record the winner and decision for the collaboration
 *
 * Request body:
 * {
 *   "winnerSubmissionId": string,
 *   "hybridFlag": boolean (optional, default false),
 *   "decisionNotes": string (optional)
 * }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ collabId: string }> }
) {
  try {
    const userId = await requireAuth(request);
    const { collabId } = await params;
    const { winnerSubmissionId, hybridFlag, decisionNotes } = await request.json();

    if (!winnerSubmissionId) {
      return NextResponse.json(
        { error: 'Missing winnerSubmissionId' },
        { status: 400 }
      );
    }

    const decision = await recordDecision(
      collabId,
      userId,
      winnerSubmissionId,
      hybridFlag || false,
      decisionNotes
    );

    return NextResponse.json(
      {
        success: true,
        message: 'Decision recorded',
        data: decision,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error recording decision:', error);

    if (error instanceof Error) {
      if (error.message.includes('Unauthorized')) {
        return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 403 }
        );
      }
      if (error.message === 'Invalid submission') {
        return NextResponse.json(
          { error: error.message },
          { status: 400 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Failed to record decision' },
      { status: 500 }
    );
  }
}
