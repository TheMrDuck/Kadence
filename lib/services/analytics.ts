import { prisma } from "@/lib/prisma";

export interface UserAnalytics {
  totalCollaborations: number;
  wins: number;
  losses: number;
  winRate: number;
  avgReadabilityScore: number;
  avgRobustnessScore: number;
  avgSimplicityScore: number;
  totalSubmissions: number;
  averageTimeToSubmit: number; // in hours
  recentPerformance: {
    lastTenAverage: number;
    trend: "improving" | "declining" | "stable";
  };
}

/**
 * Get comprehensive analytics for a user
 */
export async function getUserAnalytics(userId: string): Promise<UserAnalytics> {
  const submissions = await prisma.submission.findMany({
    where: { userId },
    include: {
      collaboration: true,
    },
  });

  const allCollaborations = await prisma.collaboration.findMany({
    where: {
      OR: [{ user1Id: userId }, { user2Id: userId }],
    },
    include: {
      decision: true,
    },
  });

  // Calculate wins
  let wins = 0;
  allCollaborations.forEach((collab) => {
    if (collab.decision) {
      const winningSubmission = submissions.find(
        (s) => s.id === collab.decision?.winnerSubmissionId
      );
      if (winningSubmission?.userId === userId) {
        wins++;
      }
    }
  });

  const losses = allCollaborations.length - wins;
  const winRate =
    allCollaborations.length > 0
      ? (wins / allCollaborations.length) * 100
      : 0;

  // Calculate average scores
  let totalReadability = 0;
  let totalRobustness = 0;
  let totalSimplicity = 0;
  let scoredSubmissions = 0;

  submissions.forEach((sub) => {
    if (sub.readabilityScore) {
      totalReadability += sub.readabilityScore;
      totalRobustness += sub.robustnessScore || 0;
      totalSimplicity += sub.simplicityScore || 0;
      scoredSubmissions++;
    }
  });

  const avgReadability =
    scoredSubmissions > 0 ? totalReadability / scoredSubmissions : 0;
  const avgRobustness =
    scoredSubmissions > 0 ? totalRobustness / scoredSubmissions : 0;
  const avgSimplicity =
    scoredSubmissions > 0 ? totalSimplicity / scoredSubmissions : 0;

  // Calculate time to submit (average hours between collab creation and submission)
  let totalTime = 0;
  let timedSubmissions = 0;

  submissions.forEach((sub) => {
    const collab = allCollaborations.find((c) => c.id === sub.collaborationId);
    if (collab) {
      const timeDiff =
        sub.createdAt.getTime() - collab.createdAt.getTime();
      const hours = timeDiff / (1000 * 60 * 60);
      totalTime += hours;
      timedSubmissions++;
    }
  });

  const avgTimeToSubmit =
    timedSubmissions > 0 ? totalTime / timedSubmissions : 0;

  // Recent performance (last 10 submissions)
  const recentSubmissions = submissions
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 10);

  let recentSum = 0;
  recentSubmissions.forEach((sub) => {
    const score = (sub.readabilityScore || 0) * 0.4 +
      (sub.robustnessScore || 0) * 0.35 +
      (sub.simplicityScore || 0) * 0.25;
    recentSum += score;
  });

  const lastTenAverage =
    recentSubmissions.length > 0 ? recentSum / recentSubmissions.length : 0;

  // Determine trend
  const earlierSubmissions = submissions
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(10, 20);

  let earlierSum = 0;
  earlierSubmissions.forEach((sub) => {
    const score = (sub.readabilityScore || 0) * 0.4 +
      (sub.robustnessScore || 0) * 0.35 +
      (sub.simplicityScore || 0) * 0.25;
    earlierSum += score;
  });

  let trend: "improving" | "declining" | "stable" = "stable";
  if (earlierSubmissions.length > 0) {
    const earlierAverage = earlierSum / earlierSubmissions.length;
    if (lastTenAverage > earlierAverage + 5) {
      trend = "improving";
    } else if (lastTenAverage < earlierAverage - 5) {
      trend = "declining";
    }
  }

  return {
    totalCollaborations: allCollaborations.length,
    wins,
    losses,
    winRate,
    avgReadabilityScore: Math.round(avgReadability * 100) / 100,
    avgRobustnessScore: Math.round(avgRobustness * 100) / 100,
    avgSimplicityScore: Math.round(avgSimplicity * 100) / 100,
    totalSubmissions: submissions.length,
    averageTimeToSubmit: Math.round(avgTimeToSubmit * 100) / 100,
    recentPerformance: {
      lastTenAverage: Math.round(lastTenAverage * 100) / 100,
      trend,
    },
  };
}

/**
 * Get top performers
 */
export async function getTopPerformers(limit = 10) {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true },
  });

  const analytics = await Promise.all(
    users.map(async (user) => ({
      ...user,
      analytics: await getUserAnalytics(user.id),
    }))
  );

  return analytics
    .sort((a, b) => b.analytics.winRate - a.analytics.winRate)
    .slice(0, limit);
}

/**
 * Get performance history for a user
 */
export async function getUserPerformanceHistory(userId: string) {
  const submissions = await prisma.submission.findMany({
    where: { userId },
    select: {
      id: true,
      readabilityScore: true,
      robustnessScore: true,
      simplicityScore: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return submissions.map((sub) => ({
    date: sub.createdAt,
    score:
      ((sub.readabilityScore || 0) * 0.4 +
        (sub.robustnessScore || 0) * 0.35 +
        (sub.simplicityScore || 0) * 0.25),
  }));
}
