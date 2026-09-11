'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Loader, AlertCircle, Calendar, Users, Trophy } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import SubmissionForm from '@/components/collaboration/SubmissionForm';
import RatingForm from '@/components/collaboration/RatingForm';
import SubmissionComparison from '@/components/collaboration/SubmissionComparison';
import DecisionForm from '@/components/collaboration/DecisionForm';

interface ReviewScores {
  readability?: number;
  robustness?: number;
  simplicity?: number;
}

interface Submission {
  id: string;
  userId: string;
  userName: string;
  artifacts: string;
  notes: string;
  reviewScores?: ReviewScores;
  createdAt: string;
}

interface CollaborationData {
  id: string;
  planTaskId: string;
  planTaskTitle: string;
  planTaskDescription: string;
  user1Id: string;
  user1Name: string;
  user2Id: string;
  user2Name: string;
  status: 'active' | 'completed';
  submissions: Submission[];
  decision?: {
    winnerId: string;
    winnerName: string;
    hybridFlag: boolean;
    notes: string;
  };
  currentUserId: string;
  createdAt?: string;
}

type Stage = 'submit' | 'review' | 'compare' | 'decide' | 'completed';

export default function CollaborationDetailPage() {
  const params = useParams();
  const collabId = params.collabId as string;
  const [collaboration, setCollaboration] = useState<CollaborationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>('submit');

  const fetchCollaboration = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/collaborations/${collabId}`);
      if (!response.ok) throw new Error('Failed to fetch collaboration');
      const data = await response.json();
      setCollaboration(data);

      // Determine stage based on submissions and decision
      if (data.status === 'completed') {
        setStage('completed');
      } else if (data.submissions.length === 2 && !data.decision) {
        setStage('compare');
      } else if (data.submissions.length === 2) {
        setStage('completed');
      } else if (data.submissions.length === 1) {
        setStage('review');
      } else {
        setStage('submit');
      }

      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load collaboration');
      toast.error('Failed to load collaboration');
    } finally {
      setLoading(false);
    }
  }, [collabId]);

  useEffect(() => {
    if (collabId) {
      fetchCollaboration();
    }
  }, [collabId, fetchCollaboration]);

  const handleSubmissionSuccess = () => {
    toast.success('Submission recorded!');
    fetchCollaboration();
  };

  const handleRatingSuccess = () => {
    toast.success('Rating submitted!');
    fetchCollaboration();
  };

  const handleDecisionSuccess = () => {
    toast.success('Winner recorded! Collaboration completed.');
    fetchCollaboration();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted/30 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <Loader className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Loading collaboration...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !collaboration) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted/30 p-6">
        <div className="max-w-6xl mx-auto">
          <Link
            href="/collaborations"
            className="flex items-center gap-2 text-primary hover:text-primary/80 mb-6"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Collaborations
          </Link>

          <div className="bg-red-50 border border-red-200 rounded-lg p-6 flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-destructive mt-0.5" />
            <div>
              <h3 className="text-lg font-bold text-red-900">Error</h3>
              <p className="text-red-800 mt-1">{error || 'Collaboration not found'}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentUserSubmission = collaboration.submissions.find(
    (s) => s.userId === collaboration.currentUserId
  );
  const partnerSubmission = collaboration.submissions.find(
    (s) => s.userId !== collaboration.currentUserId
  );
  const hasRatedPartner = partnerSubmission?.reviewScores;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/30 p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <Link
            href="/collaborations"
            className="flex items-center gap-2 text-primary hover:text-primary/80 mb-6"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Collaborations
          </Link>

          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold text-foreground">{collaboration.planTaskTitle}</h1>
              {collaboration.planTaskDescription && (
                <p className="text-muted-foreground mt-2">{collaboration.planTaskDescription}</p>
              )}
            </div>
            <div className="text-right">
              <span
                className={`inline-block px-4 py-2 rounded-full font-semibold ${
                  collaboration.status === 'completed'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-blue-100 text-blue-800'
                }`}
              >
                {collaboration.status === 'completed' ? '✓ Completed' : '◯ Active'}
              </span>
            </div>
          </div>

          {/* Participants */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span>
                <span className="font-semibold">{collaboration.user1Name}</span> & <span className="font-semibold">{collaboration.user2Name}</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>Created {new Date(collaboration.createdAt || '').toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* Progress Indicator */}
        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${collaboration.submissions.length >= 1 ? 'bg-verdigris' : 'bg-muted'}`} />
              <span className="text-sm font-medium">Submissions</span>
            </div>
            <span className="text-sm font-semibold text-muted-foreground">
              {collaboration.submissions.length} / 2
            </span>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${collaboration.submissions.length === 2 && !collaboration.decision ? 'bg-primary' : collaboration.decision ? 'bg-verdigris' : 'bg-muted'}`} />
              <span className="text-sm font-medium">Reviewed & Decided</span>
            </div>
          </div>
        </div>

        {/* Main Content */}
        {stage === 'submit' && (
          <SubmissionForm
            collaborationId={collaboration.id}
            taskTitle={collaboration.planTaskTitle}
            hasSubmitted={!!currentUserSubmission}
            onSubmitted={handleSubmissionSuccess}
          />
        )}

        {stage === 'review' && (
          <div className="space-y-6">
            {currentUserSubmission ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <h3 className="text-lg font-bold text-green-900 mb-2">✓ Your Submission</h3>
                <p className="text-green-800">
                  You&apos;ve submitted your solution. Waiting for {collaboration.user1Id === collaboration.currentUserId ? collaboration.user2Name : collaboration.user1Name} to submit theirs.
                </p>
              </div>
            ) : null}

            {partnerSubmission && !hasRatedPartner && (
              <RatingForm
                submissionId={partnerSubmission.id}
                collaborationId={collaboration.id}
                authorName={partnerSubmission.userName}
                onRated={handleRatingSuccess}
              />
            )}

            {hasRatedPartner && !currentUserSubmission && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <h3 className="text-lg font-bold text-blue-900 mb-2">Waiting for You</h3>
                <p className="text-blue-800">
                  {partnerSubmission.userName} has submitted their solution, but you haven&apos;t submitted yours yet. Please submit your implementation above.
                </p>
              </div>
            )}
          </div>
        )}

        {stage === 'compare' && (
          <SubmissionComparison
            submission1={
              collaboration.submissions[0]
                ? {
                    id: collaboration.submissions[0].id,
                    userId: collaboration.submissions[0].userId,
                    userName: collaboration.submissions[0].userName,
                    artifacts: collaboration.submissions[0].artifacts,
                    notes: collaboration.submissions[0].notes,
                    reviewScores: collaboration.submissions[0].reviewScores,
                    createdAt: collaboration.submissions[0].createdAt,
                  }
                : undefined
            }
            submission2={
              collaboration.submissions[1]
                ? {
                    id: collaboration.submissions[1].id,
                    userId: collaboration.submissions[1].userId,
                    userName: collaboration.submissions[1].userName,
                    artifacts: collaboration.submissions[1].artifacts,
                    notes: collaboration.submissions[1].notes,
                    reviewScores: collaboration.submissions[1].reviewScores,
                    createdAt: collaboration.submissions[1].createdAt,
                  }
                : undefined
            }
          />
        )}

        {stage === 'compare' && !collaboration.decision && (
          <DecisionForm
            collaborationId={collaboration.id}
            user1Name={collaboration.user1Name}
            user1Id={collaboration.user1Id}
            user2Name={collaboration.user2Name}
            user2Id={collaboration.user2Id}
            onDecisionMade={handleDecisionSuccess}
          />
        )}

        {stage === 'completed' && collaboration.decision && (
          <div className="bg-gradient-to-r from-sage/10 to-sage/5 border border-sage/20 rounded-lg p-8">
            <div className="text-center">
              <Trophy className="w-16 h-16 text-primary mx-auto mb-4" />
              <h2 className="text-3xl font-bold text-foreground mb-2">Collaboration Completed</h2>
              <p className="text-lg text-muted-foreground mb-6">
                <span className="font-bold">{collaboration.decision.winnerName}</span> won this collaboration
              </p>

              {collaboration.decision.hybridFlag && (
                <div className="bg-card rounded-lg p-4 mb-6 inline-block">
                  <p className="text-sm text-muted-foreground">
                    ✓ Best parts of both solutions were merged
                  </p>
                </div>
              )}

              {collaboration.decision.notes && (
                <div className="bg-card rounded-lg p-6 max-w-2xl mx-auto text-left">
                  <h4 className="font-bold text-foreground mb-3">Decision Notes</h4>
                  <p className="text-muted-foreground whitespace-pre-wrap">{collaboration.decision.notes}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
