import React, { useState, useCallback } from 'react';
import { ChevronDown, ChevronRight, Zap, CheckCircle, Clock } from 'lucide-react';
import PlanTaskCard from './PlanTaskCard';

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

interface PlanProject {
  id: string;
  title: string;
  description?: string;
  skillsLearned: string[];
  tasks: PlanTask[];
}

interface PlanWeek {
  weekNumber: number;
  title?: string;
  description?: string;
  projects: PlanProject[];
}

interface ExternalPlanBrowserProps {
  planId: string;
  weeks: PlanWeek[];
  onTaskConverted?: (taskId: string) => void;
  isLoading?: boolean;
}

const PlanBrowser: React.FC<ExternalPlanBrowserProps> = ({
  planId,
  weeks,
  onTaskConverted,
  isLoading = false,
}) => {
  const [expandedWeeks, setExpandedWeeks] = useState<Set<number>>(new Set([1]));
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());

  const toggleWeek = useCallback((weekNum: number) => {
    setExpandedWeeks((prev) => {
      const next = new Set(prev);
      if (next.has(weekNum)) {
        next.delete(weekNum);
      } else {
        next.add(weekNum);
      }
      return next;
    });
  }, []);

  const toggleProject = useCallback((projectId: string) => {
    setExpandedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-4 p-6">
        <div className="h-8 bg-muted rounded animate-pulse" />
        <div className="h-6 bg-muted rounded animate-pulse" />
        <div className="h-6 bg-muted rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-4 bg-card rounded-lg shadow border border-border">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary/20 to-primary/10 border-b border-border text-foreground p-6 rounded-t-lg">
        <h2 className="text-2xl font-bold mb-2">8-Week Master Blueprint</h2>
        <p className="text-muted-foreground text-sm">
          {weeks.length} weeks • {weeks.reduce((acc, w) => acc + w.projects.length, 0)} projects •{' '}
          {weeks.reduce((acc, w) => acc + w.projects.reduce((p_acc, p) => p_acc + p.tasks.length, 0), 0)} tasks
        </p>
      </div>

      {/* Weeks */}
      <div className="p-6 space-y-4">
        {weeks.map((week) => (
          <div key={week.weekNumber} className="border border-border rounded-lg">
            {/* Week Header */}
            <button
              onClick={() => toggleWeek(week.weekNumber)}
              className="w-full flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors"
            >
              {expandedWeeks.has(week.weekNumber) ? (
                <ChevronDown className="w-5 h-5 text-primary" />
              ) : (
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              )}
              <div className="flex-1 text-left">
                <h3 className="font-semibold text-foreground">
                  Week {week.weekNumber}: {week.title}
                </h3>
                {week.description && (
                  <p className="text-sm text-muted-foreground mt-1">{week.description}</p>
                )}
              </div>
              <span className="bg-primary/10 text-primary border border-primary/30 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap flex-shrink-0">
                {week.projects.length} projects
              </span>
            </button>

            {/* Projects (expanded) */}
            {expandedWeeks.has(week.weekNumber) && (
              <div className="border-t border-border space-y-0">
                {week.projects.map((project) => (
                  <div key={project.id} className="border-t border-border">
                    {/* Project Header */}
                    <button
                      onClick={() => toggleProject(project.id)}
                      className="relative w-full flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors pl-12"
                    >
                      {expandedProjects.has(project.id) ? (
                        <ChevronDown className="w-4 h-4 text-primary flex-shrink-0 absolute left-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0 absolute left-4" />
                      )}
                      <div className="flex-1 text-left min-w-0">
                        <h4 className="font-medium text-foreground truncate">{project.title}</h4>
                        {project.description && (
                          <p className="text-xs text-muted-foreground mt-1 truncate">{project.description}</p>
                        )}
                        {project.skillsLearned.length > 0 && (
                          <div className="flex gap-1 mt-2 flex-wrap">
                            {project.skillsLearned.slice(0, 2).map((skill) => (
                              <span key={skill} className="bg-secondary/50 text-foreground text-xs px-2 py-0.5 rounded border border-border flex-shrink-0">
                                {skill}
                              </span>
                            ))}
                            {project.skillsLearned.length > 2 && (
                              <span className="text-xs text-muted-foreground flex-shrink-0">
                                +{project.skillsLearned.length - 2} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <span className="bg-secondary/50 text-foreground border border-border px-3 py-1 rounded text-xs font-semibold whitespace-nowrap flex-shrink-0">
                        {project.tasks.length} tasks
                      </span>
                    </button>

                    {/* Tasks (expanded) */}
                    {expandedProjects.has(project.id) && (
                      <div className="bg-muted/30 space-y-3 p-4 ml-6">
                        {project.tasks.map((task) => (
                          <PlanTaskCard
                            key={task.id}
                            task={task}
                            planId={planId}
                            onConverted={onTaskConverted}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default PlanBrowser;
