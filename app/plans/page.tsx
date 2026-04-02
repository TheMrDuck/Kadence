'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Plus, Loader, AlertCircle, Upload, X } from 'lucide-react';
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
  const [importMode, setImportMode] = useState<'file' | 'preset' | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleImportPreset = async () => {
    setImporting(true);
    try {
      // Fetch the 8-week curriculum from public directory
      const curriculumResponse = await fetch('/8-week-curriculum.json');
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
          sourceFile: '8-week-curriculum.json',
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to import plan');
      }

      toast.success('8-Week Curriculum imported successfully!');
      setShowImportModal(false);
      setImportMode(null);
      fetchPlans();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to import curriculum');
      console.error(error);
    } finally {
      setImporting(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    try {
      setImporting(true);

      // Validate file type
      if (!file.name.endsWith('.json')) {
        throw new Error('Please upload a valid JSON file');
      }

      // Read file
      const fileContent = await file.text();
      const planData = JSON.parse(fileContent);

      // Validate plan structure
      if (!planData.name || !Array.isArray(planData.weeks)) {
        throw new Error('Invalid plan structure. Must have "name" and "weeks" array.');
      }

      // Import via API
      const response = await fetch('/api/external-plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planData,
          sourceFile: file.name,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to import plan');
      }

      toast.success(`Plan "${planData.name}" imported successfully!`);
      setShowImportModal(false);
      setImportMode(null);
      fetchPlans();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to import plan');
      console.error(error);
    } finally {
      setImporting(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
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
            Get started by importing the 8-week master blueprint curriculum or uploading your own plan.
          </p>
          <button
            onClick={() => {
              setShowImportModal(true);
              setImportMode('preset');
            }}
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
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900">Import Plan</h2>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setImportMode(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {!importMode ? (
              <div className="space-y-3">
                <button
                  onClick={() => setImportMode('preset')}
                  className="w-full text-left px-4 py-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="font-medium text-gray-900">📚 8-Week Curriculum</div>
                  <div className="text-sm text-gray-600 mt-1">Import the preset 8-week development plan (280+ tasks)</div>
                </button>

                <button
                  onClick={() => setImportMode('file')}
                  className="w-full text-left px-4 py-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="font-medium text-gray-900">📤 Upload Custom Plan</div>
                  <div className="text-sm text-gray-600 mt-1">Upload your own plan as a JSON file</div>
                </button>
              </div>
            ) : importMode === 'preset' ? (
              <div className="space-y-4">
                <div className="bg-blue-50 rounded-lg p-4">
                  <p className="text-sm text-blue-900">
                    The 8-week master blueprint includes 3 parallel streams: Web MVC, Unity Game, and Logic, with comprehensive tasks and skill progression.
                  </p>
                </div>

                <button
                  onClick={handleImportPreset}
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

                <button
                  onClick={() => setImportMode(null)}
                  disabled={importing}
                  className="w-full px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  Back
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                    dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
                  }`}
                >
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600 mb-2">
                    Drag and drop your plan JSON file here, or click to browse
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleFileUpload(e.target.files[0]);
                      }
                    }}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={importing}
                    className="text-blue-600 hover:text-blue-700 font-medium text-sm disabled:opacity-50"
                  >
                    Select file
                  </button>
                </div>

                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-600">
                    Expected format: JSON with `name` (string) and `weeks` (array) fields
                  </p>
                </div>

                <button
                  onClick={() => setImportMode(null)}
                  disabled={importing}
                  className="w-full px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  Back
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
