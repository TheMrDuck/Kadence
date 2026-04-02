"use client";

import { useState, useEffect } from "react";

interface Achievement {
  id: string;
  type: string;
  tier: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt: string;
}

interface AchievementProgress {
  currentWins: number;
  winsToNextMilestone: number;
  perfectScores: number;
  fastSubmissions: number;
  activeDays: number;
  totalSubmissions: number;
}

const TIER_COLORS = {
  bronze: "from-amber-600 to-amber-400",
  silver: "from-gray-500 to-gray-300",
  gold: "from-yellow-500 to-yellow-300",
  platinum: "from-cyan-400 to-blue-300",
};

const TIER_BADGES = {
  bronze: "🥉",
  silver: "🥈",
  gold: "🥇",
  platinum: "💎",
};

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [progress, setProgress] = useState<AchievementProgress | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAchievements();
  }, []);

  const fetchAchievements = async () => {
    try {
      const [achRes, progRes] = await Promise.all([
        fetch("/api/achievements"),
        fetch("/api/achievements?type=progress"),
      ]);

      if (achRes.ok && progRes.ok) {
        const achData = await achRes.json();
        const progData = await progRes.json();
        setAchievements(achData);
        setProgress(progData);
      }
    } catch (error) {
      console.error("Failed to fetch achievements:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-600">Loading achievements...</p>
      </div>
    );
  }

  // Group by tier
  const byTier = {
    platinum: achievements.filter((a) => a.tier === "platinum"),
    gold: achievements.filter((a) => a.tier === "gold"),
    silver: achievements.filter((a) => a.tier === "silver"),
    bronze: achievements.filter((a) => a.tier === "bronze"),
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold text-white mb-8">Achievements</h1>

        {/* Progress Section */}
        {progress && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg p-6 text-white">
              <p className="text-sm opacity-90 mb-2">Wins Progress</p>
              <p className="text-3xl font-bold">{progress.currentWins}</p>
              <p className="text-xs opacity-75 mt-2">
                {progress.winsToNextMilestone} to next milestone
              </p>
              <div className="mt-3 h-2 bg-purple-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-400"
                  style={{
                    width: `${((10 - progress.winsToNextMilestone) / 10) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-lg p-6 text-white">
              <p className="text-sm opacity-90 mb-2">Perfect Scores</p>
              <p className="text-3xl font-bold">✨ {progress.perfectScores}</p>
              <p className="text-xs opacity-75 mt-2">
                Flawless submissions
              </p>
            </div>

            <div className="bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
              <p className="text-sm opacity-90 mb-2">Activity</p>
              <p className="text-3xl font-bold">🔥 {progress.activeDays}</p>
              <p className="text-xs opacity-75 mt-2">
                Days with submissions
              </p>
            </div>
          </div>
        )}

        {/* Achievements by Tier */}
        {(["platinum", "gold", "silver", "bronze"] as const).map((tier) => {
          const tierAchievements = byTier[tier];
          if (tierAchievements.length === 0) return null;

          return (
            <div key={tier} className="mb-12">
              <h2 className="text-2xl font-bold text-white mb-6 capitalize flex items-center gap-2">
                <span>{TIER_BADGES[tier]}</span>
                {tier} Tier
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tierAchievements.map((ach) => (
                  <div
                    key={ach.id}
                    className={`bg-gradient-to-br ${TIER_COLORS[tier as keyof typeof TIER_COLORS]} rounded-lg shadow-lg p-6 text-white transform transition hover:scale-105`}
                  >
                    <div className="text-5xl mb-3">{ach.icon}</div>
                    <h3 className="text-xl font-bold mb-1">{ach.title}</h3>
                    <p className="text-sm opacity-90 mb-3">{ach.description}</p>
                    <p className="text-xs opacity-75">
                      Unlocked {new Date(ach.unlockedAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {achievements.length === 0 && (
          <div className="text-center py-16">
            <p className="text-gray-400 text-lg">
              No achievements yet. Start collaborating to unlock achievements!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
