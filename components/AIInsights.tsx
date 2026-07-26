'use client'

import { useState, useEffect } from 'react'
import { analyzeProductivity, FocusSession, Goal, DailyCheckIn, MoodEntry, AnalysisResult } from '@/lib/ai-analysis'
import { toast } from 'sonner'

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
        pattern: 'border-blue-500/30',
        warning: 'border-amber-500/30',
        achievement: 'border-emerald-500/30',
        trend: 'border-purple-500/30',
    }

    const bgColors: Record<string, string> = {
        pattern: 'from-blue-500/5',
        warning: 'from-amber-500/5',
        achievement: 'from-emerald-500/5',
        trend: 'from-purple-500/5',
    }

    return (
        <div className={`bg-gradient-to-r ${bgColors[insight.type]} to-transparent rounded-lg p-3 border ${borderColors[insight.type]} transition-all hover:scale-[1.01]`}>
            <div className="flex items-start gap-3">
                <span className="text-2xl">{insight.icon}</span>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm">{insight.title}</p>
                        <span className="text-[10px] px-1.5 py-0.5 bg-muted rounded text-muted-foreground">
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
        success: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
        failure: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30' },
        'streak-loss': { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30' },
        burnout: { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30' },
        completion: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' },
    }

    const icons: Record<string, string> = {
        success: '🎯',
        failure: '⚠️',
        'streak-loss': '🔥',
        burnout: '😴',
        completion: '📊',
    }

    const color = colors[prediction.type] || colors.completion
    const probabilityPercent = Math.round(prediction.probability * 100)

    return (
        <div className={`${color.bg} rounded-lg p-3 border ${color.border}`}>
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                    <span className="text-xl">{icons[prediction.type]}</span>
                    <div>
                        <p className={`font-semibold text-sm ${color.text}`}>{prediction.target}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{prediction.description}</p>
                    </div>
                </div>
                <div className="text-right shrink-0">
                    <span className={`text-lg font-bold ${color.text}`}>{probabilityPercent}%</span>
                    <p className="text-[10px] text-muted-foreground">{prediction.timeframe}</p>
                </div>
            </div>
            {onAction && (
                <button
                    onClick={onAction}
                    className="mt-2 w-full py-1.5 bg-background/50 hover:bg-background rounded text-xs transition-colors"
                >
                    Take action
                </button>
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
    const icons: Record<string, string> = {
        scheduling: '📅',
        habit: '🔗',
        energy: '⚡',
        recovery: '🌿',
        focus: '🎯',
    }

    return (
        <div className="bg-primary/5 rounded-lg p-3 border border-primary/20">
            <div className="flex items-start gap-2">
                <span className="text-xl">{icons[suggestion.category] || '💡'}</span>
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
        if (s >= 80) return 'text-emerald-400'
        if (s >= 50) return 'text-amber-400'
        return 'text-red-400'
    }

    const getScoreBg = (s: number) => {
        if (s >= 80) return 'bg-emerald-500'
        if (s >= 50) return 'bg-amber-500'
        return 'bg-red-500'
    }

    return (
        <div className="bg-card rounded-lg p-4 border border-border">
            <div className="flex items-center justify-between mb-3">
                <p className="font-semibold text-sm truncate flex-1 mr-2">{score.goalName}</p>
                <div className="flex items-center gap-2">
                    <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                            className={`h-full ${getScoreBg(score.score)} transition-all`}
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
                        <span className={factor.impact > 0 ? 'text-emerald-400' : 'text-red-400'}>
                            {factor.impact > 0 ? '+' : ''}{factor.impact}
                        </span>
                    </div>
                ))}
            </div>

            <p className="text-xs text-muted-foreground italic">{score.recommendation}</p>
        </div>
    )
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

            const [goalsRes, sessionsData, checkInsData, moodData] = await Promise.all([
                fetch('/api/goals').then(r => r.json()),
                fetch('/api/focus-sessions?limit=50').then(r => r.json()),
                Promise.resolve(JSON.parse(localStorage.getItem('dailyCheckIns') || '[]')),
                fetch('/api/moods?days=30').then(r => r.json()).catch(() => ({ success: false, data: { entries: [] } })),
            ])

            await new Promise(r => setTimeout(r, 200))
            setLoadingMessage('Analyzing patterns...')

            const goals: Goal[] = goalsRes.data || []
            const rawSessions = sessionsData.success ? sessionsData.data : []
            const sessions: FocusSession[] = rawSessions.map((s: { tag: string | null; durationMinutes: number; createdAt: string }) => ({
                goalName: s.tag || null,
                duration: s.durationMinutes,
                completedAt: s.createdAt,
            }))
            const moodEntries: MoodEntry[] = moodData.success ? moodData.data.entries : []
            const checkIns: DailyCheckIn[] = (checkInsData as { date: string; checked: boolean }[]).map(c => ({
                date: c.date,
                completed: c.checked,
            }))

            const result = analyzeProductivity(sessions, goals, checkIns, moodEntries)

            await new Promise(r => setTimeout(r, 200))
            setLoadingMessage('Generating insights...')

            setAnalysis(result)
            toast.success('Analysis complete!')

        } catch (error) {
            console.error('Failed to analyze data:', error)
            toast.error('Failed to analyze data')
        } finally {
            setLoading(false)
        }
    }

    const tabs = [
        { id: 'insights', label: '💡 Insights', count: analysis?.insights.length || 0 },
        { id: 'predictions', label: '🔮 Predictions', count: analysis?.predictions.length || 0 },
        { id: 'health', label: '❤️ Health', count: analysis?.healthScores.length || 0 },
    ]

    if (loading) {
        return (
            <div className="glass-card rounded-xl border border-border p-6">
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <div className="text-4xl mb-4 animate-bounce">🤖</div>
                        <p className="text-muted-foreground animate-pulse">{loadingMessage}</p>
                        <div className="mt-4 flex justify-center gap-1">
                            <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '100ms' }} />
                            <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '200ms' }} />
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="glass-card rounded-xl border border-border p-6">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <span className="text-2xl">🤖</span>
                    AI Insights
                </h2>

                <button
                    onClick={analyzeData}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                >
                    🔄 Refresh
                </button>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-1 bg-background/50 rounded-lg p-1 mb-4">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as typeof activeTab)}
                        className={`flex-1 px-3 py-2 text-xs rounded-md transition-all flex items-center justify-center gap-1.5 ${
                            activeTab === tab.id
                                ? 'bg-primary text-primary-foreground font-medium'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <span>{tab.label}</span>
                        {tab.count > 0 && (
                            <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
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
                            <p className="text-3xl mb-2">📊</p>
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
                            <p className="text-3xl mb-2">🔮</p>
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
                            <p className="text-3xl mb-2">❤️</p>
                            <p className="text-sm">No goal health data</p>
                            <p className="text-xs mt-1">Add active goals to see health scores</p>
                        </div>
                    )}
                </div>
            )}

            {/* Data Info */}
            {analysis && (
                <div className="mt-4 pt-4 border-t border-indigo-500/20">
                    <p className="text-[10px] text-muted-foreground text-center">
                        Based on {analysis.insights.length} insights, {analysis.predictions.length} predictions, {analysis.healthScores.length} goal health scores
                    </p>
                </div>
            )}
        </div>
    )
}
