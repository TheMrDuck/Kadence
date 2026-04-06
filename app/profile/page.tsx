'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Trophy,
  TrendingUp,
  BarChart3,
  Loader,
  AlertCircle,
  History,
  LogOut,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

interface UserProfile {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  collaborationStats: {
    total: number;
    wins: number;
    avgScore: number;
  };
}

export default function UserProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/users/profile');
      
      // Handle auth errors
      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }
      
      if (!response.ok) {
        let errorMessage = 'Failed to fetch profile';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch {
          // Response wasn't JSON, use default message
        }
        throw new Error(errorMessage);
      }

      const json = await response.json();
      // Handle both response formats: { data: profile } and { success, data }
      const profileData = json.data ? json.data : (json.success ? json.data : json);
      
      // Validate profile data structure
      if (!profileData || typeof profileData !== 'object') {
        throw new Error('Invalid profile data');
      }
      
      setProfile(profileData);
      setError(null);
    } catch (err) {
      console.error('Profile fetch error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load profile');
      setProfile(null);
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!confirm('Are you sure you want to logout?')) {
      return;
    }

    setIsLoggingOut(true);
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error('Logout failed');
      }

      toast.success('Logged out successfully');
      
      setTimeout(() => {
        window.location.href = '/login';
      }, 500);
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to logout');
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <Loader className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Loading profile...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto">
          <Link href="/" className="text-primary hover:text-primary/80 mb-6 inline-block">
            ← Back
          </Link>
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-6 flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-destructive mt-0.5" />
            <div>
              <h3 className="text-lg font-bold text-destructive">Error</h3>
              <p className="text-destructive/80 mt-1">{error || 'Profile not found'}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const memberSince = useMemo(
    () =>
      new Date(profile.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    [profile.createdAt]
  );

  const winRate = useMemo(
    () =>
      profile.collaborationStats.total > 0
        ? Math.round(
            (profile.collaborationStats.wins / profile.collaborationStats.total) * 100
          )
        : 0,
    [profile.collaborationStats.total, profile.collaborationStats.wins]
  );

  return (
    <div className="min-h-screen bg-background text-foreground p-6">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <Link href="/" className="text-primary hover:text-primary/80 mb-6 inline-block">
            ← Back
          </Link>

          <div className="bg-card border border-border rounded-xl p-8">
            <div className="flex items-start justify-between flex-col md:flex-row gap-6">
              <div className="flex items-start gap-6">
                <div className="w-24 h-24 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
                  <User className="w-12 h-12 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold text-foreground">{profile.name}</h1>
                  <p className="text-muted-foreground mt-1">{profile.email}</p>
                  <p className="text-sm text-muted-foreground/75 mt-2">
                    Member since {memberSince}
                  </p>
                </div>
              </div>

              <Link
                href="/collaborations"
                className="flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-semibold transition-colors"
              >
                <History className="w-5 h-5" />
                My Collaborations
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Total Collaborations */}
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Collaborations</p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {profile.collaborationStats.total}
                </p>
              </div>
              <BarChart3 className="w-8 h-8 text-primary opacity-20" />
            </div>
          </div>

          {/* Wins */}
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Wins</p>
                <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-500 mt-1">
                  {profile.collaborationStats.wins}
                </p>
              </div>
              <Trophy className="w-8 h-8 text-emerald-600 dark:text-emerald-500 opacity-20" />
            </div>
          </div>

          {/* Win Rate */}
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Win Rate</p>
                <p className="text-3xl font-bold text-secondary mt-1">{winRate}%</p>
              </div>
              <TrendingUp className="w-8 h-8 text-secondary opacity-20" />
            </div>
          </div>

          {/* Average Score */}
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Average Score</p>
                <p className="text-3xl font-bold text-amber-600 dark:text-amber-500 mt-1">
                  {profile.collaborationStats.avgScore.toFixed(1)}/10
                </p>
              </div>
              <div className="text-4xl">⭐</div>
            </div>
          </div>
        </div>

        {/* Achievement Cards */}
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-4">Achievements</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Participant Badge */}
            {profile.collaborationStats.total > 0 && (
              <div className="bg-primary/10 border border-primary/30 rounded-xl p-6">
                <div className="text-3xl mb-2">👥</div>
                <h3 className="font-bold text-primary">Active Participant</h3>
                <p className="text-sm text-primary/80 mt-1">
                  Joined {profile.collaborationStats.total} collaboration{
                    profile.collaborationStats.total !== 1 ? 's' : ''
                  }
                </p>
              </div>
            )}

            {/* Champion Badge */}
            {profile.collaborationStats.wins >= 3 && (
              <div className="bg-emerald-600/10 border border-emerald-600/30 rounded-xl p-6">
                <div className="text-3xl mb-2">🏆</div>
                <h3 className="font-bold text-emerald-600 dark:text-emerald-500">Champion</h3>
                <p className="text-sm text-emerald-600/80 dark:text-emerald-500/80 mt-1">
                  Won {profile.collaborationStats.wins} collaborations
                </p>
              </div>
            )}

            {/* High Scorer Badge */}
            {profile.collaborationStats.avgScore >= 7 && (
              <div className="bg-amber-600/10 border border-amber-600/30 rounded-xl p-6">
                <div className="text-3xl mb-2">⭐</div>
                <h3 className="font-bold text-amber-600 dark:text-amber-500">High Scorer</h3>
                <p className="text-sm text-amber-600/80 dark:text-amber-500/80 mt-1">
                  Average score: {profile.collaborationStats.avgScore.toFixed(1)}/10
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4 flex-col md:flex-row">
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex-1 px-6 py-3 bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-xl font-semibold transition-colors disabled:opacity-50"
          >
            <LogOut className="w-5 h-5 inline mr-2" />
            {isLoggingOut ? 'Logging out...' : 'Logout'}
          </button>
          <Link
            href="/settings"
            className="flex-1 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-semibold transition-colors text-center"
          >
            ⚙️ Settings
          </Link>
        </div>
      </div>
    </div>
  );
}
