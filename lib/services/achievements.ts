import { prisma } from "@/lib/prisma";

export type AchievementType =
  | "first_collab"
  | "first_win"
  | "ten_wins"
  | "fifty_wins"
  | "perfect_score"
  | "speed_demon"
  | "consistency";

export type AchievementTier = "bronze" | "silver" | "gold" | "platinum";

interface Achievement {
  id: string;
  type: AchievementType;
  tier: AchievementTier;
  title: string;
  description: string;
  icon: string;
  unlockedAt: Date;
}

/**
 * Get user achievements with tier system
 */
export async function getUserAchievements(userId: string): Promise<Achievement[]> {
  const analytics = await prisma.submission.findMany({
    where: { userId },
    include: {
      collaboration: {
        include: {
          decision: true,
        },
      },
    },
  });

  const achievements: Achievement[] = [];
  const now = new Date();

  // First collaboration
  if (analytics.length > 0) {
    achievements.push({
      id: `first-collab-${userId}`,
      type: "first_collab",
      tier: "bronze",
      title: "First Collaboration",
      description: "Submitted your first collaboration",
      icon: "🤝",
      unlockedAt: analytics[0].createdAt,
    });
  }

  // Win achievements
  let wins = 0;
  analytics.forEach((sub) => {
    if (sub.collaboration.decision?.winnerSubmissionId === sub.id) {
      wins++;
    }
  });

  if (wins > 0) {
    achievements.push({
      id: `first-win-${userId}`,
      type: "first_win",
      tier: "bronze",
      title: "First Victory",
      description: "Won your first collaboration",
      icon: "🏆",
      unlockedAt: now,
    });
  }

  if (wins >= 10) {
    achievements.push({
      id: `ten-wins-${userId}`,
      type: "ten_wins",
      tier: "silver",
      title: "Achiever",
      description: "Won 10 collaborations",
      icon: "⭐",
      unlockedAt: now,
    });
  }

  if (wins >= 50) {
    achievements.push({
      id: `fifty-wins-${userId}`,
      type: "fifty_wins",
      tier: "gold",
      title: "Legend",
      description: "Won 50 collaborations",
      icon: "👑",
      unlockedAt: now,
    });
  }

  if (wins >= 100) {
    achievements.push({
      id: `hundred-wins-${userId}`,
      type: "fifty_wins", // reuse type for simplicity
      tier: "platinum",
      title: "Supreme Master",
      description: "Won 100 collaborations",
      icon: "💎",
      unlockedAt: now,
    });
  }

  // Perfect score
  const perfectScores = analytics.filter(
    (a) =>
      a.readabilityScore === 100 &&
      a.robustnessScore === 100 &&
      a.simplicityScore === 100
  );

  if (perfectScores.length > 0) {
    achievements.push({
      id: `perfect-${userId}`,
      type: "perfect_score",
      tier: perfectScores.length >= 5 ? "gold" : "silver",
      title: perfectScores.length >= 5 ? "Perfectionist" : "Flawless",
      description:
        perfectScores.length >= 5
          ? "Achieved 5 perfect scores"
          : "Achieved a perfect score",
      icon: "✨",
      unlockedAt: perfectScores[0].createdAt,
    });
  }

  // Speed demon (avg < 30 minutes)
  const fastSubmissions = analytics.filter((a) => {
    const time = a.createdAt.getTime() - a.collaboration.createdAt.getTime();
    return time < 30 * 60 * 1000; // 30 minutes
  });

  if (fastSubmissions.length >= 5) {
    achievements.push({
      id: `speed-${userId}`,
      type: "speed_demon",
      tier: fastSubmissions.length >= 20 ? "gold" : "silver",
      title: fastSubmissions.length >= 20 ? "Speed Racer" : "Quick Mover",
      description:
        fastSubmissions.length >= 20
          ? "Submitted 20 solutions in under 30 minutes"
          : "Submitted 5 solutions in under 30 minutes",
      icon: "⚡",
      unlockedAt: fastSubmissions[0].createdAt,
    });
  }

  // Consistency (7+ days of collaborations)
  const dates = new Set(
    analytics.map((a) =>
      a.createdAt.toISOString().split("T")[0]
    )
  );

  if (dates.size >= 7) {
    achievements.push({
      id: `consistency-${userId}`,
      type: "consistency",
      tier: dates.size >= 30 ? "platinum" : dates.size >= 14 ? "gold" : "silver",
      title:
        dates.size >= 30
          ? "Dedicated"
          : dates.size >= 14
            ? "Consistent"
            : "Building Habit",
      description:
        dates.size >= 30
          ? "Active for 30+ days"
          : dates.size >= 14
            ? "Active for 14+ days"
            : "Active for 7+ days",
      icon: "🔥",
      unlockedAt: analytics[analytics.length - 1].createdAt,
    });
  }

  return achievements;
}

/**
 * Get achievement progress for a user
 */
export async function getAchievementProgress(userId: string) {
  const submissions = await prisma.submission.findMany({
    where: { userId },
    include: {
      collaboration: {
        include: {
          decision: true,
        },
      },
    },
  });

  let wins = 0;
  submissions.forEach((sub) => {
    if (sub.collaboration.decision?.winnerSubmissionId === sub.id) {
      wins++;
    }
  });

  const perfectScores = submissions.filter(
    (a) =>
      a.readabilityScore === 100 &&
      a.robustnessScore === 100 &&
      a.simplicityScore === 100
  );

  const fastSubmissions = submissions.filter((a) => {
    const time = a.createdAt.getTime() - a.collaboration.createdAt.getTime();
    return time < 30 * 60 * 1000;
  });

  const dates = new Set(
    submissions.map((a) => a.createdAt.toISOString().split("T")[0])
  );

  return {
    currentWins: wins,
    winsToNextMilestone: Math.max(0, 10 - wins),
    perfectScores: perfectScores.length,
    fastSubmissions: fastSubmissions.length,
    activeDays: dates.size,
    totalSubmissions: submissions.length,
  };
}
