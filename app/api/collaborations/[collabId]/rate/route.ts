import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { rateSubmission, recordDecision } from '@/lib/services/collaborations';

/**
 * POST /api/collaborations/[collabId]/rate
 * Rate a submission in the collaboration
 *
 * Request body:
 * {
 *   "submissionId": string,
 *   "scores": {
 *     "readabilityScore"?: number (1-10),
 *     "robustnessScore"?: number (1-10),
 *     "simplicityScore"?: number (1-10)
 *   },
 *   "reviewerNotes"?: string
 * }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ collabId: string }> }
) {
  try {
    const userId = await requireAuth(request);
    const { collabId } = await params;
    const { submissionId, scores, reviewerNotes } = await request.json();

    if (!submissionId) {
      return NextResponse.json(
        { error: 'Missing submissionId' },
        { status: 400 }
      );
    }

    const updatedSubmission = await rateSubmission(
      submissionId,
      userId,
      scores || {},
      reviewerNotes
    );

    return NextResponse.json(
      {
        success: true,
        message: 'Submission rated',
        data: updatedSubmission,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error rating submission:', error);

    if (error instanceof Error) {
      if (error.message.includes('Unauthorized')) {
        return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 403 }
        );
      }
      if (error.message.includes('Cannot rate your own submission')) {
        return NextResponse.json(
          { error: error.message },
          { status: 400 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Failed to rate submission' },
      { status: 500 }
    );
  }
}
