import React, { useState } from 'react';
import { Send, Loader, Lightbulb } from 'lucide-react';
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
    <div className="bg-card border border-border rounded-lg p-6">
      <h3 className="text-lg font-bold text-foreground mb-2">Rate {authorName}&apos;s Solution</h3>
      <p className="text-sm text-muted-foreground mb-6">
        Score their implementation on these three criteria
      </p>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Scoring Sliders */}
        <div className="space-y-6">
          {/* Readability */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-sm font-semibold text-foreground">Readability</label>
              <span className="text-2xl font-bold text-primary">{scores.readability}</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={scores.readability}
              onChange={(e) => handleScoreChange('readability', parseInt(e.target.value))}
              disabled={submitting}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary disabled:opacity-50"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Can you understand the code in 30 seconds?
            </p>
          </div>

          {/* Robustness */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-sm font-semibold text-foreground">Robustness</label>
              <span className="text-2xl font-bold text-green-600">{scores.robustness}</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={scores.robustness}
              onChange={(e) => handleScoreChange('robustness', parseInt(e.target.value))}
              disabled={submitting}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-verdigris disabled:opacity-50"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Does it handle edge cases? Will it break with bad input?
            </p>
          </div>

          {/* Simplicity */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-sm font-semibold text-foreground">Simplicity</label>
              <span className="text-2xl font-bold text-primary">{scores.simplicity}</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={scores.simplicity}
              onChange={(e) => handleScoreChange('simplicity', parseInt(e.target.value))}
              disabled={submitting}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary disabled:opacity-50"
            />
            <p className="text-xs text-muted-foreground mt-2">
              How much complex code was used to solve the problem?
            </p>
          </div>
        </div>

        {/* Average Score Display */}
        <div className="bg-gradient-to-r from-primary/5 to-primary/10 border border-border rounded-lg p-4">
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-1">Average Score</p>
            <div className="text-4xl font-bold">
              <span className="bg-gradient-to-r from-primary to-ochre bg-clip-text text-transparent">
                {avgScore}/10
              </span>
            </div>
          </div>
        </div>

        {/* Feedback */}
        <div>
          <label htmlFor="feedback" className="block text-sm font-medium text-foreground mb-2">
            Detailed Feedback (Optional)
          </label>
          <textarea
            id="feedback"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            disabled={submitting}
            placeholder="Share specific feedback: what was done well, what could be improved, any suggestions..."
            className="w-full h-32 px-4 py-3 border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent disabled:bg-muted disabled:text-muted-foreground resize-none"
          />
        </div>

        {/* Criteria Help */}
        <div className="bg-ochre/10 border border-ochre/30 rounded-lg p-4">
          <p className="text-sm font-semibold text-ochre mb-2 flex items-center gap-2"><Lightbulb size={16} /> Scoring Guide:</p>
          <ul className="text-xs text-ochre space-y-1 list-disc list-inside">
            <li>1-3: Poor (barely works, hard to understand)</li>
            <li>4-6: Average (acceptable but could be better)</li>
            <li>7-8: Good (solid solution with few issues)</li>
            <li>9-10: Excellent (production-ready quality)</li>
          </ul>
        </div>

        {/* Submit Button */}
        <div className="flex gap-3 justify-end pt-4 border-t border-border">
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary/80 disabled:bg-muted text-primary-foreground rounded-lg font-semibold transition-colors"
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
