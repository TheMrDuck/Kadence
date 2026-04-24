"use client";

import { useState, useEffect } from "react";
import { Loader, Trophy } from "lucide-react";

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
  bronze: "from-amber-500/20 to-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400",
  silver: "from-slate-500/20 to-slate-500/10 border-slate-500/30 text-slate-600 dark:text-slate-400",
  gold: "from-yellow-500/20 to-yellow-500/10 border-yellow-500/30 text-yellow-600 dark:text-yellow-400",
  platinum: "from-cyan-500/20 to-cyan-500/10 border-cyan-500/30 text-cyan-600 dark:text-cyan-400",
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
      <main className="min-h-screen bg-background text-foreground p-8 transition-colors duration-300">
        <div className="max-w-6xl mx-auto flex items-center justify-center h-96">
          <div className="text-center">
            <Loader className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Loading achievements...</p>
          </div>
        </div>
      </main>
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
    <main className="min-h-screen bg-background text-foreground p-8 transition-colors duration-300">
      <div className="max-w-6xl mx-auto space-y-12">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
            <Trophy className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Achievements</h1>
            <p className="text-xs text-muted-foreground">Unlock tiers and track your progress</p>
          </div>
        </div>

        {/* Progress Section */}
        {progress && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-slide-up">
            <div className="bg-card border border-primary/30 rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
              <p className="text-sm text-muted-foreground mb-2">Wins Progress</p>
              <p className="text-3xl font-bold text-primary">{progress.currentWins}</p>
              <p className="text-xs text-muted-foreground mt-2">
                {progress.winsToNextMilestone} to next milestone
              </p>
              <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-500"
                  style={{
                    width: `${((10 - progress.winsToNextMilestone) / 10) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="bg-card border border-accent/30 rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
              <p className="text-sm text-muted-foreground mb-2">Perfect Scores</p>
              <p className="text-3xl font-bold text-accent">✨ {progress.perfectScores}</p>
              <p className="text-xs text-muted-foreground mt-2">
                Flawless submissions
              </p>
            </div>

            <div className="bg-card border border-secondary/30 rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
              <p className="text-sm text-muted-foreground mb-2">Activity</p>
              <p className="text-3xl font-bold text-secondary">🔥 {progress.activeDays}</p>
              <p className="text-xs text-muted-foreground mt-2">
                Days with submissions
              </p>
            </div>
          </div>
        )}

        {/* Achievements by Tier */}
        {(["platinum", "gold", "silver", "bronze"] as const).map((tier, tierIdx) => {
          const tierAchievements = byTier[tier];
          if (tierAchievements.length === 0) return null;

          return (
            <div key={tier} className="animate-slide-up" style={{ animationDelay: `${tierIdx * 100}ms` }}>
              <h2 className="text-2xl font-bold text-foreground mb-6 capitalize flex items-center gap-2">
                <span>{TIER_BADGES[tier]}</span>
                {tier} Tier
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tierAchievements.map((ach) => (
                  <div
                    key={ach.id}
                    className={`bg-gradient-to-br ${TIER_COLORS[tier as keyof typeof TIER_COLORS]} border rounded-lg shadow-sm p-6 transform transition hover:scale-105 hover:shadow-md`}
                  >
                    <div className="text-5xl mb-3">{ach.icon}</div>
                    <h3 className="text-lg font-bold text-foreground mb-1">{ach.title}</h3>
                    <p className="text-sm text-muted-foreground mb-3">{ach.description}</p>
                    <p className="text-xs text-muted-foreground">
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
            <p className="text-muted-foreground text-lg">
              No achievements yet. Start collaborating to unlock achievements!
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
