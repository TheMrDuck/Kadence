'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
      if (!response.ok) throw new Error('Failed to fetch profile');

      const data = await response.json();
      setProfile(data.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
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
      
      // Redirect to login page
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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <Loader className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
              <p className="text-gray-600">Loading profile...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !profile) {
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
              <p className="text-red-800 mt-1">{error || 'Profile not found'}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Memoize date formatting to avoid recalculation on every render
  const memberSince = useMemo(
    () =>
      new Date(profile.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    [profile.createdAt]
  );

  // Memoize win rate calculation to avoid recalculation on every render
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <Link href="/" className="text-blue-600 hover:text-blue-700 mb-6 inline-block">
            ← Back
          </Link>

          <div className="bg-white border border-gray-200 rounded-lg p-8">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-6">
                <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <User className="w-12 h-12 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold text-gray-900">{profile.name}</h1>
                  <p className="text-gray-600 mt-1">{profile.email}</p>
                  <p className="text-sm text-gray-500 mt-2">
                    Member since {memberSince}
                  </p>
                </div>
              </div>

              <Link
                href="/collaborations"
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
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
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Collaborations</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {profile.collaborationStats.total}
                </p>
              </div>
              <BarChart3 className="w-8 h-8 text-blue-600 opacity-20" />
            </div>
          </div>

          {/* Wins */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Wins</p>
                <p className="text-3xl font-bold text-green-600 mt-1">
                  {profile.collaborationStats.wins}
                </p>
              </div>
              <Trophy className="w-8 h-8 text-green-600 opacity-20" />
            </div>
          </div>

          {/* Win Rate */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Win Rate</p>
                <p className="text-3xl font-bold text-purple-600 mt-1">{winRate}%</p>
              </div>
              <TrendingUp className="w-8 h-8 text-purple-600 opacity-20" />
            </div>
          </div>

          {/* Average Score */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Average Score</p>
                <p className="text-3xl font-bold text-orange-600 mt-1">
                  {profile.collaborationStats.avgScore}/10
                </p>
              </div>
              <div className="text-4xl">⭐</div>
            </div>
          </div>
        </div>

        {/* Achievement Cards */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Achievements</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Participant Badge */}
            {profile.collaborationStats.total > 0 && (
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-6">
                <div className="text-3xl mb-2">👥</div>
                <h3 className="font-bold text-blue-900">Active Participant</h3>
                <p className="text-sm text-blue-800 mt-1">
                  Joined {profile.collaborationStats.total} collaboration{
                    profile.collaborationStats.total !== 1 ? 's' : ''
                  }
                </p>
              </div>
            )}

            {/* Champion Badge */}
            {profile.collaborationStats.wins >= 3 && (
              <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-6">
                <div className="text-3xl mb-2">🏆</div>
                <h3 className="font-bold text-green-900">Champion</h3>
                <p className="text-sm text-green-800 mt-1">
                  Won {profile.collaborationStats.wins} collaboration{
                    profile.collaborationStats.wins !== 1 ? 's' : ''
                  }
                </p>
              </div>
            )}

            {/* Highly Rated Badge */}
            {profile.collaborationStats.avgScore >= 8 && (
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-lg p-6">
                <div className="text-3xl mb-2">⭐</div>
                <h3 className="font-bold text-orange-900">Highly Rated</h3>
                <p className="text-sm text-orange-800 mt-1">
                  Average score: {profile.collaborationStats.avgScore}/10
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/collaborations"
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
            >
              View My Collaborations
            </Link>
            <Link
              href="/leaderboard"
              className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-colors"
            >
              View Leaderboard
            </Link>
            <Link
              href="/plans"
              className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition-colors"
            >
              Start New Collaboration
            </Link>
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="px-6 py-2 bg-destructive hover:bg-destructive/90 disabled:opacity-50 text-destructive-foreground rounded-lg font-semibold transition-colors flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
