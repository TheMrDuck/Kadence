'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Loader, AlertCircle, Upload } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

interface Plan {
  id: string;
  name: string;
  description?: string;
  weeks: Array<{ weekNumber: number }>;
  createdAt: string;
}

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/external-plans');
      if (!response.ok) {
        throw new Error('Failed to fetch plans');
      }
      const result = await response.json();
      setPlans(result.data || []);
    } catch (error) {
      toast.error('Failed to load plans');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleImportCurriculum = async () => {
    setImporting(true);
    try {
      // Fetch the 8-week curriculum
      const curriculumResponse = await fetch('/plans/8-week-curriculum.json');
      if (!curriculumResponse.ok) {
        throw new Error('Failed to load curriculum');
      }
      const planData = await curriculumResponse.json();

      // Import via API
      const response = await fetch('/api/external-plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planData,
          sourceFile: 'plans/8-week-curriculum.json',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to import plan');
      }

      toast.success('8-Week Curriculum imported successfully!');
      setShowImportModal(false);
      fetchPlans();
    } catch (error) {
      toast.error('Failed to import curriculum');
      console.error(error);
    } finally {
      setImporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading plans...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-bold text-gray-900">External Plans</h1>
          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
          >
            <Plus className="w-5 h-5" />
            Import Plan
          </button>
        </div>
        <p className="text-gray-600">
          Import structured curricula and track your progress through organized tasks.
        </p>
      </div>

      {/* Plans Grid */}
      {plans.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">No Plans Yet</h2>
          <p className="text-gray-600 mb-6 max-w-sm mx-auto">
            Get started by importing the 8-week master blueprint curriculum.
          </p>
          <button
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
          >
            <Upload className="w-5 h-5" />
            Import 8-Week Curriculum
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <Link key={plan.id} href={`/plans/${plan.id}`}>
              <div className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow cursor-pointer h-full overflow-hidden">
                <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
                  <h3 className="text-lg font-bold">{plan.name}</h3>
                  {plan.description && (
                    <p className="text-blue-100 text-sm mt-2 line-clamp-2">{plan.description}</p>
                  )}
                </div>

                <div className="p-6">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <div className="text-gray-600 text-xs font-medium mb-1">Weeks</div>
                      <div className="text-2xl font-bold text-gray-900">
                        {plan.weeks.length}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-600 text-xs font-medium mb-1">Created</div>
                      <div className="text-sm text-gray-900">
                        {new Date(plan.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <button className="w-full px-4 py-2 bg-blue-50 text-blue-600 rounded-lg font-medium hover:bg-blue-100 transition-colors">
                    View Plan →
                  </button>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Import Plan</h2>

            <div className="space-y-4 mb-6">
              <button
                onClick={handleImportCurriculum}
                disabled={importing}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-lg font-medium transition-colors"
              >
                {importing ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5" />
                    Import 8-Week Curriculum
                  </>
                )}
              </button>
            </div>

            <div className="bg-blue-50 rounded-lg p-4 mb-6">
              <p className="text-sm text-blue-900">
                The 8-week master blueprint includes 3 parallel streams: Web MVC, Unity Game,
                and Logic, with comprehensive tasks and skill progression.
              </p>
            </div>

            <button
              onClick={() => setShowImportModal(false)}
              className="w-full px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
