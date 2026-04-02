import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * POST /api/plan-tasks/[taskId]/convert
 * Convert a PlanTask to either a Goal or TodoItem
 *
 * Request body:
 * {
 *   "conversionType": "goal" | "todo",
 *   "taskData": {
 *     "title": string,
 *     "description": string,
 *     "skillsLearned": string[],
 *     "estimatedMinutes": number
 *   }
 * }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const userId = await requireAuth(request);
    const { taskId } = await params;
    const { conversionType, taskData } = await request.json();

    if (!conversionType || !['goal', 'todo'].includes(conversionType)) {
      return NextResponse.json(
        { error: 'Invalid conversionType. Must be "goal" or "todo".' },
        { status: 400 }
      );
    }

    // Verify task exists and user has access
    const planTask = await prisma.planTask.findUnique({
      where: { id: taskId },
      include: {
        planProject: {
          include: {
            planWeek: {
              include: {
                externalPlan: true,
              },
            },
          },
        },
      },
    });

    if (!planTask) {
      return NextResponse.json(
        { error: 'Plan task not found' },
        { status: 404 }
      );
    }

    // Verify user owns the plan
    if (planTask.planProject.planWeek.externalPlan.userId !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Check if already tracked
    const existingTracking = await prisma.planTaskTracking.findUnique({
      where: {
        planTaskId_userId: {
          planTaskId: taskId,
          userId,
        },
      },
    });

    if (existingTracking?.linkedGoalId || existingTracking?.linkedTodoId) {
      return NextResponse.json(
        { error: 'Task already linked to a Goal or Todo' },
        { status: 409 }
      );
    }

    let linkedGoalId: string | null = null;
    let linkedTodoId: string | null = null;

    if (conversionType === 'goal') {
      // Create Goal from PlanTask
      const goal = await prisma.goal.create({
        data: {
          userId,
          name: taskData.title,
          description: taskData.description,
          category: 'External Plan',
          type: 'SATELLITE',
          cognitiveLoad: taskData.estimatedMinutes
            ? taskData.estimatedMinutes > 90
              ? 'HEAVY'
              : taskData.estimatedMinutes > 45
                ? 'MEDIUM'
                : 'LIGHT'
            : 'MEDIUM',
          progressType: 'COMPLETION',
          estimatedMinutes: taskData.estimatedMinutes || 60,
          preferredDays: [],
          isDynamic: true,
        },
      });
      linkedGoalId = goal.id;
    } else if (conversionType === 'todo') {
      // Create TodoItem from PlanTask
      const todo = await prisma.todoItem.create({
        data: {
          userId,
          title: taskData.title,
          description: taskData.description,
          priority: 'medium',
          isCompleted: false,
        },
      });
      linkedTodoId = todo.id;
    }

    // Create tracking record
    const tracking = await prisma.planTaskTracking.create({
      data: {
        planTaskId: taskId,
        userId,
        linkedGoalId,
        linkedTodoId,
        status: 'in_progress',
        notes: `Converted from external plan task on ${new Date().toISOString()}`,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: `Task converted to ${conversionType === 'goal' ? 'Goal' : 'Todo'}`,
        data: {
          tracking,
          linkedGoalId,
          linkedTodoId,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error converting plan task:', error);
    return NextResponse.json(
      { error: 'Failed to convert task' },
      { status: 500 }
    );
  }
}
