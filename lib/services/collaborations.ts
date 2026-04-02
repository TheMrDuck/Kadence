import { prisma } from '@/lib/prisma';

/**
 * Create a collaboration session between two users on a task
 */
export async function createCollaboration(
  planTaskId: string,
  user1Id: string,
  user2Id: string
) {
  if (user1Id === user2Id) {
    throw new Error('Cannot collaborate with yourself');
  }

  // Check if collaboration already exists
  const existing = await prisma.collaboration.findFirst({
    where: {
      planTaskId,
      OR: [
        { user1Id, user2Id },
        { user1Id: user2Id, user2Id: user1Id },
      ],
    },
  });

  if (existing) {
    return existing;
  }

  // Create collaboration
  return prisma.collaboration.create({
    data: {
      planTaskId,
      user1Id,
      user2Id,
      status: 'active',
    },
    include: {
      submissions: true,
    },
  });
}

/**
 * Get all collaborations for a user
 */
export async function getUserCollaborations(userId: string) {
  return prisma.collaboration.findMany({
    where: {
      OR: [{ user1Id: userId }, { user2Id: userId }],
    },
    include: {
      planTask: {
        include: {
          planProject: {
            include: {
              planWeek: true,
            },
          },
        },
      },
      submissions: true,
      decision: true,
      user1: { select: { id: true, name: true, email: true } },
      user2: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * Get single collaboration with details
 */
export async function getCollaboration(collaborationId: string, userId: string) {
  const collaboration = await prisma.collaboration.findUnique({
    where: { id: collaborationId },
    include: {
      planTask: {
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
      },
      submissions: {
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      },
      decision: true,
      user1: { select: { id: true, name: true, email: true } },
      user2: { select: { id: true, name: true, email: true } },
    },
  });

  // Verify user is part of collaboration
  if (
    !collaboration ||
    (collaboration.user1Id !== userId && collaboration.user2Id !== userId)
  ) {
    throw new Error('Unauthorized');
  }

  return collaboration;
}

/**
 * Submit a solution for a collaboration
 */
export async function submitSolution(
  collaborationId: string,
  userId: string,
  artifacts: string,
  notes?: string
) {
  const collaboration = await prisma.collaboration.findUnique({
    where: { id: collaborationId },
  });

  if (!collaboration || (collaboration.user1Id !== userId && collaboration.user2Id !== userId)) {
    throw new Error('Unauthorized');
  }

  // Check if user already submitted
  const existing = await prisma.submission.findUnique({
    where: {
      collaborationId_userId: { collaborationId, userId },
    },
  });

  if (existing) {
    // Update existing submission
    return prisma.submission.update({
      where: { id: existing.id },
      data: { artifacts, notes, submittedAt: new Date() },
    });
  }

  // Create new submission
  return prisma.submission.create({
    data: {
      collaborationId,
      userId,
      artifacts,
      notes,
    },
  });
}

/**
 * Rate a submission
 */
export async function rateSubmission(
  submissionId: string,
  userId: string,
  scores: {
    readabilityScore?: number;
    robustnessScore?: number;
    simplicityScore?: number;
  },
  reviewerNotes?: string
) {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: {
      collaboration: true,
    },
  });

  if (!submission) {
    throw new Error('Submission not found');
  }

  // Verify user is in collaboration but is NOT the submitter
  const collab = submission.collaboration;
  if (userId === submission.userId) {
    throw new Error('Cannot rate your own submission');
  }

  if (collab.user1Id !== userId && collab.user2Id !== userId) {
    throw new Error('Unauthorized');
  }

  return prisma.submission.update({
    where: { id: submissionId },
    data: {
      readabilityScore: scores.readabilityScore,
      robustnessScore: scores.robustnessScore,
      simplicityScore: scores.simplicityScore,
      reviewerNotes,
    },
  });
}

/**
 * Select winner and record decision
 */
export async function recordDecision(
  collaborationId: string,
  userId: string,
  winnerSubmissionId: string,
  hybridFlag: boolean = false,
  decisionNotes?: string
) {
  const collaboration = await prisma.collaboration.findUnique({
    where: { id: collaborationId },
  });

  if (!collaboration || (collaboration.user1Id !== userId && collaboration.user2Id !== userId)) {
    throw new Error('Unauthorized');
  }

  // Verify submission belongs to this collaboration
  const submission = await prisma.submission.findUnique({
    where: { id: winnerSubmissionId },
  });

  if (!submission || submission.collaborationId !== collaborationId) {
    throw new Error('Invalid submission');
  }

  // Check if decision already exists
  const existing = await prisma.collaborationDecision.findUnique({
    where: { collaborationId },
  });

  if (existing) {
    // Update existing decision
    return prisma.collaborationDecision.update({
      where: { id: existing.id },
      data: {
        winnerSubmissionId,
        hybridFlag,
        decisionNotes,
        decidedAt: new Date(),
      },
    });
  }

  // Create new decision
  const decision = await prisma.collaborationDecision.create({
    data: {
      collaborationId,
      winnerSubmissionId,
      hybridFlag,
      decisionNotes,
    },
  });

  // Update collaboration status
  await prisma.collaboration.update({
    where: { id: collaborationId },
    data: { status: 'decided' },
  });

  return decision;
}

/**
 * Get leaderboard stats for a user (based on submission wins)
 */
export async function getUserCollaborationStats(userId: string) {
  const decisions = await prisma.collaborationDecision.findMany({
    include: {
      collaboration: true,
    },
  });

  const userWins = decisions.filter(
    (d) =>
      d.collaboration.user1Id === userId || d.collaboration.user2Id === userId
  ).length;

  const submissions = await prisma.submission.findMany({
    where: { userId },
  });

  return {
    totalSubmissions: submissions.length,
    wins: userWins,
    participations: await prisma.collaboration.count({
      where: {
        OR: [{ user1Id: userId }, { user2Id: userId }],
      },
    }),
  };
}
