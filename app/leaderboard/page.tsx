'use client';

import React, { useState, useEffect } from 'react';
import { Trophy, TrendingUp, Loader, AlertCircle, Medal } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

interface LeaderboardEntry {
  id: string;
  name: string;
  email: string;
  wins: number;
  collaborations: number;
  winRate: number;
}

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/users/leaderboard?limit=50');
      if (!response.ok) throw new Error('Failed to fetch leaderboard');

      const data = await response.json();
      setEntries(data.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load leaderboard');
      toast.error('Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  };

  const getMedalIcon = (rank: number) => {
    if (rank === 0) return '🥇';
    if (rank === 1) return '🥈';
    if (rank === 2) return '🥉';
    return `#${rank + 1}`;
  };

  const getMedalColor = (rank: number) => {
    if (rank === 0) return 'from-yellow-50 to-yellow-100 border-yellow-200';
    if (rank === 1) return 'from-gray-50 to-gray-100 border-gray-200';
    if (rank === 2) return 'from-orange-50 to-orange-100 border-orange-200';
    return 'from-white to-gray-50 border-gray-200';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <Loader className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
              <p className="text-gray-600">Loading leaderboard...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-4xl mx-auto">
          <Link href="/" className="text-blue-600 hover:text-blue-700 mb-6 inline-block">
            ← Back
          </Link>
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-red-600 mt-0.5" />
            <div>
              <h3 className="text-lg font-bold text-red-900">Error</h3>
              <p className="text-red-800 mt-1">{error}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <Link href="/" className="text-blue-600 hover:text-blue-700 mb-6 inline-block">
            ← Back
          </Link>

          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 flex items-center gap-3">
                <Trophy className="w-10 h-10 text-yellow-500" />
                Leaderboard
              </h1>
              <p className="text-gray-600 mt-2">
                Top performers in the collaboration arena
              </p>
            </div>
            <Link
              href="/profile"
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
            >
              My Profile
            </Link>
          </div>
        </div>

        {/* Top 3 Spotlight */}
        {entries.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {entries.slice(0, 3).map((entry, idx) => (
              <div
                key={entry.id}
                className={`bg-gradient-to-br ${getMedalColor(idx)} border-2 rounded-lg p-6 text-center transform md:scale-${
                  idx === 0 ? '100' : idx === 1 ? '95' : '90'
                }`}
              >
                <div className="text-5xl mb-3">{getMedalIcon(idx)}</div>
                <h3 className="text-2xl font-bold text-gray-900">{entry.name}</h3>
                <p className="text-sm text-gray-600 mt-1">{entry.email}</p>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="bg-white bg-opacity-50 rounded p-2">
                    <p className="text-xs text-gray-600">Wins</p>
                    <p className="text-2xl font-bold text-green-600">{entry.wins}</p>
                  </div>
                  <div className="bg-white bg-opacity-50 rounded p-2">
                    <p className="text-xs text-gray-600">Win Rate</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {entry.winRate}%
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Full Leaderboard Table */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">
                    Rank
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">
                    Player
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-600 uppercase">
                    Wins
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-600 uppercase">
                    Total Collaborations
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-600 uppercase">
                    Win Rate
                  </th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, idx) => (
                  <tr
                    key={entry.id}
                    className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {idx < 3 ? (
                          <span className="text-2xl">{getMedalIcon(idx)}</span>
                        ) : (
                          <span className="text-sm font-bold text-gray-600 w-8 text-center">
                            #{idx + 1}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-gray-900">{entry.name}</p>
                        <p className="text-sm text-gray-600">{entry.email}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Trophy className="w-4 h-4 text-green-600" />
                        <span className="font-bold text-green-600">{entry.wins}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-medium text-gray-900">
                        {entry.collaborations}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <TrendingUp className="w-4 h-4 text-purple-600" />
                        <span className="font-bold text-purple-600">
                          {entry.winRate}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {entries.length === 0 && (
            <div className="p-12 text-center">
              <Trophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Entries Yet</h3>
              <p className="text-gray-600">Start collaborating to see the leaderboard!</p>
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-bold text-blue-900 mb-3">How the Leaderboard Works</h3>
          <ul className="space-y-2 text-sm text-blue-800">
            <li>
              ✓ <span className="font-medium">Wins</span> - Number of collaborations you won
            </li>
            <li>
              ✓ <span className="font-medium">Total Collaborations</span> - How many you've
              participated in
            </li>
            <li>
              ✓ <span className="font-medium">Win Rate</span> - Percentage of collaborations won
            </li>
            <li className="pt-2">
              Rankings are updated after each collaboration completes. May your code be clean and
              your solutions simple! 🚀
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
