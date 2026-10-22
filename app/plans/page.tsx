'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Plus, Loader, AlertCircle, Upload, X, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { DrawablyButton } from 'drawably/react';
import NotebookFolio from '@/components/NotebookFolio';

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
  const importModalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const modal = importModalRef.current
    if (!modal || !showImportModal) return

    const focusable = modal.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    focusable?.focus()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowImportModal(false);
        setImportMode(null);
        return
      }
      if (e.key === 'Tab') {
        const focusables = modal.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [showImportModal])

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
      const curriculumResponse = await fetch('/8-week-curriculum.json');
      if (!curriculumResponse.ok) {
        throw new Error('Failed to load curriculum');
      }
      const planData = await curriculumResponse.json();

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

      toast.success('8-Week Curriculum imported successfully');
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

      if (!file.name.endsWith('.json')) {
        throw new Error('Please upload a valid JSON file');
      }

      const fileContent = await file.text();
      const planData = JSON.parse(fileContent);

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

      toast.success(`Plan "${planData.name}" imported successfully`);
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
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading plans...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <NotebookFolio>
        <div className="space-y-8">
          {/* Header */}
          <header className="animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <BookOpen className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-3xl md:text-4xl font-serif italic text-foreground">
                    Learning Plans
                  </h1>
                  <p className="text-muted-foreground text-sm mt-1">
                    Import structured curricula and collaborate with peers
                  </p>
                </div>
              </div>
              <DrawablyButton
                variant="solid"
                onClick={() => setShowImportModal(true)}
                className="px-4 py-2 font-semibold text-xs cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Plus className="w-4 h-4" />
                  Import Plan
                </span>
              </DrawablyButton>
            </div>
          </header>

          {/* Plans Grid */}
          {plans.length === 0 ? (
            <div className="bg-card/50 rounded-xl border border-dashed border-border/70 p-12 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary/20 mb-4">
                <BookOpen className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-xl font-serif italic text-foreground mb-2">No Plans Yet</h2>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto text-sm">
                Get started by importing the 8-week master blueprint curriculum or uploading your own learning plan.
              </p>
              <DrawablyButton
                variant="solid"
                onClick={() => {
                  setShowImportModal(true);
                  setImportMode('preset');
                }}
                className="px-5 py-2.5 font-semibold text-sm cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Import 8-Week Curriculum
                </span>
              </DrawablyButton>
            </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <Link key={plan.id} href={`/plans/${plan.id}`}>
                <div className="group bg-card rounded-xl border border-border shadow-resting hover:shadow-hover hover:border-primary/50 transition-[colors,shadow] duration-300 h-full overflow-hidden cursor-pointer">
                  {/* Header */}
                  <div className="bg-gradient-to-br from-primary/10 to-primary/5 border-b border-border p-6">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-primary/20 rounded-lg group-hover:bg-primary/30 transition-colors">
                        <BookOpen className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-foreground truncate group-hover:text-primary transition-colors">{plan.name}</h3>
                        {plan.description && (
                          <p className="text-muted-foreground text-sm mt-2 line-clamp-2">{plan.description}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-secondary/50 rounded-lg">
                        <div className="text-muted-foreground text-xs font-semibold mb-1">Total Weeks</div>
                        <div className="text-2xl font-bold text-foreground">
                          {plan.weeks.length}
                        </div>
                      </div>
                      <div className="p-3 bg-secondary/50 rounded-lg">
                        <div className="text-muted-foreground text-xs font-semibold mb-1">Created</div>
                        <div className="text-sm text-foreground font-medium">
                          {new Date(plan.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric'
                          })}
                        </div>
                      </div>
                    </div>

                    <button className="w-full px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg font-medium transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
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
          <div className="fixed inset-0 bg-scrim/50 flex items-center justify-center z-50 p-4 animate-fade-in" role="dialog" aria-modal="true" aria-label="Import Plan">
            <div ref={importModalRef} className="bg-card rounded-xl border border-border shadow-modal max-w-md w-full p-6 animate-scale-in">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-foreground">Import Plan</h2>
                <button
                  onClick={() => {
                    setShowImportModal(false);
                    setImportMode(null);
                  }}
                  className="p-1 text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-lg transition-colors"
                  aria-label="Close"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {!importMode ? (
                <div className="space-y-3">
                  <button
                    onClick={() => setImportMode('preset')}
                    className="w-full text-left px-4 py-3 border border-border rounded-lg hover:bg-secondary/50 transition-colors group"
                  >
                    <div className="font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-2">
                      <BookOpen className="w-5 h-5" />
                      8-Week Master Curriculum
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Import the preset 8-week development blueprint (280+ tasks)
                    </div>
                  </button>

                  <button
                    onClick={() => setImportMode('file')}
                    className="w-full text-left px-4 py-3 border border-border rounded-lg hover:bg-secondary/50 transition-colors group"
                  >
                    <div className="font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-2">
                      <Upload className="w-5 h-5" />
                      Upload Custom Plan
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Upload your own structured learning plan (JSON format)
                    </div>
                  </button>
                </div>
              ) : importMode === 'preset' ? (
                <div className="space-y-4">
                  <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
                    <p className="text-sm text-foreground">
                      The 8-week master blueprint includes 3 parallel streams: <span className="font-semibold">Web Development</span>, <span className="font-semibold">Game Development</span>, and <span className="font-semibold">Algorithm Mastery</span>, with comprehensive skill progression.
                    </p>
                  </div>

                  <button
                    onClick={handleImportPreset}
                    disabled={importing}
                    className="btn btn-primary w-full"
                  >
                    {importing ? (
                      <>
                        <Loader className="w-5 h-5 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5" />
                        Import Curriculum
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => setImportMode(null)}
                    disabled={importing}
                    className="btn btn-secondary w-full"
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
                      dragActive
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground mb-2">
                      Drag and drop your plan JSON file here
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
                      className="text-primary hover:text-primary/80 font-semibold text-sm disabled:opacity-50 transition-colors"
                    >
                      or click to browse
                    </button>
                  </div>

                  <div className="bg-secondary/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">Format:</span> JSON with `name` (string) and `weeks` (array) fields
                    </p>
                  </div>

                  <button
                    onClick={() => setImportMode(null)}
                    disabled={importing}
                    className="w-full px-4 py-2 text-foreground hover:bg-secondary/50 rounded-lg font-medium transition-colors disabled:opacity-50"
                  >
                    Back
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
        </div>
      </NotebookFolio>
    </main>
  );
}
