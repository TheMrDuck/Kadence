'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Settings, Clock, VolumeX, CloudRain, Music, Leaf, Coffee, Footprints, Droplets, PersonStanding, Eye, Wind, Target, Square } from 'lucide-react'
import { toast } from 'sonner'
import { DrawablyButton } from 'drawably/react'
import EmptyState from './EmptyState'
import { useFocusTimer } from '@/hooks/useFocusTimer'
import { fetchGoals, fetchSettings, fetchRecentSessions, fetchTodos } from '@/lib/focus-timer/api'

interface Goal {
  id: string
  name: string
  type: string
  status: string
  estimatedMinutes: number
}

interface FocusTodo {
  id: string
  title: string
  goalId: string | null
  isCompleted: boolean
}

interface SessionHistory {
  id: string
  goalId: string | null
  goalName: string | null
  todoId: string | null
  todoTitle: string | null
  duration: number
  completedAt: string
}

const AMBIENT_SOUNDS = [
  { id: 'none', name: 'None', icon: <VolumeX size={16} /> },
  { id: 'rain', name: 'Rain', icon: <CloudRain size={16} /> },
  { id: 'lofi', name: 'Lo-Fi', icon: <Music size={16} /> },
  { id: 'nature', name: 'Nature', icon: <Leaf size={16} /> },
  { id: 'cafe', name: 'Café', icon: <Coffee size={16} /> },
]

const BREAK_ACTIVITIES = [
  { icon: <Footprints size={16} />, activity: 'Take a short walk' },
  { icon: <Droplets size={16} />, activity: 'Drink some water' },
  { icon: <PersonStanding size={16} />, activity: 'Do some stretches' },
  { icon: <Eye size={16} />, activity: 'Rest your eyes (20-20-20 rule)' },
  { icon: <Wind size={16} />, activity: 'Deep breathing exercises' },
]

interface FocusTimerProps {
  initialGoalId?: string | null
  initialBlockId?: string | null
  initialTodoId?: string | null
}

