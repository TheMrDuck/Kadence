'use client'

import { useState, useEffect } from 'react'
import { analyzeProductivity, FocusSession, Goal, DailyCheckIn, MoodEntry, AnalysisResult } from '@/lib/ai-analysis'
import { mapFocusSessionsForDisplay } from './AnalyticsDashboard'
import { toast } from 'sonner'
import {
    Target, AlertTriangle, Flame, Moon, BarChart3, Calendar, Link, Zap,
    Leaf, Lightbulb, Heart, RefreshCw, Bot, Sparkles, type LucideIcon
} from 'lucide-react'
import { DrawablyButton } from 'drawably/react'

interface InsightCardProps {
    insight: {
        type: 'pattern' | 'warning' | 'achievement' | 'trend'
        title: string
        description: string
        icon: string
        confidence: number
    }
}

function InsightCard({ insight }: InsightCardProps) {
    const borderColors: Record<string, string> = {
        pattern: 'border-primary/30',
        warning: 'border-ochre/30',
        achievement: 'border-verdigris/30',
        trend: 'border-muted-foreground/30',
    }

    const bgColors: Record<string, string> = {
        pattern: 'from-primary/5',
        warning: 'from-ochre/5',
        achievement: 'from-verdigris/5',
        trend: 'from-muted/5',
    }

    return (
        <div className={`bg-gradient-to-r ${bgColors[insight.type]} to-transparent rounded-lg p-3 border ${borderColors[insight.type]} transition-transform hover:scale-[1.01] max-w-full overflow-hidden`}>
            <div className="flex items-start gap-3">
                <span className="text-2xl shrink-0">{(() => { const IconMap: Record<string, LucideIcon> = { pattern: Sparkles, warning: AlertTriangle, achievement: Target, trend: BarChart3 }; const Icon = IconMap[insight.type]; return Icon ? <Icon size={24} /> : null; })()}</span>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between flex-wrap gap-1.5">
                        <p className="font-semibold text-sm">{insight.title}</p>
                        <span className="text-xs px-1.5 py-0.5 bg-muted rounded text-muted-foreground">
                            {Math.round(insight.confidence * 100)}% confidence
                        </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{insight.description}</p>
                </div>
            </div>
        </div>
    )
}

interface PredictionCardProps {
    prediction: {
        type: 'success' | 'failure' | 'streak-loss' | 'burnout' | 'completion'
        target: string
        probability: number
        timeframe: string
        description: string
    }
    onAction?: () => void
}

function PredictionCard({ prediction, onAction }: PredictionCardProps) {
    const colors: Record<string, { bg: string; text: string; border: string }> = {
        success: { bg: 'bg-verdigris/10', text: 'text-verdigris', border: 'border-verdigris/30' },
        failure: { bg: 'bg-destructive/10', text: 'text-destructive', border: 'border-destructive/30' },
        'streak-loss': { bg: 'bg-ochre/10', text: 'text-ochre', border: 'border-ochre/30' },
        burnout: { bg: 'bg-ochre/10', text: 'text-ochre', border: 'border-ochre/30' },
        completion: { bg: 'bg-primary/10', text: 'text-primary', border: 'border-primary/30' },
    }

    const iconMap: Record<string, LucideIcon> = {
        success: Target,
        failure: AlertTriangle,
        'streak-loss': Flame,
        burnout: Moon,
        completion: BarChart3,
    }

    const color = colors[prediction.type] || colors.completion
    const probabilityPercent = Math.round(prediction.probability * 100)

    return (
        <div className={`${color.bg} rounded-lg p-3 border ${color.border}`}>
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                    <span className="text-xl">{(() => { const Icon = iconMap[prediction.type]; return Icon ? <Icon size={20} /> : null; })()}</span>
                    <div>
                        <p className={`font-semibold text-sm ${color.text}`}>{prediction.target}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{prediction.description}</p>
                    </div>
                </div>
                <div className="text-right shrink-0">
                    <span className={`text-lg font-bold ${color.text}`}>{probabilityPercent}%</span>
                    <p className="text-xs text-muted-foreground">{prediction.timeframe}</p>
                </div>
            </div>
            {onAction && (
                <div className="mt-2">
                    <DrawablyButton
                        onClick={onAction}
                        variant="outline" tone="neutral"
                        className="w-full text-xs"
                    >
                        Take action
                    </DrawablyButton>
                </div>
            )}
        </div>
    )
}

interface SuggestionCardProps {
    suggestion: {
        category: 'scheduling' | 'habit' | 'energy' | 'recovery' | 'focus'
        title: string
        description: string
        priority: number
        actionLabel?: string
    }
}

