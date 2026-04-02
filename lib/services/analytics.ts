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
 * Optimized with parallel queries and database-level aggregation
 */
export async function getUserAnalytics(userId: string): Promise<UserAnalytics> {
  // Fetch submissions and collaborations in parallel
  const [submissions, allCollaborations] = await Promise.all([
    prisma.submission.findMany({
      where: { userId },
      include: {
        collaboration: true,
      },
    }),
    prisma.collaboration.findMany({
      where: {
        OR: [{ user1Id: userId }, { user2Id: userId }],
      },
      include: {
        decision: true,
      },
    }),
  ]);

  // Calculate wins - optimize with Set lookup instead of array find
  const winnerSubmissionIds = new Set(
    allCollaborations
      .map((c) => c.decision?.winnerSubmissionId)
      .filter(Boolean)
  );

  const wins = submissions.filter((sub) =>
    winnerSubmissionIds.has(sub.id)
  ).length;

  const losses = allCollaborations.length - wins;
  const winRate =
    allCollaborations.length > 0
      ? (wins / allCollaborations.length) * 100
      : 0;

  // Calculate average scores - combine calculations in single pass
  const scoreAccumulator = submissions.reduce(
    (acc, sub) => {
      if (sub.readabilityScore) {
        acc.totalReadability += sub.readabilityScore;
        acc.totalRobustness += sub.robustnessScore || 0;
        acc.totalSimplicity += sub.simplicityScore || 0;
        acc.scoredCount++;
      }
      return acc;
    },
    {
      totalReadability: 0,
      totalRobustness: 0,
      totalSimplicity: 0,
      scoredCount: 0,
    }
  );

  const avgReadability =
    scoreAccumulator.scoredCount > 0
      ? scoreAccumulator.totalReadability / scoreAccumulator.scoredCount
      : 0;
  const avgRobustness =
    scoreAccumulator.scoredCount > 0
      ? scoreAccumulator.totalRobustness / scoreAccumulator.scoredCount
      : 0;
  const avgSimplicity =
    scoreAccumulator.scoredCount > 0
      ? scoreAccumulator.totalSimplicity / scoreAccumulator.scoredCount
      : 0;

  // Calculate time to submit - build Map for O(1) lookups
  const collabMap = new Map(allCollaborations.map((c) => [c.id, c]));

  const timeAccumulator = submissions.reduce(
    (acc, sub) => {
      const collab = collabMap.get(sub.collaborationId);
      if (collab) {
        const timeDiff = sub.createdAt.getTime() - collab.createdAt.getTime();
        const hours = timeDiff / (1000 * 60 * 60);
        acc.totalTime += hours;
        acc.count++;
      }
      return acc;
    },
    { totalTime: 0, count: 0 }
  );

  const avgTimeToSubmit =
    timeAccumulator.count > 0
      ? timeAccumulator.totalTime / timeAccumulator.count
      : 0;

  // Recent performance - calculate weighted scores in single pass
  const calculateWeightedScore = (sub: typeof submissions[0]) =>
    (sub.readabilityScore || 0) * 0.4 +
    (sub.robustnessScore || 0) * 0.35 +
    (sub.simplicityScore || 0) * 0.25;

  const sortedByDate = submissions.toSorted(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
  );

  const recentSubmissions = sortedByDate.slice(0, 10);
  const recentSum = recentSubmissions.reduce(
    (sum, sub) => sum + calculateWeightedScore(sub),
    0
  );
  const lastTenAverage =
    recentSubmissions.length > 0 ? recentSum / recentSubmissions.length : 0;

  // Determine trend from earlier submissions
  const earlierSubmissions = sortedByDate.slice(10, 20);
  const earlierSum = earlierSubmissions.reduce(
    (sum, sub) => sum + calculateWeightedScore(sub),
    0
  );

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
 * Optimized to avoid N+1 queries: fetch all necessary data in parallel
 * instead of calling getUserAnalytics for each user
 */
export async function getTopPerformers(limit = 10) {
  // Fetch all users' data in parallel
  const [users, allSubmissions, allCollaborations] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, email: true, name: true },
    }),
    prisma.submission.findMany({
      select: {
        id: true,
        userId: true,
        collaborationId: true,
        readabilityScore: true,
        robustnessScore: true,
        simplicityScore: true,
        createdAt: true,
      },
    }),
    prisma.collaboration.findMany({
      select: {
        id: true,
        user1Id: true,
        user2Id: true,
        createdAt: true,
        decision: {
          select: { winnerSubmissionId: true },
        },
      },
    }),
  ]);

  // Build lookup maps for O(1) access
  const submissionsByUserId = new Map<
    string,
    (typeof allSubmissions)[0][]
  >();
  const collaborationsById = new Map(
    allCollaborations.map((c) => [c.id, c])
  );

  for (const sub of allSubmissions) {
    if (!submissionsByUserId.has(sub.userId)) {
      submissionsByUserId.set(sub.userId, []);
    }
    submissionsByUserId.get(sub.userId)!.push(sub);
  }

  // Calculate analytics for all users in single pass
  const analytics = users.map((user) => {
    const userSubmissions = submissionsByUserId.get(user.id) || [];
    const userCollaborations = allCollaborations.filter(
      (c) => c.user1Id === user.id || c.user2Id === user.id
    );

    // Calculate wins
    const winnerSubmissionIds = new Set(
      userCollaborations
        .map((c) => c.decision?.winnerSubmissionId)
        .filter(Boolean)
    );
    const wins = userSubmissions.filter((sub) =>
      winnerSubmissionIds.has(sub.id)
    ).length;

    const winRate =
      userCollaborations.length > 0
        ? (wins / userCollaborations.length) * 100
        : 0;

    return {
      ...user,
      winRate,
      totalCollaborations: userCollaborations.length,
      wins,
    };
  });

  return analytics
    .sort((a, b) => b.winRate - a.winRate)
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
