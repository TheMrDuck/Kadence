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
    if (!confirm('Are you sure you want to delete this plan? This action cannot be undone.')) {
      return;
    }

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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading plan...</p>
        </div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <Link href="/plans" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6">
          <ArrowLeft className="w-4 h-4" />
          Back to Plans
        </Link>
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Plan Not Found</h1>
          <p className="text-gray-600">The plan you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <Link href="/plans" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Plans
        </Link>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{plan.name}</h1>
            {plan.description && (
              <p className="text-gray-600 mt-2">{plan.description}</p>
            )}
            <div className="text-sm text-gray-500 mt-3">
              Created {new Date(plan.createdAt).toLocaleDateString()} •{' '}
              {plan.weeks.length} weeks • {plan.weeks.reduce((acc, w) => acc + w.projects.length, 0)} projects
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors"
              title="Export plan as JSON"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white rounded-lg font-medium transition-colors"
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
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-gray-600 text-sm font-medium mb-2">Total Time</div>
          <div className="text-2xl font-bold text-gray-900">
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

        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-gray-600 text-sm font-medium mb-2">Tasks</div>
          <div className="text-2xl font-bold text-gray-900">
            {plan.weeks.reduce((acc, w) => {
              return acc + w.projects.reduce((p_acc, p) => p_acc + p.tasks.length, 0);
            }, 0)}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-gray-600 text-sm font-medium mb-2">Skills to Learn</div>
          <div className="text-2xl font-bold text-gray-900">
            {new Set(
              plan.weeks.flatMap((w) =>
                w.projects.flatMap((p) => p.skillsLearned)
              )
            ).size}
          </div>
        </div>
      </div>
    </div>
  );
}
