import { prisma } from '@/lib/prisma';

export interface PlanTaskDTO {
  id?: string;
  title: string;
  description?: string;
  skillsLearned?: string[];
  skills_learned?: string[];
  estimatedMinutes?: number;
  estimated_minutes?: number;
}

export interface PlanProjectDTO {
  id?: string;
  name: string;
  description?: string;
  skillsLearned?: string[];
  skills_learned?: string[];
  tasks: PlanTaskDTO[];
}

export interface PlanWeekDTO {
  week_number: number;
  title?: string;
  description?: string;
  projects: PlanProjectDTO[];
}

export interface ExternalPlanDTO {
  name: string;
  description?: string;
  weeks: PlanWeekDTO[];
}

/**
 * Normalize task data to consistent format
 */
function normalizeTask(task: PlanTaskDTO) {
  return {
    title: task.title,
    description: task.description,
    skillsLearned: task.skillsLearned || task.skills_learned || [],
    estimatedMinutes: task.estimatedMinutes || task.estimated_minutes,
  };
}

/**
 * Normalize project data to consistent format
 */
function normalizeProject(project: PlanProjectDTO) {
  return {
    title: project.name,
    description: project.description,
    skillsLearned: project.skillsLearned || project.skills_learned || [],
    tasks: project.tasks.map(normalizeTask),
  };
}

/**
 * Parse and import an external plan into the database
 * @param userId - User importing the plan
 * @param planData - Parsed plan data from JSON file
 * @param sourceFile - Optional reference to source file
 * @returns Created ExternalPlan with nested relations
 */
export async function importExternalPlan(
  userId: string,
  planData: ExternalPlanDTO,
  sourceFile?: string
) {
  // Create the main external plan
  const externalPlan = await prisma.externalPlan.create({
    data: {
      userId,
      name: planData.name,
      description: planData.description,
      sourceFormat: 'json',
      sourceFile,
      sourceData: planData as any, // JSON type - store as-is for backup
      weeks: {
        create: planData.weeks.map((week, weekIndex) => ({
          weekNumber: week.week_number,
          title: week.title,
          description: week.description,
          order: weekIndex,
          projects: {
            create: week.projects.map((project, projectIndex) => {
              const normalizedProject = normalizeProject(project);
              return {
                title: normalizedProject.title,
                description: normalizedProject.description,
                skillsLearned: normalizedProject.skillsLearned,
                order: projectIndex,
                tasks: {
                  create: normalizedProject.tasks.map((task, taskIndex) => ({
                    title: task.title,
                    description: task.description,
                    skillsLearned: task.skillsLearned,
                    estimatedMinutes: task.estimatedMinutes,
                    order: taskIndex,
                  })),
                },
              };
            }),
          },
        })),
      },
    },
    include: {
      weeks: {
        include: {
          projects: {
            include: {
              tasks: true,
            },
          },
        },
      },
    },
  });

  return externalPlan;
}

/**
 * Get all external plans for a user
 */
export async function getExternalPlans(userId: string) {
  return prisma.externalPlan.findMany({
    where: { userId },
    include: {
      weeks: {
        include: {
          projects: {
            include: {
              tasks: true,
            },
          },
        },
        orderBy: { weekNumber: 'asc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * Get a single external plan with all details
 */
export async function getExternalPlan(planId: string, userId: string) {
  return prisma.externalPlan.findFirst({
    where: { id: planId, userId },
    include: {
      weeks: {
        include: {
          projects: {
            include: {
              tasks: {
                include: {
                  collaborations: true,
                  trackings: {
                    where: { userId },
                  },
                },
              },
            },
          },
        },
        orderBy: { weekNumber: 'asc' },
      },
    },
  });
}

/**
 * Delete an external plan
 */
export async function deleteExternalPlan(planId: string, userId: string) {
  const plan = await prisma.externalPlan.findFirst({
    where: { id: planId, userId },
  });

  if (!plan) {
    throw new Error('Plan not found');
  }

  return prisma.externalPlan.delete({
    where: { id: planId },
  });
}

/**
 * Export external plan to JSON
 */
export async function exportExternalPlanToJSON(planId: string, userId: string) {
  const plan = await getExternalPlan(planId, userId);

  if (!plan) {
    throw new Error('Plan not found');
  }

  // Reconstruct the plan data in export format
  const exportData = {
    name: plan.name,
    description: plan.description,
    weeks: plan.weeks.map((week) => ({
      week_number: week.weekNumber,
      title: week.title,
      description: week.description,
      projects: week.projects.map((project) => ({
        id: project.id,
        name: project.title,
        description: project.description,
        skillsLearned: project.skillsLearned,
        tasks: project.tasks.map((task) => ({
          id: task.id,
          title: task.title,
          description: task.description,
          skillsLearned: task.skillsLearned,
          estimatedMinutes: task.estimatedMinutes,
        })),
      })),
    })),
  };

  return exportData;
}
