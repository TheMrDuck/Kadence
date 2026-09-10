'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { ArrowLeft, Loader, AlertCircle, Download, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import PlanBrowser from '@/components/planner/PlanBrowser';

interface ExternalPlan {
  id: string;
  name: string;
  description?: string;
  sourceFile?: string;
  weeks: Array<{
    weekNumber: number;
    title?: string;
    description?: string;
    projects: Array<{
      id: string;
      title: string;
      description?: string;
      skillsLearned: string[];
      tasks: Array<{
        id: string;
        title: string;
        description?: string;
        skillsLearned: string[];
        estimatedMinutes?: number;
        trackings?: Array<{
          status: string;
          linkedGoalId?: string;
          linkedTodoId?: string;
        }>;
      }>;
    }>;
  }>;
  createdAt: string;
  updatedAt: string;
}

export default function PlanDetailPage() {
  const params = useParams();
  const planId = params?.planId as string;

  const [plan, setPlan] = useState<ExternalPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(false);

  useEffect(() => {
    const fetchPlan = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/external-plans/${planId}`);
        if (!response.ok) {
          throw new Error('Failed to fetch plan');
        }
        const result = await response.json();
        setPlan(result.data);
      } catch (error) {
        toast.error('Failed to load plan');
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    if (planId) {
      fetchPlan();
    }
  }, [planId]);

  const handleDelete = async () => {
    setPendingDelete(false);
    setDeleting(true);
    try {
      const response = await fetch(`/api/external-plans/${planId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete plan');
      }

      toast.success('Plan deleted successfully');
      window.location.href = '/plans';
    } catch (error) {
      toast.error('Failed to delete plan');
      console.error(error);
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    try {
      // For now, just show a notification that export is available
      toast.success('Export feature coming soon!');
    } catch (error) {
      toast.error('Failed to export plan');
    }
  };

  const handleTaskConverted = async () => {
    // Refresh plan data to show updated tracking
    const response = await fetch(`/api/external-plans/${planId}`);
    if (response.ok) {
      const result = await response.json();
      setPlan(result.data);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background text-foreground flex items-center justify-center transition-colors duration-300">
        <div className="text-center">
          <Loader className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading plan...</p>
        </div>
      </main>
    );
  }

  if (!plan) {
    return (
      <main className="min-h-screen bg-background text-foreground p-6 transition-colors duration-300">
        <Link href="/plans" className="flex items-center gap-2 text-primary hover:text-primary/80 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Plans
        </Link>
        <div className="bg-card rounded-lg shadow border border-border p-8 text-center">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h1 className="text-xl font-bold text-foreground mb-2">Plan Not Found</h1>
          <p className="text-muted-foreground">The plan you&apos;re looking for doesn&apos;t exist.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground p-6 transition-colors duration-300">
      {/* Header */}
      <div className="mb-8 animate-fade-in">
        <Link href="/plans" className="flex items-center gap-2 text-primary hover:text-primary/80 mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Plans
        </Link>

        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">{plan.name}</h1>
            {plan.description && (
              <p className="text-muted-foreground mt-2">{plan.description}</p>
            )}
            <div className="text-sm text-muted-foreground mt-3">
              Created {new Date(plan.createdAt).toLocaleDateString()} •{' '}
              {plan.weeks.length} weeks • {plan.weeks.reduce((acc, w) => acc + w.projects.length, 0)} projects
            </div>
          </div>

          <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-card text-foreground border border-border rounded-lg hover:bg-muted transition-colors font-medium"
              title="Export plan as JSON"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            {pendingDelete ? (
              <span className="flex items-center gap-2">
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="px-3 py-2 text-sm text-destructive font-medium rounded-lg hover:bg-destructive/10 transition disabled:opacity-50"
                >
                  Confirm delete
                </button>
                <button
                  onClick={() => setPendingDelete(false)}
                  className="px-3 py-2 text-sm text-muted-foreground font-medium rounded-lg hover:bg-muted transition"
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                onClick={() => setPendingDelete(true)}
                disabled={deleting}
                className="flex items-center gap-2 px-4 py-2 bg-destructive hover:bg-destructive/90 disabled:bg-muted disabled:text-muted-foreground text-destructive-foreground rounded-lg font-medium transition-colors"
              >
                {deleting ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Plan Browser */}
      {plan && (
        <PlanBrowser
          planId={planId}
          weeks={plan.weeks}
          onTaskConverted={handleTaskConverted}
          isLoading={loading}
        />
      )}

      {/* Stats Section */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 animate-slide-up">
        <div className="bg-card rounded-lg shadow-resting border border-border p-6 hover:shadow-hover transition-shadow">
          <div className="text-muted-foreground text-sm font-medium mb-2">Total Time</div>
          <div className="text-2xl font-bold text-foreground">
            {plan.weeks.reduce((acc, w) => {
              return (
                acc +
                w.projects.reduce((p_acc, p) => {
                  return (
                    p_acc +
                    p.tasks.reduce((t_acc, t) => t_acc + (t.estimatedMinutes || 0), 0)
                  );
                }, 0)
              );
            }, 0)}{' '}
            min
          </div>
        </div>

        <div className="bg-card rounded-lg shadow-resting border border-border p-6 hover:shadow-hover transition-shadow">
          <div className="text-muted-foreground text-sm font-medium mb-2">Tasks</div>
          <div className="text-2xl font-bold text-foreground">
            {plan.weeks.reduce((acc, w) => {
              return acc + w.projects.reduce((p_acc, p) => p_acc + p.tasks.length, 0);
            }, 0)}
          </div>
        </div>

        <div className="bg-card rounded-lg shadow-resting border border-border p-6 hover:shadow-hover transition-shadow">
          <div className="text-muted-foreground text-sm font-medium mb-2">Skills to Learn</div>
          <div className="text-2xl font-bold text-foreground">
            {new Set(
              plan.weeks.flatMap((w) =>
                w.projects.flatMap((p) => p.skillsLearned)
              )
            ).size}
          </div>
        </div>
      </div>
    </main>
  );
}
