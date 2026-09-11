'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { Trophy, TrendingUp, Loader, AlertCircle, Medal, Award, Rocket } from 'lucide-react';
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

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch');
  return res.json();
};

export default function LeaderboardPage() {
  const { data, error, isLoading } = useSWR(
    '/api/users/leaderboard?limit=50',
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 30000, // Cache for 30 seconds
    }
  );

  const entries: LeaderboardEntry[] = data?.data || [];

  const getMedalIcon = (rank: number) => {
    if (rank === 0) return <Trophy className="w-12 h-12 text-primary" />;
    if (rank === 1) return <Medal className="w-10 h-10 text-secondary" />;
    if (rank === 2) return <Award className="w-8 h-8 text-accent" />;
    return null;
  };

  const getMedalColor = (rank: number) => {
    if (rank === 0) return 'from-primary/10 to-primary/5 border-primary/30';
    if (rank === 1) return 'from-secondary/10 to-secondary/5 border-secondary/30';
    if (rank === 2) return 'from-accent/10 to-accent/5 border-accent/30';
    return 'from-card to-card border-border';
  };

  if (isLoading) {
    return (
      <main className="min-h-screen bg-background text-foreground p-6 transition-colors duration-300">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <Loader className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Loading leaderboard...</p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-background text-foreground p-6 transition-colors duration-300">
        <div className="max-w-4xl mx-auto">
          <Link href="/" className="text-primary hover:text-primary/80 mb-6 inline-block">
            ← Back
          </Link>
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-6 flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-destructive mt-0.5" />
            <div>
              <h3 className="text-lg font-bold text-destructive">Error</h3>
              <p className="text-destructive/80 mt-1">Failed to load leaderboard</p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground p-6 transition-colors duration-300">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="animate-fade-in">
          <Link href="/" className="text-primary hover:text-primary/80 mb-6 inline-block transition-colors">
            ← Back
          </Link>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center">
              <Award className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Leaderboard</h1>
              <p className="text-xs text-muted-foreground">Top performers</p>
            </div>
          </div>
        </div>

        {/* Top 3 Spotlight */}
        {entries.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-slide-up">
            {entries.slice(0, 3).map((entry, idx) => (
              <div
                key={entry.id}
                className={`bg-gradient-to-br ${getMedalColor(idx)} border-2 rounded-lg p-6 text-center transition-[colors,shadow] duration-300`}
                style={{ transform: idx === 0 ? 'scale(1)' : idx === 1 ? 'scale(0.95)' : 'scale(0.9)' }}
              >
                <div className="mb-3 flex justify-center">{getMedalIcon(idx)}</div>
                <h3 className="text-2xl font-bold text-foreground">{entry.name}</h3>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="bg-card/50 rounded p-2">
                    <p className="text-xs text-muted-foreground">Wins</p>
                    <p className="text-2xl font-bold text-primary">{entry.wins}</p>
                  </div>
                  <div className="bg-card/50 rounded p-2">
                    <p className="text-xs text-muted-foreground">Win Rate</p>
                    <p className="text-2xl font-bold text-accent">
                      {entry.winRate}%
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Full Leaderboard - Mobile Cards */}
        <div className="md:hidden space-y-3 animate-slide-up" style={{ animationDelay: '100ms' }}>
          {entries.map((entry, idx) => (
            <div
              key={entry.id}
              className={`bg-gradient-to-br ${getMedalColor(idx)} border rounded-lg p-4`}
            >
              <div className="flex items-center gap-3 mb-3">
                {idx < 3 ? (
                  <span className="flex items-center">{getMedalIcon(idx)}</span>
                ) : (
                  <span className="text-sm font-bold text-muted-foreground w-8 text-center">
                    #{idx + 1}
                  </span>
                )}
                <p className="font-semibold text-foreground">{entry.name}</p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-card/50 rounded p-2">
                  <p className="text-xs text-muted-foreground">Wins</p>
                  <div className="flex items-center justify-center gap-1">
                    <Trophy className="w-3 h-3 text-primary" />
                    <span className="font-bold text-primary">{entry.wins}</span>
                  </div>
                </div>
                <div className="bg-card/50 rounded p-2">
                  <p className="text-xs text-muted-foreground">Collabs</p>
                  <span className="font-medium text-foreground">{entry.collaborations}</span>
                </div>
                <div className="bg-card/50 rounded p-2">
                  <p className="text-xs text-muted-foreground">Win Rate</p>
                  <div className="flex items-center justify-center gap-1">
                    <TrendingUp className="w-3 h-3 text-accent" />
                    <span className="font-bold text-accent">{entry.winRate}%</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {entries.length === 0 && (
            <div className="bg-card border border-border rounded-lg p-12 text-center">
              <Trophy className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-bold text-foreground mb-2">No Entries Yet</h3>
              <p className="text-muted-foreground">Start collaborating to see the leaderboard!</p>
            </div>
          )}
        </div>

        {/* Full Leaderboard Table - Desktop */}
        <div className="hidden md:block bg-card border border-border rounded-lg overflow-hidden shadow-resting animate-slide-up" style={{ animationDelay: '100ms' }}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-muted border-b border-border">
                  <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase">
                    Rank
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase">
                    Player
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-muted-foreground uppercase">
                    Wins
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-muted-foreground uppercase">
                    Total Collaborations
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-muted-foreground uppercase">
                    Win Rate
                  </th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, idx) => (
                  <tr
                    key={entry.id}
                    className="border-b border-border hover:bg-muted/50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {idx < 3 ? (
                          <span className="flex items-center">{getMedalIcon(idx)}</span>
                        ) : (
                          <span className="text-sm font-bold text-muted-foreground w-8 text-center">
                            #{idx + 1}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-foreground">{entry.name}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Trophy className="w-4 h-4 text-primary" />
                        <span className="font-bold text-primary">{entry.wins}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-medium text-foreground">
                        {entry.collaborations}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <TrendingUp className="w-4 h-4 text-accent" />
                        <span className="font-bold text-accent">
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
              <Trophy className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-bold text-foreground mb-2">No Entries Yet</h3>
              <p className="text-muted-foreground">Start collaborating to see the leaderboard!</p>
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="bg-accent/10 border border-accent/30 rounded-lg p-6 animate-slide-up" style={{ animationDelay: '200ms' }}>
          <h3 className="font-bold text-foreground mb-3">How the Leaderboard Works</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              ✓ <span className="font-medium text-foreground">Wins</span> - Number of collaborations you won
            </li>
            <li>
              ✓ <span className="font-medium text-foreground">Total Collaborations</span> - How many you&apos;ve
              participated in
            </li>
            <li>
              ✓ <span className="font-medium text-foreground">Win Rate</span> - Percentage of collaborations won
            </li>
            <li className="pt-2">
              Rankings are updated after each collaboration completes. May your code be clean and
              your solutions simple! <Rocket className="w-4 h-4 inline" />
            </li>
          </ul>
        </div>
      </div>
    </main>
  );
}
