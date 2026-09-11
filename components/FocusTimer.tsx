'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Settings, Clock, VolumeX, CloudRain, Music, Leaf, Coffee, Footprints, Droplets, PersonStanding, Eye, Wind, Target, Satellite, Square } from 'lucide-react'
import { toast } from 'sonner'
import EmptyState from './EmptyState'
import { useFocusTimer } from '@/hooks/useFocusTimer'
import { fetchGoals, fetchSettings, fetchRecentSessions } from '@/lib/focus-timer/api'

interface Goal {
  id: string
  name: string
  type: string
  status: string
  estimatedMinutes: number
}

interface SessionHistory {
  id: string
  goalId: string | null
  goalName: string | null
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
}

export default function FocusTimer({ initialGoalId, initialBlockId }: FocusTimerProps = {}) {
  const timer = useFocusTimer()
  const [workDuration, setWorkDuration] = useState(25)
  const [breakDuration, setBreakDuration] = useState(5)
  const [goals, setGoals] = useState<Goal[]>([])
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null)
  const [loadingGoals, setLoadingGoals] = useState(true)
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(initialBlockId || null)
  const [sessions, setSessions] = useState<SessionHistory[]>([])
  const [ambientSound, setAmbientSound] = useState('none')
  const [showSettings, setShowSettings] = useState(false)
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

  // Load goals, settings, and sessions on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [goalsData, settingsData, sessionsData] = await Promise.all([
          fetchGoals(),
          fetchSettings(),
          fetchRecentSessions(10),
        ])

        const activeGoals = (goalsData as Goal[]).filter(
          (g) => g.status !== 'COMPLETED' && g.status !== 'ARCHIVED'
        )
        setGoals(activeGoals)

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
        const mapped = (sessionsData as { id: string; tag: string | null; durationMinutes: number; createdAt: string }[]).map((s) => ({
          id: s.id,
          goalId: s.tag || null,
          goalName: s.tag && goalsMap.get(s.tag) ? goalsMap.get(s.tag)! : null,
          duration: s.durationMinutes,
          completedAt: s.createdAt,
        }))
        setSessions(mapped)
      } catch {
        // Data not available
      } finally {
        setLoadingGoals(false)
      }
    }
    loadData()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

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
      toast.success('Focus session complete!')
      playNotificationSound()
      // Refresh sessions
      fetchRecentSessions(10).then((data) => {
        const goalsMap = new Map(goals.map((g) => [g.id, g.name]))
        setSessions(
          (data as { id: string; tag: string | null; durationMinutes: number; createdAt: string }[]).map((s) => ({
            id: s.id,
            goalId: s.tag || null,
            goalName: s.tag && goalsMap.get(s.tag) ? goalsMap.get(s.tag)! : null,
            duration: s.durationMinutes,
            completedAt: s.createdAt,
          }))
        )
      })
    }
  }, [timer.syncStatus, goals])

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
      timer.start(workDuration, goalId, selectedGoal?.name || null, selectedBlockId)
    } else if (timer.isPaused) {
      timer.resume()
    } else {
      timer.pause()
    }
  }

  // Stop and save
  const handleStopAndSave = () => {
    if (!timer.isActive) return
    const elapsedSec = (timer.session?.originalTargetMs ?? 0 - timer.remainingMs) / 1000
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

  // Complete work → start break
  useEffect(() => {
    if (timer.syncStatus === 'synced' && !timer.isBreak && !timer.isActive) {
      toast.success('Time for a break!')
      timer.start(breakDuration, null, null, null, true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer.syncStatus, timer.isBreak, timer.isActive, breakDuration, timer.start])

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
    <div className="flex flex-col items-center justify-center space-y-6">
      {/* Sync Status */}
      {syncIndicator && (
        <div className="text-xs text-muted-foreground">{syncIndicator}</div>
      )}

      {/* Goal Selector */}
      <div className="w-full max-w-xs">
        <label className="block type-label text-muted-foreground mb-2">
          Focusing on:
        </label>
        <select
          value={selectedGoalId || ''}
          onChange={(e) => setSelectedGoalId(e.target.value || null)}
          disabled={timer.isActive}
          className="journal-input w-full disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Focus goal"
        >
          <option value="">General Focus</option>
          {goals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.type === 'CORE' ? <Target size={14} /> : <Satellite size={14} />} {goal.name}
            </option>
          ))}
        </select>
      </div>

      {/* Timer Display */}
      <div className="relative w-64 h-64 flex items-center justify-center">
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
            className={`transition-colors duration-1000 ${timer.isBreak ? 'text-verdigris' : 'text-primary'}`}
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
      <div className="flex flex-wrap gap-3 items-center">
      <button
        onClick={handleToggle}
        className={`btn ${(timer.isActive && !timer.isPaused) || (timer.isBreak && timer.session && !timer.isPaused) ? 'btn-danger' : 'btn-primary'}`}
      >
          {timer.isBreak
            ? (timer.isPaused ? 'Resume Break' : timer.session ? 'Pause Break' : 'Start Break')
            : (timer.isActive && !timer.isPaused ? 'Pause' : timer.isPaused ? 'Resume' : 'Start Focus')
          }
        </button>
        {timer.isActive && !timer.isBreak && (
          <button
            onClick={handleStopAndSave}
            className="btn btn-danger"
          >
            <span className="flex items-center gap-1"><Square size={14} /> Stop & Save</span>
          </button>
        )}
        {timer.isBreak && timer.session && (
          <button
            onClick={() => {
              timer.reset()
            }}
            className="btn btn-primary"
          >
            <span className="flex items-center gap-1"><Square size={14} /> End Break</span>
          </button>
        )}
        <button
          onClick={handleReset}
          className="btn btn-secondary"
        >
          Reset
        </button>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="btn btn-icon"
          title="Settings"
          aria-label="Settings"
        >
          <Settings size={20} />
        </button>
      </div>

      {/* Quick Duration Presets */}
      {!timer.isActive && !timer.isBreak && (
        <div className="flex gap-2">
          {[15, 25, 45, 60].map((mins) => (
            <button
              key={mins}
              onClick={() => {
                setWorkDuration(mins)
              }}
              className={`btn ${workDuration === mins ? 'btn-primary' : 'btn-secondary'}`}
            >
              {mins}m
            </button>
          ))}
        </div>
      )}

      {/* Ambient Sound Selector */}
      <div className="flex flex-wrap items-center gap-4">
        <span className="text-sm text-muted-foreground">Ambient:</span>
        {AMBIENT_SOUNDS.map((sound) => (
          <button
            key={sound.id}
            onClick={() => handleAmbientSoundChange(sound.id)}
            title={sound.name}
            aria-label={sound.name}
          className={`btn ${ambientSound === sound.id ? 'btn-primary' : 'btn-secondary'}`}
        >
            {sound.icon}
          </button>
        ))}
      </div>

      {/* Break Activity Suggestion */}
      {timer.isBreak && breakActivity && (
        <div className="journal-card p-4 text-center max-w-xs">
          <p className="text-verdigris dark:text-verdigris font-medium">
            {breakActivity.icon} {breakActivity.activity}
          </p>
        </div>
      )}

      {/* Settings Panel */}
      {showSettings && (
        <div className="journal-card paper-grain p-4 w-full max-w-xs space-y-4">
          <h3 className="font-semibold">Timer Settings</h3>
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
      {sessions.length > 0 ? (
        <div className="w-full max-w-md">
          <h3 className="text-sm font-medium text-muted-foreground mb-2">Recent Sessions</h3>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {sessions.slice(0, 5).map((session) => (
              <div
                key={session.id}
                className="bg-secondary/30 rounded-lg p-2 flex items-center justify-between text-sm"
              >
                <span className="text-foreground">
                  {session.goalName || 'General Focus'}
                </span>
                <span className="text-muted-foreground">
                  {session.duration}m · {new Date(session.completedAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="w-full max-w-md">
          <EmptyState
            icon={<Clock size={20} />}
            title="No sessions yet"
            description="Start a focus session to begin tracking your productivity."
          />
        </div>
      )}
    </div>
  )
}
