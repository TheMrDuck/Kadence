import { cache } from 'react';
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { importExternalPlan, getExternalPlans, ExternalPlanDTO } from '@/lib/services/external-plans';

// Wrap getExternalPlans with React.cache() for per-request deduplication
const getCachedExternalPlans = cache((userId: string) =>
  getExternalPlans(userId)
);

/**
 * GET /api/external-plans
 * List all external plans for the authenticated user
 * Uses React.cache() for per-request deduplication
 */
export async function GET(request: NextRequest) {
  try {
    const userId = await requireAuth(request);

    const plans = await getCachedExternalPlans(userId);

    return NextResponse.json({
      success: true,
      data: plans,
      count: plans.length,
    });
  } catch (error) {
    console.error('Error fetching external plans:', error);
    return NextResponse.json(
      { error: 'Failed to fetch plans' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/external-plans
 * Import a new external plan from JSON data
 *
 * Request body:
 * {
 *   "planData": { ... external plan structure ... },
 *   "sourceFile": "optional/path/to/file.json"
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const userId = await requireAuth(request);
    const body = await request.json();

    const { planData, sourceFile } = body;

    if (!planData) {
      return NextResponse.json(
        { error: 'Missing planData in request body' },
        { status: 400 }
      );
    }

    // Validate plan structure
    if (!planData.name || !Array.isArray(planData.weeks)) {
      return NextResponse.json(
        { error: 'Invalid plan structure. Must have name and weeks array.' },
        { status: 400 }
      );
    }

    // Import the plan
    const importedPlan = await importExternalPlan(userId, planData, sourceFile);

    return NextResponse.json(
      {
        success: true,
        message: 'Plan imported successfully',
        data: importedPlan,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error importing external plan:', error);

    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: 'A plan with this name already exists' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to import plan' },
      { status: 500 }
    );
  }
}
