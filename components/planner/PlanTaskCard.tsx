import React, { useState } from 'react';
import { CheckCircle, Zap, Clock, AlertCircle, Loader } from 'lucide-react';
import { toast } from 'sonner';

interface PlanTask {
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
}

interface PlanTaskCardProps {
  task: PlanTask;
  planId: string;
  onConverted?: (taskId: string) => void;
}

type ConversionType = 'goal' | 'todo' | null;

const PlanTaskCard: React.FC<PlanTaskCardProps> = ({ task, planId, onConverted }) => {
  const [converting, setConverting] = useState(false);
  const [showConversionModal, setShowConversionModal] = useState(false);

  // Check if already tracked
  const tracking = task.trackings?.[0];
  const isLinked = tracking?.linkedGoalId || tracking?.linkedTodoId;

  const handleConvert = async (type: ConversionType) => {
    if (!type) return;

    setConverting(true);
    try {
      const response = await fetch(`/api/plan-tasks/${task.id}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversionType: type,
          taskData: {
            title: task.title,
            description: task.description,
            skillsLearned: task.skillsLearned,
            estimatedMinutes: task.estimatedMinutes,
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to convert task');
      }

      const result = await response.json();
      toast.success(`Task converted to ${type === 'goal' ? 'Goal' : 'Todo'}!`);
      setShowConversionModal(false);
      onConverted?.(task.id);
    } catch (error) {
      toast.error('Failed to convert task');
      console.error(error);
    } finally {
      setConverting(false);
    }
  };

  return (
    <>
      <div className="bg-card p-4 rounded-lg border border-border hover:border-primary/30 transition-colors">
        <div className="flex items-start justify-between gap-3">
          {/* Task Content */}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h5 className="font-medium text-foreground">{task.title}</h5>
              {isLinked && (
                <span className="inline-flex items-center gap-1 bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded text-xs font-semibold">
                  <CheckCircle className="w-3 h-3" />
                  Linked
                </span>
              )}
            </div>

            {task.description && (
              <p className="text-sm text-muted-foreground mb-3">{task.description}</p>
            )}

            {/* Time Estimate - Prominent Display */}
            {task.estimatedMinutes && (
              <div className="mb-3 flex items-center gap-2">
                <div className="inline-flex items-center gap-2 bg-ochre/20 text-ochre px-3 py-1.5 rounded-lg border border-ochre/40 font-semibold text-sm">
                  <Clock className="w-4 h-4" />
                  <span>{task.estimatedMinutes} min</span>
                </div>
              </div>
            )}

            {/* Skills */}
            <div className="flex flex-wrap gap-2 mb-3">
              {task.skillsLearned.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 bg-secondary/50 text-foreground text-xs px-2.5 py-1 rounded border border-border"
                >
                  <Zap className="w-3 h-3" />
                  {skill}
                </span>
              ))}
            </div>

            {/* Status Message */}
            {tracking?.status === 'completed' && (
              <div className="flex items-center gap-2 text-sm text-primary bg-primary/10 border border-primary/30 p-2 rounded">
                <CheckCircle className="w-4 h-4" />
                <span>Completed on {new Date().toLocaleDateString()}</span>
              </div>
            )}
            {tracking?.status === 'in_progress' && (
              <div className="flex items-center gap-2 text-sm text-foreground bg-muted/50 border border-border p-2 rounded">
                <Loader className="w-4 h-4 animate-spin" />
                <span>In Progress</span>
              </div>
            )}
          </div>

          {/* Convert Button */}
          {!isLinked && !converting && (
            <button
              onClick={() => setShowConversionModal(true)}
              className="flex-shrink-0 px-3 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
            >
              Convert
            </button>
          )}

          {converting && (
            <button disabled className="flex-shrink-0 px-3 py-2 bg-muted text-muted-foreground rounded-lg text-sm font-medium cursor-not-allowed" aria-label="Converting task">
              <Loader className="w-4 h-4 animate-spin inline" />
            </button>
          )}
        </div>
      </div>

      {/* Conversion Modal */}
      {showConversionModal && (
        <div className="fixed inset-0 bg-scrim/50 flex items-center justify-center z-50 animate-fade-in" role="dialog" aria-modal="true" aria-label="Convert task">
          <div className="bg-card rounded-lg shadow-modal max-w-md w-full mx-4 p-6 border border-border animate-scale-in">
            <h3 className="text-lg font-bold mb-4 text-foreground">Convert Task</h3>

            <div className="mb-6 p-3 bg-primary/10 rounded-lg border border-primary/30">
              <p className="text-sm text-foreground">
                <strong>Task:</strong> {task.title}
              </p>
              {task.description && (
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{task.description}</p>
              )}
            </div>

            <div className="text-sm text-muted-foreground mb-6">
              <p className="mb-3 font-medium text-foreground">Convert this task to:</p>

              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 border border-border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                  <input type="radio" name="type" value="goal" className="w-4 h-4" aria-label="Goal type" />
                  <div>
                    <p className="font-medium text-foreground">Goal</p>
                    <p className="text-xs text-muted-foreground">Tracked with cognitive load, streaks, and weekly planning</p>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 border border-border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
                  <input type="radio" name="type" value="todo" className="w-4 h-4" aria-label="Todo type" />
                  <div>
                    <p className="font-medium text-foreground">Todo</p>
                    <p className="text-xs text-muted-foreground">Simple checklist item with optional due date</p>
                  </div>
                </label>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowConversionModal(false)}
                className="btn btn-ghost btn-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const radioElement = document.querySelector(
                    'input[name="type"]:checked'
                  ) as HTMLInputElement;
                  handleConvert((radioElement?.value as ConversionType) || null);
                }}
                disabled={converting}
                className="px-4 py-2 bg-primary hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground text-primary-foreground rounded-lg font-medium transition-colors"
              >
                {converting ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin inline mr-2" />
                    Converting...
                  </>
                ) : (
                  'Convert'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PlanTaskCard;
