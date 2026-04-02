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
        <div className="h-8 bg-gray-200 rounded animate-pulse" />
        <div className="h-6 bg-gray-200 rounded animate-pulse" />
        <div className="h-6 bg-gray-200 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-4 bg-white rounded-lg shadow">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-t-lg">
        <h2 className="text-2xl font-bold mb-2">8-Week Master Blueprint</h2>
        <p className="text-blue-100 text-sm">
          {weeks.length} weeks • {weeks.reduce((acc, w) => acc + w.projects.length, 0)} projects •{' '}
          {weeks.reduce((acc, w) => acc + w.projects.reduce((p_acc, p) => p_acc + p.tasks.length, 0), 0)} tasks
        </p>
      </div>

      {/* Weeks */}
      <div className="p-6 space-y-4">
        {weeks.map((week) => (
          <div key={week.weekNumber} className="border rounded-lg">
            {/* Week Header */}
            <button
              onClick={() => toggleWeek(week.weekNumber)}
              className="w-full flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors"
            >
              {expandedWeeks.has(week.weekNumber) ? (
                <ChevronDown className="w-5 h-5 text-blue-600" />
              ) : (
                <ChevronRight className="w-5 h-5 text-gray-400" />
              )}
              <div className="flex-1 text-left">
                <h3 className="font-semibold text-gray-900">
                  Week {week.weekNumber}: {week.title}
                </h3>
                {week.description && (
                  <p className="text-sm text-gray-600 mt-1">{week.description}</p>
                )}
              </div>
              <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold">
                {week.projects.length} projects
              </span>
            </button>

            {/* Projects (expanded) */}
            {expandedWeeks.has(week.weekNumber) && (
              <div className="border-t space-y-0">
                {week.projects.map((project) => (
                  <div key={project.id} className="border-t">
                    {/* Project Header */}
                    <button
                      onClick={() => toggleProject(project.id)}
                      className="w-full flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors ml-6"
                    >
                      {expandedProjects.has(project.id) ? (
                        <ChevronDown className="w-4 h-4 text-green-600" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      )}
                      <div className="flex-1 text-left">
                        <h4 className="font-medium text-gray-900">{project.title}</h4>
                        {project.description && (
                          <p className="text-xs text-gray-600 mt-1">{project.description}</p>
                        )}
                        {project.skillsLearned.length > 0 && (
                          <div className="flex gap-1 mt-2 flex-wrap">
                            {project.skillsLearned.slice(0, 2).map((skill) => (
                              <span key={skill} className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded">
                                {skill}
                              </span>
                            ))}
                            {project.skillsLearned.length > 2 && (
                              <span className="text-xs text-gray-600">
                                +{project.skillsLearned.length - 2} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-semibold">
                        {project.tasks.length} tasks
                      </span>
                    </button>

                    {/* Tasks (expanded) */}
                    {expandedProjects.has(project.id) && (
                      <div className="bg-gray-50 space-y-3 p-4 ml-6">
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