export default function FocusTimer({ initialGoalId, initialBlockId, initialTodoId }: FocusTimerProps = {}) {
  const timer = useFocusTimer()
  const [workDuration, setWorkDuration] = useState(25)
  const [breakDuration, setBreakDuration] = useState(5)
  const [goals, setGoals] = useState<Goal[]>([])
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null)
  const [todos, setTodos] = useState<FocusTodo[]>([])
  const [selectedTodoId, setSelectedTodoId] = useState<string | null>(initialTodoId || null)
  const [selectedTodoTitle, setSelectedTodoTitle] = useState<string | null>(null)
  const [goalLocked, setGoalLocked] = useState(false)
  const [loadingGoals, setLoadingGoals] = useState(true)
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(initialBlockId || null)
  const [sessions, setSessions] = useState<SessionHistory[]>([])
  const [ambientSound, setAmbientSound] = useState('none')
  const [showSettings, setShowSettings] = useState(false)
  const [reflectionNote, setReflectionNote] = useState('')
  const [reflectionCompleteTask, setReflectionCompleteTask] = useState(false)
  const [reflectedFor, setReflectedFor] = useState<string | null>(null)
  const [reflectionSaving, setReflectionSaving] = useState(false)
  const audioContextRef = useRef<AudioContext | null>(null)
  const audioSourcesRef = useRef<AudioScheduledSourceNode[]>([])

  // Sync selectedGoalId from active session on mount/restore
  useEffect(() => {
    if (timer.session?.goalId) {
      setSelectedGoalId(timer.session.goalId)
    } else if (initialGoalId) {
      setSelectedGoalId(initialGoalId)
    }
  }, [timer, timer.session?.goalId, initialGoalId])

  // Sync selectedTodoId from active session on mount/restore, else from URL param
  useEffect(() => {
    if (timer.session?.todoId) {
      setSelectedTodoId(timer.session.todoId)
      setSelectedTodoTitle(timer.session.todoTitle ?? null)
    } else if (initialTodoId && !timer.session) {
      setSelectedTodoId(initialTodoId)
    }
  }, [timer, timer.session?.todoId, timer.session?.todoTitle, initialTodoId])

  // Auto-bind the linked goal once todos are known (relational invariant §2A)
  useEffect(() => {
    if (!selectedTodoId || todos.length === 0) return
    const todo = todos.find((t) => t.id === selectedTodoId)
    if (!todo) return
    setSelectedTodoTitle(todo.title)
    if (todo.goalId) {
      setGoalLocked(true)
      setSelectedGoalId(todo.goalId)
    } else {
      setGoalLocked(false)
    }
  }, [todos, selectedTodoId])

  const handleTodoChange = (value: string) => {
    if (!value) {
      setSelectedTodoId(null)
      setSelectedTodoTitle(null)
      setGoalLocked(false)
      return
    }
    const todo = todos.find((t) => t.id === value)
    setSelectedTodoId(value)
    setSelectedTodoTitle(todo?.title || null)
    if (todo?.goalId) {
      setGoalLocked(true)
      setSelectedGoalId(todo.goalId)
    } else {
      setGoalLocked(false)
      setSelectedGoalId(null)
    }
  }

  // Load goals, settings, todos, and sessions on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [goalsData, settingsData, sessionsData, todosData] = await Promise.all([
          fetchGoals(),
          fetchSettings(),
          fetchRecentSessions(10),
          fetchTodos(),
        ])

        const activeGoals = (goalsData as Goal[]).filter(
          (g) => g.status !== 'COMPLETED' && g.status !== 'ARCHIVED'
        )
        setGoals(activeGoals)
        setTodos((todosData as FocusTodo[]).map((t) => ({
          id: t.id,
          title: t.title,
          goalId: t.goalId ?? null,
          isCompleted: !!t.isCompleted,
        })))

        if (settingsData) {
          if (settingsData.pomodoroWork) {
            setWorkDuration(settingsData.pomodoroWork as number)
            if (!timer.isActive && !timer.isBreak) {
              // Only set default duration if no active session
            }
          }
          if (settingsData.pomodoroBreak) {
            setBreakDuration(settingsData.pomodoroBreak as number)
          }
        }

        const goalsMap = new Map(activeGoals.map((g) => [g.id, g.name]))
        const todosMap = new Map((todosData as FocusTodo[]).map((t) => [t.id, t.title]))
        const mapped = (sessionsData as { id: string; goalId: string | null; tag: string | null; todoId: string | null; durationMinutes: number; createdAt: string }[]).map((s) => {
          const resolvedGoalId = s.goalId || s.tag || null
          return {
            id: s.id,
            goalId: resolvedGoalId,
            goalName: resolvedGoalId && goalsMap.get(resolvedGoalId) ? goalsMap.get(resolvedGoalId)! : null,
            todoId: s.todoId || null,
            todoTitle: s.todoId ? (todosMap.get(s.todoId) || null) : null,
            duration: s.durationMinutes,
            completedAt: s.createdAt,
          }
        })
        setSessions(mapped)
      } catch {
        // Data not available
      } finally {
        setLoadingGoals(false)
      }
    }
    loadData()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const refreshSessions = useCallback(async () => {
    try {
      const [sessionsData, todosData] = await Promise.all([fetchRecentSessions(10), fetchTodos()])
      const goalsMap = new Map(goals.map((g) => [g.id, g.name]))
      const todosMap = new Map((todosData as FocusTodo[]).map((t) => [t.id, t.title]))
      setSessions(
        (sessionsData as { id: string; goalId: string | null; tag: string | null; todoId: string | null; durationMinutes: number; createdAt: string }[]).map((s) => {
          const resolvedGoalId = s.goalId || s.tag || null
          return {
            id: s.id,
            goalId: resolvedGoalId,
            goalName: resolvedGoalId && goalsMap.get(resolvedGoalId) ? goalsMap.get(resolvedGoalId)! : null,
            todoId: s.todoId || null,
            todoTitle: s.todoId ? (todosMap.get(s.todoId) || null) : null,
            duration: s.durationMinutes,
            completedAt: s.createdAt,
          }
        })
      )
      if (todosData) {
        setTodos((todosData as FocusTodo[]).map((t) => ({
          id: t.id,
          title: t.title,
          goalId: t.goalId ?? null,
          isCompleted: !!t.isCompleted,
        })))
      }
    } catch {
      // Refresh best-effort
    }
  }, [goals])

  // Set initial duration from settings when no active session
  useEffect(() => {
    if (!timer.isActive && !timer.isBreak && !timer.session) {
      setWorkDuration((prev) => prev)
    }
  }, [timer.isActive, timer.isBreak, timer.session])

  // Ambient sound management
  const stopAmbientSounds = useCallback(() => {
    audioSourcesRef.current.forEach((source) => {
      try { source.stop() } catch {}
    })
    audioSourcesRef.current = []
  }, [])

  const createAmbientSound = useCallback((soundType: string) => {
    if (soundType === 'none') return
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    }
    const ctx = audioContextRef.current
    if (ctx.state === 'suspended') ctx.resume()

    const sources: AudioScheduledSourceNode[] = []
    try {
      if (soundType === 'rain') {
        const bufferSize = 2 * ctx.sampleRate
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
        const output = noiseBuffer.getChannelData(0)
        let lastOut = 0
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1
          output[i] = (lastOut + 0.02 * white) / 1.02
          lastOut = output[i]
          output[i] *= 3.5
        }
        const noiseSource = ctx.createBufferSource()
        noiseSource.buffer = noiseBuffer
        noiseSource.loop = true
        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = 400
        const gainNode = ctx.createGain()
        gainNode.gain.value = 0.3
        noiseSource.connect(filter)
        filter.connect(gainNode)
        gainNode.connect(ctx.destination)
        noiseSource.start()
        sources.push(noiseSource)
      } else if (soundType === 'lofi') {
        ;[196, 246.94, 293.66].forEach((freq) => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.type = 'sine'
          osc.frequency.value = freq
          gain.gain.value = 0.08
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.start()
          sources.push(osc)
        })
      } else if (soundType === 'nature') {
        const bufferSize = 2 * ctx.sampleRate
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
        const output = noiseBuffer.getChannelData(0)
        for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1
        const noiseSource = ctx.createBufferSource()
        noiseSource.buffer = noiseBuffer
        noiseSource.loop = true
        const filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.value = 800
        filter.Q.value = 0.5
        const gainNode = ctx.createGain()
        gainNode.gain.value = 0.15
        noiseSource.connect(filter)
        filter.connect(gainNode)
        gainNode.connect(ctx.destination)
        noiseSource.start()
        sources.push(noiseSource)
      } else if (soundType === 'cafe') {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sawtooth'
        osc.frequency.value = 60
        gain.gain.value = 0.05
        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = 200
        osc.connect(filter)
        filter.connect(gain)
        gain.connect(ctx.destination)
        osc.start()
        sources.push(osc)
      }
      audioSourcesRef.current = sources
    } catch {}
  }, [])

  const handleAmbientSoundChange = useCallback((newSound: string) => {
    stopAmbientSounds()
    setAmbientSound(newSound)
    if (newSound !== 'none') createAmbientSound(newSound)
  }, [stopAmbientSounds, createAmbientSound])

  useEffect(() => {
    if (!timer.isActive && ambientSound !== 'none') stopAmbientSounds()
    if (timer.isActive && ambientSound !== 'none' && audioSourcesRef.current.length === 0) {
      createAmbientSound(ambientSound)
    }
  }, [timer.isActive, ambientSound, stopAmbientSounds, createAmbientSound])

  useEffect(() => () => stopAmbientSounds(), [stopAmbientSounds])

  // Notification sound
  const playNotificationSound = () => {
    try {
      const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = 800
      osc.type = 'sine'
      gain.gain.value = 0.3
      osc.start()
      setTimeout(() => osc.stop(), 200)
      setTimeout(() => {
        const osc2 = ctx.createOscillator()
        osc2.connect(gain)
        osc2.frequency.value = 1000
        osc2.type = 'sine'
        osc2.start()
        setTimeout(() => osc2.stop(), 200)
      }, 300)
    } catch {}
  }

  // Handle timer completion
  useEffect(() => {
    if (timer.syncStatus === 'synced') {
      toast.success('Focus session complete')
      playNotificationSound()
      // Refresh sessions
      refreshSessions()
    }
  }, [timer.syncStatus, refreshSessions])

  // Handle break completion
  useEffect(() => {
    if (timer.isBreak && timer.remainingMs <= 0 && !timer.isActive) {
      toast.info('Break over! Ready for another focus session?')
    }
  }, [timer.isBreak, timer.remainingMs, timer.isActive])

  // Start/Pause toggle
  const handleToggle = () => {
    if (timer.isBreak) {
      if (timer.isPaused) {
        timer.resume()
      } else if (timer.session) {
        timer.pause()
      } else {
        timer.start(breakDuration, null, null, null, true)
      }
      return
    }
    if (!timer.isActive) {
      // Use session's goalId if resuming a session, otherwise use dropdown selection
      const goalId = selectedGoalId
      const selectedGoal = goals.find((g) => g.id === goalId)
      const todoTitle = todos.find((t) => t.id === selectedTodoId)?.title || selectedTodoTitle || null
      timer.start(workDuration, goalId, selectedGoal?.name || null, selectedBlockId, false, selectedTodoId, todoTitle)
    } else if (timer.isPaused) {
      timer.resume()
    } else {
      timer.pause()
    }
  }

  // Stop and save
  const handleStopAndSave = () => {
    if (!timer.isActive) return
    const elapsedSec = ((timer.session?.originalTargetMs ?? 0) - timer.remainingMs) / 1000
    if (elapsedSec < 60) {
      toast.info('Focus session too short (less than 1 minute). Not saved.')
      timer.reset()
      return
    }
    timer.complete()
  }

  // Reset
  const handleReset = () => {
    timer.reset()
    setWorkDuration((prev) => prev)
  }

  // ── Reflection checkpoint (Phase 3) ─────────────────────────────────────
  // Breaks never auto-start: the checkpoint offers an explicit [Start Break]
  // choice, so the previous "complete work → start break" effect is removed.
  const reflection = timer.lastCompletedSession && !timer.isActive && !timer.isBreak
    ? timer.lastCompletedSession
    : null
  const reflectionPhase: 'form' | 'choices' =
    reflection && reflectedFor === reflection.clientId ? 'choices' : 'form'

  useEffect(() => {
    setReflectionNote('')
    setReflectionCompleteTask(false)
  }, [reflection?.clientId])

  const handleSubmitReflection = async () => {
    const s = timer.lastCompletedSession
    if (!s) return
    setReflectionSaving(true)
    try {
      const res = await fetch('/api/focus-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reflect',
          clientId: s.clientId,
          note: reflectionNote,
          completeTodo: reflectionCompleteTask && !!s.todoId,
        }),
      })
      const json = await res.json().catch(() => ({ success: false }))
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to save reflection')
      }
      setReflectedFor(s.clientId)
      toast.success('Reflection saved')
      refreshSessions()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save reflection')
    } finally {
      setReflectionSaving(false)
    }
  }

  const handleSkipReflection = () => {
    if (timer.lastCompletedSession) setReflectedFor(timer.lastCompletedSession.clientId)
  }

  const dismissReflection = () => {
    timer.clearLastCompleted()
    setReflectedFor(null)
    setReflectionNote('')
    setReflectionCompleteTask(false)
  }

  const handleCheckpointStartBreak = () => {
    dismissReflection()
    timer.start(breakDuration, null, null, null, true)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const displaySeconds = Math.ceil(timer.remainingMs / 1000)
  const progress = timer.progress
  const [breakActivity, setBreakActivity] = useState<{ icon: React.ReactNode; activity: string } | null>(null)

  // Pick a random break activity once when break starts
  useEffect(() => {
    if (timer.isBreak && !breakActivity) {
      setBreakActivity(BREAK_ACTIVITIES[Math.floor(Math.random() * BREAK_ACTIVITIES.length)])
    } else if (!timer.isBreak && breakActivity) {
      setBreakActivity(null)
    }
  }, [timer.isBreak, breakActivity])

  // Sync status indicator
  const syncIndicator = timer.syncStatus === 'syncing'
    ? '↻ Syncing...'
    : timer.syncStatus === 'synced'
    ? '✓ Saved'
    : timer.syncStatus === 'failed'
    ? '⚠ Will sync when online'
    : ''

  return (
    <div className="w-full">
      {/* Reflection Checkpoint — post-session handoff */}
      {reflection && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Session Reflection"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/50 backdrop-blur-xs animate-fade-in"
        >
          <div className="bg-card text-card-foreground border border-border rounded-2xl shadow-modal p-5 w-full max-w-md space-y-4">
            <div>
              <h3 className="font-display font-semibold text-base">Session Reflection</h3>
              <p className="text-xs text-muted-foreground mt-1">
                {Math.max(1, Math.round(reflection.durationMs / 60000))} min ·{' '}
                {reflection.todoTitle || 'General focus'}
                {reflection.goalName ? ` · ${reflection.goalName}` : ''}
              </p>
            </div>

            {reflectionPhase === 'form' ? (
              <>
                <div>
                  <label htmlFor="reflection-note" className="block text-xs text-muted-foreground mb-1">
                    How did it go? (optional)
                  </label>
                  <textarea
                    id="reflection-note"
                    aria-label="Reflection note"
                    value={reflectionNote}
                    onChange={(e) => setReflectionNote(e.target.value)}
                    rows={3}
                    className="journal-input w-full resize-none"
                    placeholder="A note for future you…"
                  />
                </div>

                {reflection.todoId && (
                  <label className="flex items-start gap-2 text-sm text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reflectionCompleteTask}
                      onChange={(e) => setReflectionCompleteTask(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>Mark “{reflection.todoTitle}” as completed</span>
                  </label>
                )}

                <div className="flex gap-2 justify-end">
                  <DrawablyButton
                    variant="outline"
                    tone="neutral"
                    onClick={handleSkipReflection}
                    className="text-xs px-3 py-1 cursor-pointer"
                    disabled={reflectionSaving}
                  >
                    Skip
                  </DrawablyButton>
                  <DrawablyButton
                    variant="solid"
                    onClick={handleSubmitReflection}
                    className="text-xs px-3 py-1 cursor-pointer"
                    disabled={reflectionSaving}
                  >
                    {reflectionSaving ? 'Saving…' : 'Save Reflection'}
                  </DrawablyButton>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap gap-2 justify-end">
                <DrawablyButton
                  variant="outline"
                  tone="neutral"
                  onClick={handleCheckpointStartBreak}
                  className="text-xs px-3 py-1 cursor-pointer"
                >
                  Start Break
                </DrawablyButton>
                <DrawablyButton
                  variant="solid"
                  onClick={dismissReflection}
                  className="text-xs px-3 py-1 cursor-pointer"
                >
                  Done / Return to Desk
                </DrawablyButton>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Facing Two-Page Spread Layout */}
      <div className="notebook-two-page-grid pb-12">
        {/* ── LEFT PAGE (Verso): Header, Goal/Task Binding & Timer Controls ── */}
        <div className="notebook-page-verso space-y-6 flex flex-col items-center">
          <div className="w-full text-left">
            <p className="type-overline mb-1">Sanctuary</p>
            <h1 className="journal-page-date">Deep Focus Desk</h1>
            <p className="journal-page-entry-line">
              Eliminate distractions and immerse yourself in single-task work.
            </p>
          </div>

          {syncIndicator && (
            <div className="text-xs text-muted-foreground">{syncIndicator}</div>
          )}

          {/* Task Selector */}
          <div className="w-full max-w-sm">
            <label htmlFor="focus-task" className="block type-label text-muted-foreground mb-2">
              Task:
            </label>
            <select
              id="focus-task"
              value={selectedTodoId || ''}
              onChange={(e) => handleTodoChange(e.target.value)}
              disabled={timer.isActive}
              className="journal-input journal-select w-full bg-card text-foreground border border-border/60 rounded-lg px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Focus task"
            >
              <option value="">No task — general focus</option>
              {todos
                .filter((t) => !t.isCompleted)
                .map((todo) => (
                  <option key={todo.id} value={todo.id}>
                    {todo.title}
                  </option>
                ))}
            </select>
          </div>

          {/* Goal Selector */}
          <div className="w-full max-w-sm">
            <label className="block type-label text-muted-foreground mb-2">
              Focusing on:
            </label>
            <select
              value={selectedGoalId || ''}
              onChange={(e) => setSelectedGoalId(e.target.value || null)}
              disabled={timer.isActive || goalLocked}
              className="journal-input journal-select w-full bg-card text-foreground border border-border/60 rounded-lg px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Focus goal"
            >
              <option value="">General Focus</option>
              {goals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.name}
                </option>
              ))}
            </select>
            {goalLocked && (
              <p className="text-xs text-muted-foreground mt-1.5">
                Goal is bound to this task.
              </p>
            )}
          </div>

          {/* Timer Display */}
          <div className="relative w-64 h-64 flex items-center justify-center my-2">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="128"
                cy="128"
                r="120"
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                className="text-muted/20"
              />
              <circle
                cx="128"
                cy="128"
                r="120"
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                strokeDasharray={2 * Math.PI * 120}
                strokeDashoffset={2 * Math.PI * 120 * (1 - progress / 100)}
                strokeLinecap="round"
                className={`transition-colors duration-300 ${timer.isBreak ? 'text-verdigris' : 'text-primary'}`}
              />
            </svg>
            <div className="absolute text-center">
              <div className="type-display">
                {formatTime(displaySeconds)}
              </div>
              <div className="type-caption text-muted-foreground mt-1">
                {timer.isBreak ? <span className="flex items-center gap-1"><Coffee size={14} /> Break Time</span> : <span className="flex items-center gap-1"><Target size={14} /> Focus Mode</span>}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap gap-3 items-center justify-center">
            <DrawablyButton
              variant="solid"
              tone={(timer.isActive && !timer.isPaused) || (timer.isBreak && timer.session && !timer.isPaused) ? 'danger' : undefined}
              onClick={handleToggle}
              className="px-5 py-2.5 text-sm font-semibold cursor-pointer"
            >
              {timer.isBreak
                ? (timer.isPaused ? 'Resume Break' : timer.session ? 'Pause Break' : 'Start Break')
                : (timer.isActive && !timer.isPaused ? 'Pause' : timer.isPaused ? 'Resume' : 'Start Focus')
              }
            </DrawablyButton>
            {timer.isActive && !timer.isBreak && (
              <DrawablyButton
                variant="outline"
                tone="danger"
                onClick={handleStopAndSave}
                className="px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <span className="flex items-center gap-1.5"><Square size={14} /> Stop & Save</span>
              </DrawablyButton>
            )}
            {timer.isBreak && timer.session && (
              <DrawablyButton
                variant="solid"
                onClick={() => {
                  timer.reset()
                }}
                className="px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <span className="flex items-center gap-1.5"><Square size={14} /> End Break</span>
              </DrawablyButton>
            )}
            <DrawablyButton
              variant="outline"
              tone="neutral"
              onClick={handleReset}
              className="px-4 py-2 text-xs cursor-pointer"
            >
              Reset
            </DrawablyButton>
            <DrawablyButton
              variant="outline"
              tone="neutral"
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 cursor-pointer"
              title="Settings"
              aria-label="Settings"
            >
              <Settings size={18} />
            </DrawablyButton>
          </div>
        </div>

        {/* ── RIGHT PAGE (Recto): Ambience, Settings & Recent Session History ── */}
        <div className="notebook-page-recto space-y-6">
          <div className="chapter-header mb-1">
            <span className="chapter-number">§ Ambience</span>
            <span className="chapter-title">Presets & Environment</span>
          </div>

          {/* Quick Duration Presets */}
          {!timer.isActive && !timer.isBreak && (
            <div className="journal-card p-4 paper-grain space-y-2">
              <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground block">Session Duration</span>
              <div className="flex gap-2">
                {[15, 25, 45, 60].map((mins) => (
                  <DrawablyButton
                    key={mins}
                    variant={workDuration === mins ? 'solid' : 'outline'}
                    tone={workDuration === mins ? undefined : 'neutral'}
                    onClick={() => {
                      setWorkDuration(mins)
                    }}
                    className="px-3 py-1 text-xs font-semibold cursor-pointer"
                  >
                    {mins}m
                  </DrawablyButton>
                ))}
              </div>
            </div>
          )}

          {/* Ambient Sound Selector */}
          <div className="journal-card p-4 paper-grain space-y-2">
            <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground block">Soundscapes</span>
            <div className="flex flex-wrap items-center gap-3">
              {AMBIENT_SOUNDS.map((sound) => (
                <DrawablyButton
                  key={sound.id}
                  variant={ambientSound === sound.id ? 'solid' : 'outline'}
                  tone={ambientSound === sound.id ? undefined : 'neutral'}
                  onClick={() => handleAmbientSoundChange(sound.id)}
                  title={sound.name}
                  aria-label={sound.name}
                  className="p-2 cursor-pointer"
                >
                  {sound.icon}
                </DrawablyButton>
              ))}
            </div>
          </div>

          {/* Break Activity Suggestion */}
          {timer.isBreak && breakActivity && (
            <div className="journal-card p-4 text-center paper-grain">
              <p className="text-verdigris dark:text-verdigris font-medium">
                {breakActivity.icon} {breakActivity.activity}
              </p>
            </div>
          )}

          {/* Settings Panel */}
          {showSettings && (
            <div className="journal-card paper-grain p-4 space-y-4">
              <h3 className="font-semibold text-sm">Timer Customization</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="work-duration" className="text-xs text-muted-foreground">Work (min)</label>
                  <input
                    id="work-duration"
                    type="number"
                    value={workDuration}
                    onChange={(e) => setWorkDuration(Number(e.target.value))}
                    className="input-standard"
                    min={1}
                    max={120}
                  />
                </div>
                <div>
                  <label htmlFor="break-duration" className="text-xs text-muted-foreground">Break (min)</label>
                  <input
                    id="break-duration"
                    type="number"
                    value={breakDuration}
                    onChange={(e) => setBreakDuration(Number(e.target.value))}
                    className="input-standard"
                    min={1}
                    max={30}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Session History */}
          <div className="space-y-3">
            <div className="chapter-header">
              <span className="chapter-number">§ Log</span>
              <span className="chapter-title">Recent Focus Sessions</span>
            </div>
            {sessions.length > 0 ? (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {sessions.slice(0, 6).map((session) => (
                  <div
                    key={session.id}
                    className="journal-card p-3 flex items-center justify-between text-sm"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="text-foreground truncate font-medium">
                        {session.goalName || 'General Focus'}
                      </span>
                      {session.todoId && (
                        <span
                          className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary shrink-0"
                          title={session.todoTitle || undefined}
                        >
                          Task{session.todoTitle ? `: ${session.todoTitle}` : ''}
                        </span>
                      )}
                    </span>
                    <span className="text-muted-foreground text-xs shrink-0 font-mono">
                      {session.duration}m · {new Date(session.completedAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<Clock size={20} />}
                title="No sessions yet"
                description="Start a focus session to begin tracking your productivity."
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
