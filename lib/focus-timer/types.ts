export interface ActiveFocusSession {
  v: number
  status: 'running' | 'paused'
  clientId: string
  deviceId: string
  goalId: string | null
  goalName: string | null
  blockId: string | null
  todoId?: string | null
  todoTitle?: string | null
  isBreak: boolean
  originalTargetMs: number
  startedAt: number
  accumulatedPausedMs: number
  currentRunStartedAt: number | null
  pausedAt: number | null
  syncStatus: 'pending' | 'synced' | 'failed'
}

export interface CompletedSessionSummary {
  clientId: string
  durationMs: number
  goalId: string | null
  goalName: string | null
  todoId: string | null
  todoTitle: string | null
}

export interface SyncQueueEntry {
  clientId: string
  payload: Record<string, unknown>
  attempts: number
  nextRetryAt: number
}

export interface FocusTimerOptions {
  onTick?: (remainingMs: number) => void
  onComplete?: () => void
  onStateChange?: (session: ActiveFocusSession | null) => void
}

export interface FocusTimerReturn {
  isActive: boolean
  isPaused: boolean
  isBreak: boolean
  remainingMs: number
  remainingDisplay: string
  progress: number
  session: ActiveFocusSession | null
  start: (
    targetMinutes: number,
    goalId?: string | null,
    goalName?: string | null,
    blockId?: string | null,
    isBreak?: boolean,
    todoId?: string | null,
    todoTitle?: string | null,
  ) => void
  pause: () => void
  resume: () => void
  complete: () => void
  abandon: () => void
  reset: () => void
  syncStatus: 'idle' | 'syncing' | 'synced' | 'failed'
  lastCompletedSession: CompletedSessionSummary | null
  clearLastCompleted: () => void
}

export interface FocusTimerPageProps {
  initialGoalId?: string | null
  initialBlockId?: string | null
  initialTodoId?: string | null
}
