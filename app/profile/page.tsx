'use client';

import React, { useState, useEffect, Component, ReactNode } from 'react';
import {
  User,
  Trophy,
  TrendingUp,
  BarChart3,
  Loader,
  AlertCircle,
  History,
  LogOut,
  RefreshCw,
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

// Error Boundary Component
interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ProfileErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[Profile ErrorBoundary] Caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.state.error?.message.includes('Token expired') || this.state.error?.message.includes('Unauthorized')) {
        return (
          <div className="min-h-screen bg-background px-4 py-6 sm:px-6 flex items-center justify-center">
            <div className="text-center max-w-md">
              <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-8">
                <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
                <h2 className="text-xl font-bold text-foreground mb-2">Session Expired</h2>
                <p className="text-muted-foreground mb-6">
                  Your session has expired. Please log in again.
                </p>
                <button
                  onClick={() => (window.location.href = '/login')}
                  className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90"
                >
                  Go to Login
                </button>
              </div>
            </div>
          </div>
        );
      }

      return (
          <div className="min-h-screen bg-background px-4 py-6 sm:px-6 flex items-center justify-center">
            <div className="text-center max-w-md">
              <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-8">
                <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
                <h2 className="text-xl font-bold text-foreground mb-2">Something went wrong</h2>
              <p className="text-muted-foreground mb-6">
                {this.state.error?.message || 'An unexpected error occurred'}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 flex items-center gap-2 mx-auto"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function ProfileContent() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [pendingLogout, setPendingLogout] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        const response = await fetch('/api/users/profile');
        
        // Handle 401 - token expired or invalid
        if (response.status === 401) {
          if (isMounted) {
            throw new Error('Session expired. Please log in again.');
          }
          return;
        }
        
        // Handle other error status codes
        if (!response.ok) {
          // Try to get error message from response
          try {
            const errorData = await response.json();
            throw new Error(errorData.error || `HTTP error ${response.status}`);
          } catch {
            throw new Error(`Failed to fetch profile (${response.status})`);
          }
        }

        const json = await response.json();
        const profileData = json.data;
        
        // Validate response structure
        if (!profileData || typeof profileData !== 'object') {
          throw new Error('Invalid response from server');
        }
        
        if (!profileData.id) {
          throw new Error('Missing user ID in response');
        }
        
        if (isMounted) {
          setProfile(profileData);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          const errorMessage = err instanceof Error ? err.message : 'Failed to load profile';
          console.error('[Profile] Fetch error:', errorMessage);
          setError(errorMessage);
          setProfile(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogout = async () => {
    setPendingLogout(false);
    setIsLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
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

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background px-4 py-6 sm:px-6">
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

  // Error state
  if (error || !profile) {
    return (
      <div className="min-h-screen bg-background px-4 py-6 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <Link href="/" className="text-primary hover:text-primary/80 mb-6 inline-block">
            ← Back
          </Link>
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-6 flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-destructive mt-0.5" />
            <div>
              <h3 className="text-lg font-bold text-destructive">Error Loading Profile</h3>
              <p className="text-destructive/80 mt-1">{error || 'Profile not found'}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Safe data access with fallbacks
  const createdAt = profile.createdAt || new Date().toISOString();
  const stats = profile.collaborationStats || { total: 0, wins: 0, avgScore: 0 };
  const name = profile.name || 'User';
  const email = profile.email || '';

  // Format date safely
  let memberSince = 'Unknown';
  try {
    memberSince = new Date(createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    memberSince = 'Unknown';
  }

  // Calculate win rate safely
  const winRate = stats.total > 0 ? Math.round((stats.wins / stats.total) * 100) : 0;

  // Safe avgScore
  const avgScore = typeof stats.avgScore === 'number' ? stats.avgScore : 0;

  return (
    <div className="min-h-screen bg-background text-foreground px-4 py-6 sm:px-6 overflow-x-hidden">
      <div className="max-w-4xl mx-auto w-full space-y-8">
        {/* Header */}
        <div>
          <Link href="/" className="text-primary hover:text-primary/80 mb-6 inline-block">
            ← Back
          </Link>

          <div className="bg-card border border-border rounded-xl p-8">
            <div className="flex items-start justify-between flex-col md:flex-row gap-6">
              <div className="flex items-start gap-6">
                <div className="w-24 h-24 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center rotate-3">
                  <User className="w-12 h-12 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold text-foreground">{name}</h1>
                  <p className="text-muted-foreground mt-1">{email}</p>
                  <p className="text-sm text-muted-foreground/75 mt-2">Member since {memberSince}</p>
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
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Collaborations</p>
                <p className="text-3xl font-bold text-foreground mt-1">{stats.total}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-primary opacity-20" />
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Wins</p>
                <p className="text-3xl font-bold text-verdigris mt-1">{stats.wins}</p>
              </div>
              <Trophy className="w-8 h-8 text-verdigris opacity-20" />
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Win Rate</p>
                <p className="text-3xl font-bold text-secondary mt-1">{winRate}%</p>
              </div>
              <TrendingUp className="w-8 h-8 text-secondary opacity-20" />
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Average Score</p>
                <p className="text-3xl font-bold text-ochre mt-1">
                  {avgScore.toFixed(1)}/10
                </p>
              </div>
              <div className="text-4xl">⭐</div>
            </div>
          </div>
        </div>

        {/* Collaboration Stats */}
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-4">Collaboration Stats</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {stats.total > 0 && (
              <div className="bg-primary/10 border border-primary/30 rounded-xl p-6">
                <div className="text-3xl mb-2">👥</div>
                <h3 className="font-bold text-primary">Active Participant</h3>
                <p className="text-sm text-primary/80 mt-1">
                  Joined {stats.total} collaboration{stats.total !== 1 ? 's' : ''}
                </p>
              </div>
            )}

            {stats.wins >= 3 && (
              <div className="bg-verdigris/10 border border-verdigris/30 rounded-xl p-6">
                <div className="text-3xl mb-2">🏆</div>
                <h3 className="font-bold text-verdigris">Champion</h3>
                <p className="text-sm text-verdigris/80 mt-1">
                  Won {stats.wins} collaborations
                </p>
              </div>
            )}

            {avgScore >= 7 && (
              <div className="bg-ochre/10 border border-ochre/30 rounded-xl p-6">
                <div className="text-3xl mb-2">⭐</div>
                <h3 className="font-bold text-ochre">High Scorer</h3>
                <p className="text-sm text-ochre/80 mt-1">
                  Average score: {avgScore.toFixed(1)}/10
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4 flex-col md:flex-row">
          {pendingLogout ? (
            <span className="flex-1 flex items-center gap-2">
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex-1 px-6 py-3 bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-xl font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                Confirm logout
              </button>
              <button
                onClick={() => setPendingLogout(false)}
                className="px-6 py-3 bg-secondary hover:bg-secondary/80 text-foreground rounded-xl font-semibold transition-colors flex items-center justify-center"
              >
                Cancel
              </button>
            </span>
          ) : (
            <button
              onClick={() => setPendingLogout(true)}
              disabled={isLoggingOut}
              className="flex-1 px-6 py-3 bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-xl font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <LogOut className="w-5 h-5" />
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </button>
          )}
          <Link
            href="/settings"
            className="flex-1 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-semibold transition-colors text-center flex items-center justify-center gap-2"
          >
            ⚙️ Settings
          </Link>
        </div>
      </div>
    </div>
  );
}

// Main export with ErrorBoundary wrapper
export default function UserProfilePage() {
  return (
    <ProfileErrorBoundary>
      <ProfileContent />
    </ProfileErrorBoundary>
  );
}