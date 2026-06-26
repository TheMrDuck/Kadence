import React, { useState } from 'react';
import { Send, Loader } from 'lucide-react';
import { toast } from 'sonner';

interface RatingFormProps {
  submissionId: string;
  collaborationId: string;
  authorName: string;
  onRated?: () => void;
}

interface Scores {
  readability: number;
  robustness: number;
  simplicity: number;
}

export default function RatingForm({
  submissionId,
  collaborationId,
  authorName,
  onRated,
}: RatingFormProps) {
  const [scores, setScores] = useState<Scores>({
    readability: 5,
    robustness: 5,
    simplicity: 5,
  });
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleScoreChange = (category: keyof Scores, value: number) => {
    setScores((prev) => ({
      ...prev,
      [category]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setSubmitting(true);
    try {
      const response = await fetch(`/api/collaborations/${collaborationId}/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId,
          scores: {
            readability: scores.readability,
            robustness: scores.robustness,
            simplicity: scores.simplicity,
          },
          feedback: feedback.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to submit rating');
      }

      toast.success('Rating submitted successfully!');
      onRated?.();
    } catch (error) {
      toast.error('Failed to submit rating');
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  const avgScore = Math.round(
    (scores.readability + scores.robustness + scores.simplicity) / 3
  );

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-2">Rate {authorName}&apos;s Solution</h3>
      <p className="text-sm text-gray-600 mb-6">
        Score their implementation on these three criteria
      </p>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Scoring Sliders */}
        <div className="space-y-6">
          {/* Readability */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-sm font-semibold text-gray-900">Readability</label>
              <span className="text-2xl font-bold text-blue-600">{scores.readability}</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={scores.readability}
              onChange={(e) => handleScoreChange('readability', parseInt(e.target.value))}
              disabled={submitting}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600 disabled:opacity-50"
            />
            <p className="text-xs text-gray-600 mt-2">
              Can you understand the code in 30 seconds?
            </p>
          </div>

          {/* Robustness */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-sm font-semibold text-gray-900">Robustness</label>
              <span className="text-2xl font-bold text-green-600">{scores.robustness}</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={scores.robustness}
              onChange={(e) => handleScoreChange('robustness', parseInt(e.target.value))}
              disabled={submitting}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600 disabled:opacity-50"
            />
            <p className="text-xs text-gray-600 mt-2">
              Does it handle edge cases? Will it break with bad input?
            </p>
          </div>

          {/* Simplicity */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-sm font-semibold text-gray-900">Simplicity</label>
              <span className="text-2xl font-bold text-purple-600">{scores.simplicity}</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={scores.simplicity}
              onChange={(e) => handleScoreChange('simplicity', parseInt(e.target.value))}
              disabled={submitting}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600 disabled:opacity-50"
            />
            <p className="text-xs text-gray-600 mt-2">
              How much complex code was used to solve the problem?
            </p>
          </div>
        </div>

        {/* Average Score Display */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-gray-200 rounded-lg p-4">
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-1">Average Score</p>
            <div className="text-4xl font-bold">
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                {avgScore}/10
              </span>
            </div>
          </div>
        </div>

        {/* Feedback */}
        <div>
          <label htmlFor="feedback" className="block text-sm font-medium text-gray-900 mb-2">
            Detailed Feedback (Optional)
          </label>
          <textarea
            id="feedback"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            disabled={submitting}
            placeholder="Share specific feedback: what was done well, what could be improved, any suggestions..."
            className="w-full h-32 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-600 resize-none"
          />
        </div>

        {/* Criteria Help */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <p className="text-sm font-semibold text-amber-900 mb-2">💡 Scoring Guide:</p>
          <ul className="text-xs text-amber-800 space-y-1 list-disc list-inside">
            <li>1-3: Poor (barely works, hard to understand)</li>
            <li>4-6: Average (acceptable but could be better)</li>
            <li>7-8: Good (solid solution with few issues)</li>
            <li>9-10: Excellent (production-ready quality)</li>
          </ul>
        </div>

        {/* Submit Button */}
        <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
          <button
            type="submit"
            disabled={submitting}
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
                Submit Rating
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
