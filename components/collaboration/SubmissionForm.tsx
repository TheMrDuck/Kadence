import React, { useState } from 'react';
import { Send, Loader, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface SubmissionFormProps {
  collaborationId: string;
  taskTitle: string;
  hasSubmitted?: boolean;
  onSubmitted?: () => void;
  isLoading?: boolean;
}

export default function SubmissionForm({
  collaborationId,
  taskTitle,
  hasSubmitted = false,
  onSubmitted,
  isLoading = false,
}: SubmissionFormProps) {
  const [artifacts, setArtifacts] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!artifacts.trim()) {
      toast.error('Please provide artifacts or implementation link');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/collaborations/${collaborationId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          artifacts: artifacts.trim(),
          notes: notes.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to submit solution');
      }

      toast.success('Solution submitted successfully!');
      setArtifacts('');
      setNotes('');
      onSubmitted?.();
    } catch (error) {
      toast.error('Failed to submit solution');
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  if (hasSubmitted && !isLoading) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-6">
        <div className="flex items-start gap-3">
          <div className="text-green-700 text-lg">✓</div>
          <div>
            <h4 className="font-semibold text-green-900">Solution Submitted</h4>
            <p className="text-sm text-green-700 mt-1">
              Your implementation has been submitted. Waiting for your partner to submit theirs.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4">Submit Your Solution</h3>

      <p className="text-sm text-gray-600 mb-6">
        Task: <span className="font-semibold">{taskTitle}</span>
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Artifacts Input */}
        <div>
          <label htmlFor="artifacts" className="block text-sm font-medium text-gray-900 mb-2">
            Implementation / Artifacts *
          </label>
          <p className="text-xs text-gray-600 mb-3">
            Paste your code, GitHub link, or describe your implementation
          </p>
          <textarea
            id="artifacts"
            value={artifacts}
            onChange={(e) => setArtifacts(e.target.value)}
            disabled={submitting}
            placeholder="https://github.com/user/repo or paste code here..."
            className="w-full h-40 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-600 font-mono text-sm"
          />
          <div className="text-xs text-gray-600 mt-2">
            Tip: If it&apos;s code, you can paste it directly or link to a GitHub repo
          </div>
        </div>

        {/* Notes Input */}
        <div>
          <label htmlFor="notes" className="block text-sm font-medium text-gray-900 mb-2">
            Notes & Explanation
          </label>
          <p className="text-xs text-gray-600 mb-3">
            Explain your approach, design decisions, or trade-offs
          </p>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={submitting}
            placeholder="Describe your implementation approach, any challenges you faced, and key decisions you made..."
            className="w-full h-32 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-600 resize-none"
          />
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex gap-3 text-sm text-blue-900">
            <div className="mt-0.5">ℹ️</div>
            <div>
              <p className="font-medium mb-1">Submission Tips:</p>
              <ul className="space-y-1 text-blue-800 list-disc list-inside">
                <li>Keep your code clean and readable</li>
                <li>Include error handling and edge cases</li>
                <li>Explain your design choices in notes</li>
                <li>Your partner will rate readability, robustness, and simplicity</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex gap-3 justify-end pt-4">
          <button
            type="submit"
            disabled={submitting || !artifacts.trim()}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-lg font-semibold transition-colors"
          >
            {submitting ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                Submit Solution
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
