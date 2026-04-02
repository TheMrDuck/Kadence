"use client";

import { useState, useEffect } from "react";
import { BarChart3, TrendingUp, Target, Zap } from "lucide-react";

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
      <div className="p-8 text-center">
        <p className="text-gray-600">Loading analytics...</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-600">Failed to load analytics</p>
      </div>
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">
          Performance Analytics
        </h1>

        {/* Main Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-2">Total Collaborations</p>
                <p className="text-3xl font-bold text-gray-900">
                  {analytics.totalCollaborations}
                </p>
              </div>
              <div className="text-4xl">🤝</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-2">Win Rate</p>
                <p className="text-3xl font-bold text-green-600">
                  {analytics.winRate.toFixed(1)}%
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {analytics.wins}W - {analytics.losses}L
                </p>
              </div>
              <div className="text-4xl">🏆</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-2">Avg Time to Submit</p>
                <p className="text-3xl font-bold text-gray-900">
                  {analytics.averageTimeToSubmit.toFixed(1)}h
                </p>
              </div>
              <div className="text-4xl">⚡</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm mb-2">Recent Trend</p>
                <p className="text-3xl font-bold text-gray-900">
                  {getTrendIcon(analytics.recentPerformance.trend)}
                </p>
                <p className="text-xs text-gray-500 mt-1 capitalize">
                  {analytics.recentPerformance.trend}
                </p>
              </div>
              <div className="text-4xl">📊</div>
            </div>
          </div>
        </div>

        {/* Score Breakdown */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Score Breakdown</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-700 font-medium">Readability</span>
                <span className="text-2xl font-bold text-blue-600">
                  {analytics.avgReadabilityScore.toFixed(1)}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full"
                  style={{
                    width: `${(analytics.avgReadabilityScore / 100) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-700 font-medium">Robustness</span>
                <span className="text-2xl font-bold text-purple-600">
                  {analytics.avgRobustnessScore.toFixed(1)}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-purple-600 h-3 rounded-full"
                  style={{
                    width: `${(analytics.avgRobustnessScore / 100) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-700 font-medium">Simplicity</span>
                <span className="text-2xl font-bold text-orange-600">
                  {analytics.avgSimplicityScore.toFixed(1)}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-orange-600 h-3 rounded-full"
                  style={{
                    width: `${(analytics.avgSimplicityScore / 100) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Recent Performance */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Last 10 Submissions Average
          </h2>
          <div className="flex items-end justify-between h-32 gap-2">
            {[...Array(10)].map((_, i) => (
              <div
                key={i}
                className="flex-1 bg-gradient-to-t from-blue-500 to-blue-300 rounded-t-lg opacity-75 hover:opacity-100 transition"
                style={{
                  height: `${(analytics.recentPerformance.lastTenAverage / 100) * 100}%`,
                }}
              />
            ))}
          </div>
          <p className="text-center text-gray-600 mt-4 text-sm">
            Average Score: {analytics.recentPerformance.lastTenAverage.toFixed(1)}/100
          </p>
        </div>
      </div>
    </div>
  );
}
