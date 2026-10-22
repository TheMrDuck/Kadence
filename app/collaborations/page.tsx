'use client';

import React, { useState, useEffect } from 'react';
import { Users, Plus, Loader, AlertCircle, TrendingUp, Trophy, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { DrawablyButton } from 'drawably/react';

interface Collaboration {
  id: string;
  planTaskId: string;
  planTaskTitle: string;
  user1Id: string;
  user1Name: string;
  user2Id: string;
  user2Name: string;
  status: 'active' | 'completed';
  participantCount: number;
  submissionCount: number;
  createdAt: string;
  updatedAt: string;
}

export default function CollaborationsPage() {
  const router = useRouter();
  const [collaborations, setCollaborations] = useState<Collaboration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCollaborations();
  }, []);

  const fetchCollaborations = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/collaborations');
      
      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }
      
      if (!response.ok) throw new Error('Failed to fetch collaborations');
      const json = await response.json();
      setCollaborations(json.data || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load collaborations');
      toast.error('Failed to load collaborations');
    } finally {
      setLoading(false);
    }
  };

  const activeCollaborations = collaborations.filter((c) => c.status === 'active');
  const completedCollaborations = collaborations.filter((c) => c.status === 'completed');

  const getStatusBadge = (status: string, submissionCount: number) => {
    if (status === 'completed') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-verdigris/10 text-verdigris dark:text-verdigris text-xs font-semibold rounded-lg border border-verdigris/30">
          <Trophy className="w-3 h-3" />
          Completed
        </span>
      );
    }

    if (submissionCount === 2) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary text-xs font-semibold rounded-lg border border-primary/30">
          <TrendingUp className="w-3 h-3" />
          In Review
        </span>
      );
    }

    return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-ochre/10 text-ochre dark:text-ochre text-xs font-semibold rounded-lg border border-ochre/30">
        <Loader className="w-3 h-3 animate-spin" />
        Awaiting Submissions
      </span>
    );
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background text-foreground p-4 md:p-8 transition-colors duration-300">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <Loader className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Loading collaborations...</p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground p-4 md:p-8 transition-colors duration-300">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary/10 rounded-lg">
              <Users className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground">
                Collaborations
              </h1>
              <p className="text-muted-foreground text-sm mt-1">
                Work on tasks with peers and compare implementations
              </p>
            </div>
          </div>
          <Link href="/plans">
            <DrawablyButton
              variant="solid"
              className="px-4 py-2 text-sm font-semibold cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                New Collaboration
              </span>
            </DrawablyButton>
          </Link>
        </header>

        {/* Error State */}
        {error && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 flex items-start gap-3 animate-slide-down">
            <AlertCircle className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-destructive">Error</h3>
              <p className="text-sm text-destructive/80 mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Stats */}
        {!error && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-card border border-border rounded-lg p-6 shadow-resting hover:shadow-hover transition-shadow">
              <p className="text-sm text-muted-foreground font-medium">Active</p>
              <p className="text-3xl font-bold text-primary mt-1">{activeCollaborations.length}</p>
            </div>
            <div className="bg-card border border-border rounded-lg p-6 shadow-resting hover:shadow-hover transition-shadow">
              <p className="text-sm text-muted-foreground font-medium">Completed</p>
              <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-1">{completedCollaborations.length}</p>
            </div>
            <div className="bg-card border border-border rounded-lg p-6 shadow-resting hover:shadow-hover transition-shadow">
              <p className="text-sm text-muted-foreground font-medium">Total</p>
              <p className="text-3xl font-bold text-accent mt-1">{collaborations.length}</p>
            </div>
          </div>
        )}

        {/* Active Collaborations */}
        {activeCollaborations.length > 0 && (
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
              <div className="w-1 h-6 bg-primary rounded-full" />
              Active Collaborations
            </h2>
            <div className="space-y-4">
              {activeCollaborations.map((collab) => (
                <Link
                  key={collab.id}
                  href={`/collaborations/${collab.id}`}
                   className="block bg-card border border-border hover:border-primary/50 hover:shadow-hover rounded-lg p-6 transition-[colors,shadow] group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors truncate">
                        {collab.planTaskTitle}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        <span className="font-semibold text-foreground">{collab.user1Name}</span>
                        <span className="text-muted-foreground"> & </span>
                        <span className="font-semibold text-foreground">{collab.user2Name}</span>
                      </p>
                    </div>
                    {getStatusBadge(collab.status, collab.submissionCount)}
                  </div>

                  <div className="flex items-center justify-between text-sm text-muted-foreground pt-3 border-t border-border">
                    <div className="flex items-center gap-1">
                      <span>{collab.submissionCount} of 2 submissions</span>
                      <div className="flex gap-1 ml-2">
                        {[0, 1].map((i) => (
                          <div
                            key={i}
                            className={`w-2 h-2 rounded-full ${
                              i < collab.submissionCount
                                ? 'bg-primary'
                                : 'bg-muted'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="text-primary font-semibold group-hover:translate-x-1 transition-transform">
                      View Details →
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Completed Collaborations */}
        {completedCollaborations.length > 0 && (
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />
              Completed
            </h2>
            <div className="space-y-4">
              {completedCollaborations.map((collab) => (
                <Link
                  key={collab.id}
                  href={`/collaborations/${collab.id}`}
                   className="block bg-card border border-border hover:border-green-600/30 hover:shadow-hover rounded-lg p-6 transition-[colors,shadow] group opacity-80 hover:opacity-100"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-foreground group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors truncate">
                        {collab.planTaskTitle}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        <span className="font-semibold text-foreground">{collab.user1Name}</span>
                        <span className="text-muted-foreground"> & </span>
                        <span className="font-semibold text-foreground">{collab.user2Name}</span>
                      </p>
                    </div>
                    {getStatusBadge(collab.status, collab.submissionCount)}
                  </div>

                  <div className="flex items-center justify-between text-sm text-muted-foreground pt-3 border-t border-border">
                    <div>
                      Completed {new Date(collab.updatedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric'
                      })}
                    </div>
                    <div className="text-green-600 dark:text-green-400 font-semibold">
                      Review →
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Empty State */}
        {collaborations.length === 0 && !error && (
          <div className="bg-card border-2 border-dashed border-border rounded-lg p-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary/20 mb-4">
              <Users className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">No Collaborations Yet</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Create your first collaboration by importing a learning plan and selecting a task to work on with a partner
            </p>
            <Link href="/plans">
              <DrawablyButton
                variant="solid"
                className="px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  Import Plan & Start
                </span>
              </DrawablyButton>
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
