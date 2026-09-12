import React, { useState } from 'react';
import { Trophy, Merge, Send, Loader } from 'lucide-react';
import { toast } from 'sonner';

interface DecisionFormProps {
  collaborationId: string;
  user1Name: string;
  user1Id: string;
  user2Name: string;
  user2Id: string;
  onDecisionMade?: () => void;
}

type Winner = 'user1' | 'user2' | null;

export default function DecisionForm({
  collaborationId,
  user1Name,
  user1Id,
  user2Name,
  user2Id,
  onDecisionMade,
}: DecisionFormProps) {
  const [winner, setWinner] = useState<Winner>(null);
  const [hybrid, setHybrid] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!winner) {
      toast.error('Please select a winner');
      return;
    }

    setSubmitting(true);
    try {
      const winnerId = winner === 'user1' ? user1Id : user2Id;
      const response = await fetch(`/api/collaborations/${collaborationId}/decide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          winnerId,
          hybridFlag: hybrid,
          notes: notes.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to record decision');
      }

      toast.success('Winner recorded. Collaboration completed');
      onDecisionMade?.();
    } catch (error) {
      toast.error('Failed to record decision');
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <h3 className="text-lg font-bold text-foreground mb-2">Choose the Winner</h3>
      <p className="text-sm text-muted-foreground mb-6">
        Based on readability, robustness, and simplicity, select the best implementation
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Winner Selection */}
        <div className="space-y-4">
          <p className="text-sm font-medium text-foreground">Who had the better solution?</p>

          {/* User 1 Option */}
          <label
            className={`flex items-start gap-4 p-4 rounded-lg border-2 cursor-pointer transition-colors ${
              winner === 'user1'
                ? 'border-primary bg-primary/10'
                : 'border-border hover:border-border/60'
            } ${submitting ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <input
              type="radio"
              name="winner"
              value="user1"
              checked={winner === 'user1'}
              onChange={() => setWinner('user1')}
              disabled={submitting}
              className="w-5 h-5 mt-1 cursor-pointer"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Trophy className={`w-5 h-5 ${winner === 'user1' ? 'text-primary' : 'text-muted-foreground'}`} />
                <h4 className="font-semibold text-foreground">{user1Name}</h4>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                This solution was more readable, robust, and simple
              </p>
            </div>
          </label>

          {/* User 2 Option */}
          <label
            className={`flex items-start gap-4 p-4 rounded-lg border-2 cursor-pointer transition-colors ${
              winner === 'user2'
                ? 'border-primary bg-primary/10'
                : 'border-border hover:border-border/60'
            } ${submitting ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <input
              type="radio"
              name="winner"
              value="user2"
              checked={winner === 'user2'}
              onChange={() => setWinner('user2')}
              disabled={submitting}
              className="w-5 h-5 mt-1 cursor-pointer"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Trophy className={`w-5 h-5 ${winner === 'user2' ? 'text-primary' : 'text-muted-foreground'}`} />
                <h4 className="font-semibold text-foreground">{user2Name}</h4>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                This solution was more readable, robust, and simple
              </p>
            </div>
          </label>
        </div>

        {/* Hybrid Flag */}
        <div className="bg-ochre/10 border border-ochre/30 rounded-lg p-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={hybrid}
              onChange={(e) => setHybrid(e.target.checked)}
              disabled={submitting || !winner}
              className="w-5 h-5 mt-0.5 cursor-pointer"
            />
            <div>
              <h5 className="font-semibold text-ochre">Hybrid Solution</h5>
              <p className="text-sm text-ochre mt-1">
                Check this if you merged the best parts of both solutions into the final implementation
              </p>
            </div>
          </label>
        </div>

        {/* Decision Notes */}
        <div>
          <label htmlFor="notes" className="block text-sm font-medium text-foreground mb-2">
            Decision Notes (Optional)
          </label>
          <p className="text-xs text-muted-foreground mb-3">
            Explain your decision - what made the winner stand out?
          </p>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={submitting}
            placeholder="E.g., 'Better error handling and more concise code' or 'The hybrid approach combined readability from Solution 1 with robustness from Solution 2'"
            className="w-full h-32 px-4 py-3 border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent disabled:bg-muted disabled:text-muted-foreground resize-none"
          />
        </div>

        {/* Summary */}
        {winner && (
          <div className="bg-gradient-to-r from-verdigris/5 to-verdigris/10 border border-verdigris/20 rounded-lg p-4">
            <h5 className="font-semibold text-foreground mb-2">Decision Summary</h5>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>Winner: <span className="font-semibold">{winner === 'user1' ? user1Name : user2Name}</span></li>
              {hybrid && <li>Best parts of both solutions will be merged</li>}
              {notes && <li>Notes recorded for future reference</li>}
            </ul>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex gap-3 justify-end pt-4 border-t border-border">
          <button
            type="submit"
            disabled={submitting || !winner}
            className="flex items-center gap-2 px-6 py-3 bg-verdigris hover:bg-verdigris/80 disabled:bg-muted text-verdigris-foreground rounded-lg font-semibold transition-colors"
          >
            {submitting ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                Recording...
              </>
            ) : (
              <>
                <Trophy className="w-5 h-5" />
                Confirm Winner
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