function SuggestionCard({ suggestion }: SuggestionCardProps) {
    const iconMap: Record<string, LucideIcon> = {
        scheduling: Calendar,
        habit: Link,
        energy: Zap,
        recovery: Leaf,
        focus: Target,
    }

    return (
        <div className="bg-primary/5 rounded-lg p-3 border border-primary/20">
            <div className="flex items-start gap-2">
                <span className="text-xl">{(() => { const Icon = iconMap[suggestion.category] || Lightbulb; return <Icon size={20} />; })()}</span>
                <div className="flex-1">
                    <p className="font-semibold text-sm text-primary">{suggestion.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{suggestion.description}</p>
                </div>
            </div>
        </div>
    )
}

interface HealthScoreCardProps {
    score: {
        goalName: string
        score: number
        factors: { name: string; impact: number; description: string }[]
        recommendation: string
    }
}

function HealthScoreCard({ score }: HealthScoreCardProps) {
    const getScoreColor = (s: number) => {
        if (s >= 80) return 'text-verdigris'
        if (s >= 50) return 'text-ochre'
        return 'text-destructive'
    }

    const getScoreBg = (s: number) => {
        if (s >= 80) return 'bg-verdigris'
        if (s >= 50) return 'bg-ochre'
        return 'bg-destructive'
    }

    return (
        <div className="bg-card rounded-lg p-4 border border-border">
            <div className="flex items-center justify-between mb-3">
                <p className="font-semibold text-sm truncate flex-1 mr-2">{score.goalName}</p>
                <div className="flex items-center gap-2">
                    <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                            className={`h-full ${getScoreBg(score.score)} transition-[width]`}
                            style={{ width: `${score.score}%` }}
                        />
                    </div>
                    <span className={`font-bold text-sm ${getScoreColor(score.score)}`}>
                        {score.score}
                    </span>
                </div>
            </div>

            <div className="space-y-1.5 mb-3">
                {score.factors.slice(0, 3).map((factor, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">{factor.name}</span>
                        <span className={factor.impact > 0 ? 'text-verdigris' : 'text-destructive'}>
                            {factor.impact > 0 ? '+' : ''}{factor.impact}
                        </span>
                    </div>
                ))}
            </div>

            <p className="text-xs text-muted-foreground italic">{score.recommendation}</p>
        </div>
    )
}

// Shape of /api/daily-streak?type=status → recentCompletions[]
export interface StreakCompletion {
    date: string
    completionRate?: number
    tasksCompleted?: number
    totalTasks?: number
}

/**
 * Maps the canonical DailyCompletion rows served by /api/daily-streak?type=status
 * into the DailyCheckIn[] format consumed by analyzeProductivity — DB rows are
 * the single source of truth (no client-side check-in store).
 */
export function mapCheckInsFromStreakStatus(status: unknown): DailyCheckIn[] {
    const data = status as { recentCompletions?: StreakCompletion[] } | null
    if (!data || !Array.isArray(data.recentCompletions)) return []
    return data.recentCompletions.map(c => ({
        date: c.date,
        completed: (c.tasksCompleted ?? 0) > 0,
    }))
}

export default function AIInsights() {
    const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState<'insights' | 'predictions' | 'health'>('insights')
    const [loadingMessage, setLoadingMessage] = useState('Analyzing your patterns...')

    useEffect(() => {
        analyzeData()
    }, [])

    const analyzeData = async () => {
        setLoading(true)
        setLoadingMessage('Gathering data...')

        try {
            await new Promise(r => setTimeout(r, 300))
            setLoadingMessage('Processing focus sessions...')

            const [goalsRes, sessionsData, streakStatus, moodData] = await Promise.all([
                fetch('/api/goals').then(r => r.json()),
                fetch('/api/focus-sessions?limit=50').then(r => r.json()),
                fetch('/api/daily-streak?type=status').then(r => r.json()).catch(() => null),
                fetch('/api/moods?days=30').then(r => r.json()).catch(() => ({ success: false, data: { entries: [] } })),
            ])

            await new Promise(r => setTimeout(r, 200))
            setLoadingMessage('Analyzing patterns...')

            const goals: Goal[] = goalsRes.data || []
            const rawSessions = sessionsData.success ? sessionsData.data : []
            const sessions: FocusSession[] = mapFocusSessionsForDisplay(rawSessions, goals).map(s => ({
                goalName: s.goalName,
                duration: s.duration,
                completedAt: s.completedAt,
            }))
            const moodEntries: MoodEntry[] = moodData.success ? moodData.data.entries : []
            const checkIns: DailyCheckIn[] = mapCheckInsFromStreakStatus(streakStatus)

            const result = analyzeProductivity(sessions, goals, checkIns, moodEntries)

            await new Promise(r => setTimeout(r, 200))
            setLoadingMessage('Generating insights...')

            setAnalysis(result)

        } catch (error) {
            console.error('Failed to analyze data:', error)
            toast.error('Failed to analyze data')
        } finally {
            setLoading(false)
        }
    }

    const tabs = [
        { id: 'insights', label: 'Insights', icon: Lightbulb, count: analysis?.insights.length || 0 },
        { id: 'predictions', label: 'Predictions', icon: Sparkles, count: analysis?.predictions.length || 0 },
        { id: 'health', label: 'Health', icon: Heart, count: analysis?.healthScores.length || 0 },
    ]

    if (loading) {
        return (
            <div className="notebook-section journal-card rounded-xl p-4 sm:p-6 max-w-full overflow-hidden">
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <div className="text-4xl mb-4 animate-pulse flex justify-center"><Bot size={48} /></div>
                        <p className="text-muted-foreground animate-pulse">{loadingMessage}</p>
                        <div className="mt-4 flex justify-center gap-1">
                            <span className="w-2 h-2 bg-primary rounded-full animate-pulse delay-0" />
                            <span className="w-2 h-2 bg-primary rounded-full animate-pulse delay-100" />
                            <span className="w-2 h-2 bg-primary rounded-full animate-pulse delay-200" />
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="notebook-section journal-card rounded-xl p-4 sm:p-6 max-w-full overflow-hidden">
            <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <span className="text-2xl"><Bot size={24} /></span>
                    AI Insights
                </h2>

                <DrawablyButton
                    onClick={analyzeData}
                    variant="outline" tone="neutral"
                    className="text-xs"
                >
                    <RefreshCw size={14} className="mr-1" /> Refresh
                </DrawablyButton>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-1 bg-background/50 rounded-lg p-1 mb-4 max-w-full overflow-x-auto">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as typeof activeTab)}
                        className={`flex-1 min-w-0 px-2 sm:px-3 py-1.5 sm:py-2 text-xs rounded-md transition-colors flex items-center justify-center gap-1 sm:gap-1.5 ${
                            activeTab === tab.id
                                ? 'bg-primary text-primary-foreground font-medium'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <span className="flex items-center gap-1 truncate shrink"><tab.icon size={13} className="shrink-0" /> <span className="truncate">{tab.label}</span></span>
                        {tab.count > 0 && (
                            <span className={`px-1.5 py-0.5 rounded-full text-xs ${
                                activeTab === tab.id ? 'bg-primary-foreground/20' : 'bg-muted'
                            }`}>
                                {tab.count}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Insights Tab */}
            {activeTab === 'insights' && (
                <div className="space-y-4">
                    {/* Suggestions */}
                    {analysis?.suggestions && analysis.suggestions.length > 0 && (
                        <div>
                            <h3 className="text-sm font-medium mb-2 text-muted-foreground">Smart Suggestions</h3>
                            <div className="space-y-2">
                                {analysis.suggestions.slice(0, 3).map((s, i) => (
                                    <SuggestionCard key={i} suggestion={s} />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Insights */}
                    {analysis?.insights && analysis.insights.length > 0 ? (
                        <div>
                            <h3 className="text-sm font-medium mb-2 text-muted-foreground">Pattern Insights</h3>
                            <div className="space-y-2">
                                {analysis.insights.slice(0, 6).map((insight, i) => (
                                    <InsightCard key={i} insight={insight} />
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-8 text-muted-foreground">
                            <p className="text-3xl mb-2 flex justify-center"><BarChart3 size={32} /></p>
                            <p className="text-sm">Not enough data yet</p>
                            <p className="text-xs mt-1">Complete more tasks to unlock insights</p>
                        </div>
                    )}
                </div>
            )}

            {/* Predictions Tab */}
            {activeTab === 'predictions' && (
                <div className="space-y-3">
                    {analysis?.predictions && analysis.predictions.length > 0 ? (
                        analysis.predictions.map((pred, i) => (
                            <PredictionCard
                                key={i}
                                prediction={pred}
                                onAction={pred.type !== 'completion' ? () => toast.info('Action modal coming soon!') : undefined}
                            />
                        ))
                    ) : (
                        <div className="text-center py-8 text-muted-foreground">
                            <p className="text-3xl mb-2 flex justify-center"><Sparkles size={32} /></p>
                            <p className="text-sm">No predictions yet</p>
                            <p className="text-xs mt-1">Keep building habits to see predictions</p>
                        </div>
                    )}
                </div>
            )}

            {/* Health Tab */}
            {activeTab === 'health' && (
                <div className="space-y-3">
                    {analysis?.healthScores && analysis.healthScores.length > 0 ? (
                        analysis.healthScores.map((score, i) => (
                            <HealthScoreCard key={i} score={score} />
                        ))
                    ) : (
                        <div className="text-center py-8 text-muted-foreground">
                            <p className="text-3xl mb-2 flex justify-center"><Heart size={32} /></p>
                            <p className="text-sm">No goal health data</p>
                            <p className="text-xs mt-1">Add active goals to see health scores</p>
                        </div>
                    )}
                </div>
            )}

            {/* Data Info */}
            {analysis && (
                <div className="mt-4 pt-4 border-t border-border">
                    <p className="text-xs text-muted-foreground text-center">
                        Based on {analysis.insights.length} insights, {analysis.predictions.length} predictions, {analysis.healthScores.length} goal health scores
                    </p>
                </div>
            )}
        </div>
    )
}
