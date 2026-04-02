'use client';

import React, { useState, useEffect } from 'react';
import { Users, Plus, Loader, AlertCircle, TrendingUp, Trophy } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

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
      if (!response.ok) throw new Error('Failed to fetch collaborations');
      const data = await response.json();
      setCollaborations(data);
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
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
          <Trophy className="w-3 h-3" />
          Completed
        </span>
      );
    }

    if (submissionCount === 2) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full">
          <TrendingUp className="w-3 h-3" />
          In Review
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-800 text-xs font-semibold rounded-full">
        <Loader className="w-3 h-3 animate-spin" />
        Awaiting Submissions
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <Loader className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
              <p className="text-gray-600">Loading collaborations...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 flex items-center gap-3">
              <Users className="w-10 h-10 text-blue-600" />
              Collaborations
            </h1>
            <p className="text-gray-600 mt-2">
              Work on tasks with your partner and compare implementations
            </p>
          </div>
          <Link
            href="/plans"
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
          >
            <Plus className="w-5 h-5" />
            New Collaboration
          </Link>
        </div>

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-900">Error</h3>
              <p className="text-sm text-red-800 mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Stats */}
        {!error && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <p className="text-sm text-gray-600">Active Collaborations</p>
              <p className="text-3xl font-bold text-blue-600 mt-1">{activeCollaborations.length}</p>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <p className="text-sm text-gray-600">Completed</p>
              <p className="text-3xl font-bold text-green-600 mt-1">{completedCollaborations.length}</p>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-3xl font-bold text-purple-600 mt-1">{collaborations.length}</p>
            </div>
          </div>
        )}

        {/* Active Collaborations */}
        {activeCollaborations.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Active Collaborations</h2>
            <div className="space-y-4">
              {activeCollaborations.map((collab) => (
                <Link
                  key={collab.id}
                  href={`/collaborations/${collab.id}`}
                  className="block bg-white border border-gray-200 hover:border-blue-300 hover:shadow-lg rounded-lg p-6 transition-all group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                        {collab.planTaskTitle}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        <span className="font-semibold">{collab.user1Name}</span> & <span className="font-semibold">{collab.user2Name}</span>
                      </p>
                    </div>
                    {getStatusBadge(collab.status, collab.submissionCount)}
                  </div>

                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <div>
                      <span>{collab.submissionCount} of 2 submissions</span>
                    </div>
                    <div className="text-blue-600 font-semibold group-hover:translate-x-1 transition-transform">
                      View Details →
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Completed Collaborations */}
        {completedCollaborations.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Completed Collaborations</h2>
            <div className="space-y-4">
              {completedCollaborations.map((collab) => (
                <Link
                  key={collab.id}
                  href={`/collaborations/${collab.id}`}
                  className="block bg-white border border-gray-200 hover:border-green-300 hover:shadow-lg rounded-lg p-6 transition-all group opacity-75"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-900 group-hover:text-green-600 transition-colors">
                        {collab.planTaskTitle}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        <span className="font-semibold">{collab.user1Name}</span> & <span className="font-semibold">{collab.user2Name}</span>
                      </p>
                    </div>
                    {getStatusBadge(collab.status, collab.submissionCount)}
                  </div>

                  <div className="text-sm text-gray-600">
                    Completed on {new Date(collab.updatedAt).toLocaleDateString()}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {collaborations.length === 0 && !error && (
          <div className="bg-white border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
            <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">No Collaborations Yet</h3>
            <p className="text-gray-600 mb-6">
              Create your first collaboration by importing a plan and selecting a task to work on with your partner
            </p>
            <Link
              href="/plans"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
            >
              <Plus className="w-5 h-5" />
              Import Plan & Start
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
