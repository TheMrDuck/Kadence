import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getExternalPlan, deleteExternalPlan, exportExternalPlanToJSON } from '@/lib/services/external-plans';

/**
 * GET /api/external-plans/[planId]
 * Get a single external plan with all details
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ planId: string }> }) {
  try {
    const userId = await requireAuth(request);
    const { planId } = await params;

    const plan = await getExternalPlan(planId, userId);

    if (!plan) {
      return NextResponse.json(
        { error: 'Plan not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: plan,
    });
  } catch (error) {
    console.error('Error fetching plan:', error);
    return NextResponse.json(
      { error: 'Failed to fetch plan' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/external-plans/[planId]
 * Delete an external plan
 */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ planId: string }> }) {
  try {
    const userId = await requireAuth(request);
    const { planId } = await params;

    await deleteExternalPlan(planId, userId);

    return NextResponse.json({
      success: true,
      message: 'Plan deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting plan:', error);

    if (error instanceof Error && error.message === 'Plan not found') {
      return NextResponse.json(
        { error: 'Plan not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to delete plan' },
      { status: 500 }
    );
  }
}
