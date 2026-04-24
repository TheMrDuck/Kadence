"use client";

import { useState, useEffect } from "react";
import { BarChart3, TrendingUp, Target, Zap, Loader } from "lucide-react";

interface UserAnalytics {
  totalCollaborations: number;
  wins: number;
  losses: number;
  winRate: number;
  avgReadabilityScore: number;
  avgRobustnessScore: number;
  avgSimplicityScore: number;
  totalSubmissions: number;
  averageTimeToSubmit: number;
  recentPerformance: {
    lastTenAverage: number;
    trend: "improving" | "declining" | "stable";
  };
}

export default function AnalyticsDashboard() {
  const [analytics, setAnalytics] = useState<UserAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch("/api/analytics");
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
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
            <p className="text-muted-foreground">Loading analytics...</p>
          </div>
        </div>
      </main>
    );
  }

  if (!analytics) {
    return (
      <main className="min-h-screen bg-background text-foreground p-8 transition-colors duration-300">
        <div className="max-w-6xl mx-auto">
          <p className="text-muted-foreground">Failed to load analytics</p>
        </div>
      </main>
    );
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "improving":
        return "📈";
      case "declining":
        return "📉";
      default:
        return "➡️";
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-primary" />
            </div>
            <div>
                <h1 className="text-xl font-bold text-foreground">Analytics</h1>
                <p className="text-xs text-muted-foreground">Track your performance</p>
            </div>
        </div>

        {/* Main Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-slide-up">
          <div className="bg-card border border-border rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm mb-2">Total Collaborations</p>
                <p className="text-3xl font-bold text-foreground">
                  {analytics.totalCollaborations}
                </p>
              </div>
              <div className="text-4xl">🤝</div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm mb-2">Win Rate</p>
                <p className="text-3xl font-bold text-primary">
                  {analytics.winRate.toFixed(1)}%
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {analytics.wins}W - {analytics.losses}L
                </p>
              </div>
              <div className="text-4xl">🏆</div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm mb-2">Avg Time to Submit</p>
                <p className="text-3xl font-bold text-foreground">
                  {analytics.averageTimeToSubmit.toFixed(1)}h
                </p>
              </div>
              <div className="text-4xl">⚡</div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm mb-2">Recent Trend</p>
                <p className="text-3xl font-bold text-accent">
                  {getTrendIcon(analytics.recentPerformance.trend)}
                </p>
                <p className="text-xs text-muted-foreground mt-1 capitalize">
                  {analytics.recentPerformance.trend}
                </p>
              </div>
              <div className="text-4xl">📊</div>
            </div>
          </div>
        </div>

        {/* Score Breakdown */}
        <div className="bg-card border border-border rounded-lg shadow-sm p-6 animate-slide-up" style={{ animationDelay: '100ms' }}>
          <h2 className="text-2xl font-bold text-foreground mb-6">Score Breakdown</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-foreground font-medium">Readability</span>
                <span className="text-2xl font-bold text-primary">
                  {analytics.avgReadabilityScore.toFixed(1)}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-3">
                <div
                  className="bg-primary h-3 rounded-full transition-all duration-500"
                  style={{
                    width: `${(analytics.avgReadabilityScore / 100) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-foreground font-medium">Robustness</span>
                <span className="text-2xl font-bold text-secondary">
                  {analytics.avgRobustnessScore.toFixed(1)}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-3">
                <div
                  className="bg-secondary h-3 rounded-full transition-all duration-500"
                  style={{
                    width: `${(analytics.avgRobustnessScore / 100) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-foreground font-medium">Simplicity</span>
                <span className="text-2xl font-bold text-accent">
                  {analytics.avgSimplicityScore.toFixed(1)}
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-3">
                <div
                  className="bg-accent h-3 rounded-full transition-all duration-500"
                  style={{
                    width: `${(analytics.avgSimplicityScore / 100) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Recent Performance */}
        <div className="bg-card border border-border rounded-lg shadow-sm p-6 animate-slide-up" style={{ animationDelay: '200ms' }}>
          <h2 className="text-2xl font-bold text-foreground mb-4">
            Last 10 Submissions Average
          </h2>
          <div className="flex items-end justify-between h-32 gap-2">
            {[...Array(10)].map((_, i) => (
              <div
                key={i}
                className="flex-1 bg-gradient-to-t from-primary to-primary/50 rounded-t-lg opacity-75 hover:opacity-100 transition"
                style={{
                  height: `${(analytics.recentPerformance.lastTenAverage / 100) * 100}%`,
                }}
              />
            ))}
          </div>
          <p className="text-center text-muted-foreground mt-4 text-sm">
            Average Score: {analytics.recentPerformance.lastTenAverage.toFixed(1)}/100
          </p>
        </div>
      </div>
    </main>
  );
}
