export interface FocusSession {
    goalName?: string | null
    duration: number
    completedAt: string
}

export interface Goal {
    id: string
    name: string
    type: string
    totalSessionsCompleted: number
    totalMinutes: number
    progressValue: number
    deadline: string | null
    status: string
    updatedAt: string
    priority?: string
}

export interface DailyCheckIn {
    date: string
    completed: boolean
    mood?: string
}

export interface MoodEntry {
    id: string
    mood: number
    note: string | null
    energyLevel: number | null
    date: string
}

export interface AnalysisResult {
    insights: Insight[]
    predictions: Prediction[]
    suggestions: Suggestion[]
    healthScores: HealthScore[]
}

export interface Insight {
    type: 'pattern' | 'warning' | 'achievement' | 'trend'
    title: string
    description: string
    icon: string
    confidence: number
}

export interface Prediction {
    type: 'success' | 'failure' | 'streak-loss' | 'burnout' | 'completion'
    target: string
    probability: number
    timeframe: string
    description: string
}

export interface Suggestion {
    category: 'scheduling' | 'habit' | 'energy' | 'recovery' | 'focus'
    title: string
    description: string
    priority: number
    actionLabel?: string
}

export interface HealthScore {
    goalId: string
    goalName: string
    score: number
    factors: {
        name: string
        impact: number
        description: string
    }[]
    recommendation: string
}

export function analyzeProductivity(
    sessions: FocusSession[],
    goals: Goal[],
    checkIns: DailyCheckIn[],
    moodEntries: MoodEntry[] = []
): AnalysisResult {
    const insights: Insight[] = []
    const predictions: Prediction[] = []
    const suggestions: Suggestion[] = []
    const healthScores: HealthScore[] = []

    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    const recentSessions = sessions.filter(s => new Date(s.completedAt) >= thirtyDaysAgo)
    const recentCheckIns = checkIns.filter(c => new Date(c.date) >= thirtyDaysAgo)

    insights.push(...analyzeTimePatterns(sessions))
    insights.push(...analyzeSessionQuality(sessions))
    insights.push(...analyzeStreakPatterns(goals))
    insights.push(...detectProcrastinationPatterns(sessions, checkIns))
    
    // Mood-based insights
    if (moodEntries.length > 0) {
        insights.push(...analyzeMoodPatterns(moodEntries))
    }

    predictions.push(...predictGoalSuccess(goals, sessions))
    predictions.push(...predictStreakLoss(goals))
    predictions.push(...detectBurnoutRisk(sessions, checkIns))
    predictions.push(...predictWeeklyCompletion(sessions, goals))
    
    // Mood-based predictions
    if (moodEntries.length > 3) {
        predictions.push(...predictMoodBasedPerformance(moodEntries, sessions))
    }

    suggestions.push(...generateSchedulingSuggestions(sessions))
    suggestions.push(...generateRecoverySuggestions(sessions, checkIns))
    suggestions.push(...generateFocusSuggestions(sessions))
    suggestions.push(...generateHabitSuggestions(goals))
    
    // Mood-based suggestions
    if (moodEntries.length > 0) {
        suggestions.push(...generateMoodBasedSuggestions(moodEntries))
    }

    healthScores.push(...calculateGoalHealthScores(goals, sessions, checkIns))

    return {
        insights: insights.sort((a, b) => b.confidence - a.confidence),
        predictions: predictions.sort((a, b) => b.probability - a.probability),
        suggestions: suggestions.sort((a, b) => b.priority - a.priority),
        healthScores: healthScores.sort((a, b) => a.score - b.score),
    }
}

function analyzeTimePatterns(sessions: FocusSession[]): Insight[] {
    const insights: Insight[] = []

    if (sessions.length < 3) return insights

    const hourData: Record<number, { count: number; totalDuration: number }> = {}
    const dayData: Record<number, { count: number; totalDuration: number }> = {}

    sessions.forEach(s => {
        const date = new Date(s.completedAt)
        const hour = date.getHours()
        const day = date.getDay()

        hourData[hour] = hourData[hour] || { count: 0, totalDuration: 0 }
        hourData[hour].count++
        hourData[hour].totalDuration += s.duration

        dayData[day] = dayData[day] || { count: 0, totalDuration: 0 }
        dayData[day].count++
        dayData[day].totalDuration += s.duration
    })

    const peakHour = Object.entries(hourData)
        .sort(([, a], [, b]) => b.totalDuration - a.totalDuration)[0]

    if (peakHour) {
        const hour = parseInt(peakHour[0])
        const confidence = Math.min(peakHour[1].count / 10, 1)

        insights.push({
            type: 'pattern',
            title: `Peak productivity: ${formatHour(hour)}`,
            description: `You complete ${peakHour[1].count} sessions totaling ${Math.round(peakHour[1].totalDuration / 60)}h during this time. Schedule your hardest tasks here.`,
            icon: getTimeIcon(hour),
            confidence,
        })
    }

    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    const peakDay = Object.entries(dayData)
        .sort(([, a], [, b]) => b.count - a.count)[0]

    if (peakDay && peakDay[1].count >= 3) {
        insights.push({
            type: 'pattern',
            title: `${days[parseInt(peakDay[0])]}s are your power days`,
            description: `${peakDay[1].count} focus sessions completed. Plan important work for this day.`,
            icon: '📅',
            confidence: Math.min(peakDay[1].count / 10, 0.9),
        })
    }

    return insights
}

function analyzeSessionQuality(sessions: FocusSession[]): Insight[] {
    const insights: Insight[] = []

    if (sessions.length < 5) return insights

    const avgDuration = sessions.reduce((sum, s) => sum + s.duration, 0) / sessions.length
    const durations = sessions.map(s => s.duration)
    const variance = calculateVariance(durations, avgDuration)

    const optimalRanges = [
        { min: 20, max: 30, label: 'Pomodoro sessions' },
        { min: 45, max: 60, label: 'Deep work blocks' },
        { min: 90, max: 120, label: 'Flow state sessions' },
    ]

    const matchingRange = optimalRanges.find(r => avgDuration >= r.min && avgDuration <= r.max)

    if (matchingRange) {
        insights.push({
            type: 'achievement',
            title: `Your sweet spot: ${Math.round(avgDuration)} minutes`,
            description: `You naturally gravitate toward ${matchingRange.label}. This consistency is excellent for building focus habits.`,
            icon: '🎯',
            confidence: 0.9,
        })
    } else if (variance < 10) {
        insights.push({
            type: 'pattern',
            title: 'Consistent session length',
            description: `Your sessions are ${Math.round(avgDuration)} min with low variance. Great for predictable scheduling.`,
            icon: '⚡',
            confidence: 0.8,
        })
    } else {
        insights.push({
            type: 'trend',
            title: 'Variable session lengths',
            description: `Your sessions range from ${Math.round(avgDuration - Math.sqrt(variance))} to ${Math.round(avgDuration + Math.sqrt(variance))} minutes. Consider standardizing for better habits.`,
            icon: '📊',
            confidence: 0.7,
        })
    }

    return insights
}

function analyzeStreakPatterns(goals: Goal[]): Insight[] {
    const insights: Insight[] = []

    const activeGoals = goals.filter(g => g.status === 'ACTIVE' && g.totalSessionsCompleted >= 5)
    if (activeGoals.length === 0) return insights

    const sorted = [...activeGoals].sort((a, b) => b.totalSessionsCompleted - a.totalSessionsCompleted)
    const best = sorted[0]

    if (best) {
        insights.push({
            type: best.totalSessionsCompleted >= 30 ? 'achievement' : 'pattern',
            title: `Most active: ${best.totalSessionsCompleted} sessions`,
            description: best.totalSessionsCompleted >= 30
                ? `${best.name} is your most dedicated pursuit. Over 30 sessions completed!`
                : `${best.name} leads with ${best.totalSessionsCompleted} sessions. Keep building!`,
            icon: best.totalSessionsCompleted >= 30 ? '🏆' : best.totalSessionsCompleted >= 15 ? '🔥' : '⭐',
            confidence: 0.9,
        })
    }

    const avgSessions = activeGoals.reduce((sum, g) => sum + g.totalSessionsCompleted, 0) / activeGoals.length
    if (avgSessions >= 10) {
        insights.push({
            type: 'achievement',
            title: 'Multi-goal consistency',
            description: `Averaging ${Math.round(avgSessions)} sessions across ${activeGoals.length} active goals. Great discipline!`,
            icon: '🌟',
            confidence: 0.9,
        })
    }

    return insights
}

function detectProcrastinationPatterns(sessions: FocusSession[], checkIns: DailyCheckIn[]): Insight[] {
    const insights: Insight[] = []

    if (sessions.length < 10 || checkIns.length < 7) return insights

    const sessionsByDate: Record<string, FocusSession[]> = {}
    sessions.forEach(s => {
        const date = new Date(s.completedAt).toDateString()
        sessionsByDate[date] = sessionsByDate[date] || []
        sessionsByDate[date].push(s)
    })

    const completionRates = checkIns.map(c => {
        const day = new Date(c.date).toDateString()
        const hasSession = sessionsByDate[day] && sessionsByDate[day].length > 0
        return (c.completed === hasSession) ? 1 : 0
    })

    const overallRate = completionRates.reduce((a: number, b: number) => a + b, 0) / completionRates.length

    if (overallRate > 0.8) {
        insights.push({
            type: 'achievement',
            title: 'High follow-through rate',
            description: `${Math.round(overallRate * 100)}% of your check-ins have corresponding focus sessions. You execute well!`,
            icon: '💪',
            confidence: 0.85,
        })
    } else if (overallRate < 0.5) {
        insights.push({
            type: 'warning',
            title: 'Gap between intention and action',
            description: 'Your check-ins often lack focus sessions. Try smaller goals or remove friction from starting.',
            icon: '⚠️',
            confidence: 0.75,
        })
    }

    return insights
}

function predictGoalSuccess(goals: Goal[], sessions: FocusSession[]): Prediction[] {
    const predictions: Prediction[] = []

    const activeGoals = goals.filter(g => g.status === 'ACTIVE')
    const sessionsByGoal: Record<string, FocusSession[]> = {}

    sessions.forEach(s => {
        if (s.goalName) {
            sessionsByGoal[s.goalName] = sessionsByGoal[s.goalName] || []
            sessionsByGoal[s.goalName].push(s)
        }
    })

    activeGoals.forEach(goal => {
        const goalSessions = sessionsByGoal[goal.name] || []
        const now = new Date()

        if (goal.deadline) {
            const deadline = new Date(goal.deadline)
            const daysUntil = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
            const avgPerDay = goalSessions.length / Math.max(1, daysUntil)

            if (daysUntil < 7 && avgPerDay < 0.5) {
                predictions.push({
                    type: 'failure',
                    target: goal.name,
                    probability: 0.7,
                    timeframe: 'This week',
                    description: `At your current pace of ${Math.round(avgPerDay * 7)} sessions/week, you may not complete "${goal.name}" before the deadline.`,
                })
            } else if (daysUntil < 14 && avgPerDay < 0.3) {
                predictions.push({
                    type: 'failure',
                    target: goal.name,
                    probability: 0.5,
                    timeframe: 'Two weeks',
                    description: `"${goal.name}" deadline is at risk. Consider increasing focus time.`,
                })
            }
        }

        if (goal.totalSessionsCompleted >= 10 && goalSessions.length < 2) {
            const daysSinceUpdate = (now.getTime() - new Date(goal.updatedAt).getTime()) / (1000 * 60 * 60 * 24)
            if (daysSinceUpdate > 5) {
                predictions.push({
                    type: 'streak-loss',
                    target: goal.name,
                    probability: 0.6,
                    timeframe: '2-3 days',
                    description: `"${goal.name}" has ${goal.totalSessionsCompleted} sessions but no recent activity (${Math.round(daysSinceUpdate)} days stale).`,
                })
            }
        }
    })

    return predictions
}

function predictStreakLoss(goals: Goal[]): Prediction[] {
    const predictions: Prediction[] = []
    const now = new Date()

    goals.filter(g => g.status === 'ACTIVE' && g.totalSessionsCompleted >= 3).forEach(goal => {
        const daysSinceUpdate = (now.getTime() - new Date(goal.updatedAt).getTime()) / (1000 * 60 * 60 * 24)

        if (daysSinceUpdate >= 3) {
            predictions.push({
                type: 'streak-loss',
                target: goal.name,
                probability: 0.7,
                timeframe: 'This week',
                description: `"${goal.name}" hasn't been updated in ${Math.round(daysSinceUpdate)} days. Activity is declining.`,
            })
        } else if (daysSinceUpdate >= 1) {
            predictions.push({
                type: 'streak-loss',
                target: goal.name,
                probability: 0.4,
                timeframe: 'Tomorrow',
                description: `"${goal.name}" was last updated ${Math.round(daysSinceUpdate)} day(s) ago. Keep the momentum going.`,
            })
        }
    })

    return predictions
}

function detectBurnoutRisk(sessions: FocusSession[], checkIns: DailyCheckIn[]): Prediction[] {
    const predictions: Prediction[] = []

    if (sessions.length < 20 || checkIns.length < 14) return predictions

    const now = new Date()
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)

    const recentSessions = sessions.filter(s => new Date(s.completedAt) >= twoWeeksAgo)
    const recentCheckIns = checkIns.filter(c => new Date(c.date) >= twoWeeksAgo)

    const week1 = recentSessions.filter(s => new Date(s.completedAt) < new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000))
    const week2 = recentSessions.filter(s => new Date(s.completedAt) >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000))

    const week1Avg = week1.reduce((sum, s) => sum + s.duration, 0) / Math.max(1, week1.length)
    const week2Avg = week2.reduce((sum, s) => sum + s.duration, 0) / Math.max(1, week2.length)

    const completionRate = recentCheckIns.filter(c => c.completed).length / recentCheckIns.length

    if (week2Avg > week1Avg * 1.5 && completionRate < 0.5) {
        predictions.push({
            type: 'burnout',
            target: 'All goals',
            probability: 0.7,
            timeframe: 'This week',
            description: 'Longer sessions with lower completion rates may indicate diminishing returns. Consider taking a recovery day.',
        })
    }

    const avgDailySessions = recentSessions.length / 14
    if (avgDailySessions > 5) {
        predictions.push({
            type: 'burnout',
            target: 'Workload',
            probability: 0.6,
            timeframe: 'Ongoing',
            description: `You're averaging ${Math.round(avgDailySessions * 7)} sessions per week. This pace may not be sustainable.`,
        })
    }

    return predictions
}

function predictWeeklyCompletion(sessions: FocusSession[], goals: Goal[]): Prediction[] {
    const predictions: Prediction[] = []

    const now = new Date()
    const weekStart = new Date(now.getTime() - now.getDay() * 24 * 60 * 60 * 1000)
    const weekSessions = sessions.filter(s => new Date(s.completedAt) >= weekStart)

    if (weekSessions.length === 0) {
        predictions.push({
            type: 'completion',
            target: 'This week',
            probability: 0.3,
            timeframe: 'This week',
            description: 'No sessions completed yet this week. Start today to build momentum!',
        })
        return predictions
    }

    const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000)
    const daysPassed = (now.getTime() - weekStart.getTime()) / (1000 * 60 * 60 * 24)
    const daysRemaining = 7 - daysPassed

    const sessionsPerDay = weekSessions.length / Math.max(1, daysPassed)
    const projectedSessions = weekSessions.length + (sessionsPerDay * daysRemaining)

    const historicalAvg = sessions.length / Math.max(1, Math.floor(sessions.length / 30))
    const projectedVsHistorical = projectedSessions / (historicalAvg * 7)

    predictions.push({
        type: 'completion',
        target: 'Weekly goal',
        probability: Math.min(Math.max(projectedVsHistorical, 0.2), 0.95),
        timeframe: 'This week',
        description: projectedVsHistorical >= 1
            ? `On track! Projected ${Math.round(projectedSessions)} sessions this week (avg: ${Math.round(historicalAvg * 7)}).`
            : `Behind pace. ${Math.round(projectedSessions)} projected vs ${Math.round(historicalAvg * 7)} average. Push harder!`,
    })

    return predictions
}

function generateSchedulingSuggestions(sessions: FocusSession[]): Suggestion[] {
    const suggestions: Suggestion[] = []

    if (sessions.length < 5) {
        suggestions.push({
            category: 'scheduling',
            title: 'Build your baseline',
            description: 'Complete more focus sessions to unlock personalized scheduling suggestions.',
            priority: 5,
        })
        return suggestions
    }

    const hourData: Record<number, number> = {}
    sessions.forEach(s => {
        const hour = new Date(s.completedAt).getHours()
        hourData[hour] = (hourData[hour] || 0) + 1
    })

    const peakHour = Object.entries(hourData).sort(([, a], [, b]) => b - a)[0]

    if (peakHour) {
        const hour = parseInt(peakHour[0])
        const startHour = Math.max(0, hour - 1)
        const endHour = Math.min(23, hour + 2)

        suggestions.push({
            category: 'scheduling',
            title: `Schedule deep work at ${formatHour(hour)}`,
            description: `This is when you're most productive. Block ${formatHour(startHour)}-${formatHour(endHour)} for important tasks.`,
            priority: 1,
            actionLabel: 'Update schedule',
        })
    }

    return suggestions
}

function generateRecoverySuggestions(sessions: FocusSession[], checkIns: DailyCheckIn[]): Suggestion[] {
    const suggestions: Suggestion[] = []

    const now = new Date()
    const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    const recentSessions = sessions.filter(s => new Date(s.completedAt) >= lastWeek)
    const recentCheckIns = checkIns.filter(c => new Date(c.date) >= lastWeek)

    if (recentSessions.length > 30) {
        suggestions.push({
            category: 'recovery',
            title: 'Consider a rest day',
            description: `${recentSessions.length} sessions in the past week. A recovery day can improve long-term productivity.`,
            priority: 2,
        })
    }

    if (recentCheckIns.length > 0) {
        const completionRate = recentCheckIns.filter(c => c.completed).length / recentCheckIns.length
        if (completionRate < 0.5) {
            suggestions.push({
                category: 'recovery',
                title: 'Lower the bar temporarily',
                description: 'Your completion rate is low. Consider setting smaller, achievable goals to rebuild momentum.',
                priority: 1,
            })
        }
    }

    return suggestions
}

function generateFocusSuggestions(sessions: FocusSession[]): Suggestion[] {
    const suggestions: Suggestion[] = []

    if (sessions.length < 3) return suggestions

    const avgDuration = sessions.reduce((sum, s) => sum + s.duration, 0) / sessions.length

    if (avgDuration < 20) {
        suggestions.push({
            category: 'focus',
            title: 'Try 25-minute sprints',
            description: 'Your sessions are short. Use the Pomodoro technique: 25 min focus, 5 min break.',
            priority: 2,
        })
    } else if (avgDuration > 60) {
        suggestions.push({
            category: 'focus',
            title: 'Add breaks to long sessions',
            description: 'You work for long stretches. Try breaking after 50 min with a 10-min break.',
            priority: 2,
        })
    }

    return suggestions
}

function generateHabitSuggestions(goals: Goal[]): Suggestion[] {
    const suggestions: Suggestion[] = []

    const activeGoals = goals.filter(g => g.status === 'ACTIVE')

    if (activeGoals.length < 3) {
        suggestions.push({
            category: 'habit',
            title: 'Add more habits',
            description: 'Building multiple small habits creates compound growth. Start with 2-3 daily habits.',
            priority: 3,
        })
    }

    const noSessions = activeGoals.filter(g => g.totalSessionsCompleted === 0)
    if (noSessions.length > 2) {
        suggestions.push({
            category: 'habit',
            title: 'Start small to build momentum',
            description: `${noSessions.length} goals have no sessions yet. Choose ONE to focus on for 3 days to build momentum.`,
            priority: 1,
        })
    }

    const languageGoals = activeGoals.filter(g => g.type === 'LANGUAGE')
    if (languageGoals.length > 0) {
        suggestions.push({
            category: 'habit',
            title: 'Language learning tip',
            description: 'For language goals, try "input before output" - read/listen before speaking/writing.',
            priority: 3,
        })
    }

    return suggestions
}

function calculateGoalHealthScores(goals: Goal[], sessions: FocusSession[], checkIns: DailyCheckIn[]): HealthScore[] {
    const scores: HealthScore[] = []

    const now = new Date()

    goals.filter(g => g.status === 'ACTIVE').forEach(goal => {
        const factors: HealthScore['factors'] = []
        let totalScore = 60

        // Activity level — based on session count
        if (goal.totalSessionsCompleted >= 20) {
            factors.push({ name: 'Very active', impact: 15, description: `${goal.totalSessionsCompleted} sessions completed` })
            totalScore += 15
        } else if (goal.totalSessionsCompleted >= 8) {
            factors.push({ name: 'Active', impact: 10, description: `${goal.totalSessionsCompleted} sessions completed` })
            totalScore += 10
        } else if (goal.totalSessionsCompleted >= 1) {
            factors.push({ name: 'Getting started', impact: 0, description: `${goal.totalSessionsCompleted} sessions completed` })
        } else {
            factors.push({ name: 'No sessions yet', impact: -15, description: 'Complete your first focus session to start building momentum' })
            totalScore -= 15
        }

        // Recency — based on updatedAt
        const daysSinceUpdate = (now.getTime() - new Date(goal.updatedAt).getTime()) / (1000 * 60 * 60 * 24)
        if (daysSinceUpdate <= 2) {
            factors.push({ name: 'Recently active', impact: 10, description: 'Worked on within 2 days' })
            totalScore += 10
        } else if (daysSinceUpdate <= 5) {
            factors.push({ name: 'Needs attention', impact: -10, description: `Last updated ${Math.round(daysSinceUpdate)} days ago` })
            totalScore -= 10
        } else if (daysSinceUpdate <= 14) {
            factors.push({ name: 'Stale', impact: -25, description: `Last updated ${Math.round(daysSinceUpdate)} days ago` })
            totalScore -= 25
        } else {
            factors.push({ name: 'Dormant', impact: -40, description: `No activity for ${Math.round(daysSinceUpdate)} days` })
            totalScore -= 40
        }

        // Time investment — based on totalMinutes
        if (goal.totalMinutes >= 600) {
            factors.push({ name: 'Deep investment', impact: 10, description: `${Math.round(goal.totalMinutes / 60)}h+ spent` })
            totalScore += 10
        } else if (goal.totalMinutes >= 120) {
            factors.push({ name: 'Building up', impact: 5, description: `${Math.round(goal.totalMinutes / 60)}h spent` })
            totalScore += 5
        }

        // Progress — based on progressValue
        if (goal.progressValue >= 75) {
            factors.push({ name: 'Near completion', impact: 15, description: `${Math.round(goal.progressValue)}% progress` })
            totalScore += 15
        } else if (goal.progressValue >= 25) {
            factors.push({ name: 'Making progress', impact: 5, description: `${Math.round(goal.progressValue)}% progress` })
            totalScore += 5
        } else if (goal.progressValue > 0) {
            factors.push({ name: 'Early stages', impact: 0, description: `${Math.round(goal.progressValue)}% progress` })
        }

        // Deadline
        if (goal.deadline) {
            const daysUntil = (new Date(goal.deadline).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
            if (daysUntil < 0) {
                factors.push({ name: 'Overdue', impact: -40, description: 'Deadline has passed' })
                totalScore -= 40
            } else if (daysUntil < 7) {
                factors.push({ name: 'Urgent deadline', impact: -20, description: `${Math.round(daysUntil)} days left` })
                totalScore -= 20
            } else if (daysUntil < 30) {
                factors.push({ name: 'Approaching deadline', impact: -5, description: `${Math.round(daysUntil)} days left` })
                totalScore -= 5
            }
        }

        if (goal.type === 'COURSE') {
            factors.push({ name: 'Course material', impact: 10, description: 'Structured learning path' })
            totalScore += 10
        }

        totalScore = Math.max(0, Math.min(100, totalScore))

        let recommendation: string
        if (totalScore >= 80) {
            recommendation = 'This goal is thriving. Keep up the great work!'
        } else if (totalScore >= 50) {
            recommendation = 'This goal needs more attention. Try working on it today.'
        } else {
            recommendation = 'This goal is at risk. Consider breaking it into smaller steps or taking a break.'
        }

        scores.push({
            goalId: goal.id,
            goalName: goal.name,
            score: totalScore,
            factors,
            recommendation,
        })
    })

    return scores
}

// Mood-based analysis functions
function analyzeMoodPatterns(moods: MoodEntry[]): Insight[] {
    const insights: Insight[] = []
    
    if (moods.length < 3) return insights

    const avgMood = moods.reduce((sum, m) => sum + m.mood, 0) / moods.length
    const confidence = Math.min(moods.length / 14, 1)

    // Overall mood insight
    let moodLabel: string
    let moodEmoji: string
    if (avgMood >= 4.5) {
        moodLabel = 'High mood'
        moodEmoji = '🌟'
    } else if (avgMood >= 3.5) {
        moodLabel = 'Good'
        moodEmoji = '😊'
    } else if (avgMood >= 2.5) {
        moodLabel = 'Okay'
        moodEmoji = '😐'
    } else if (avgMood >= 1.5) {
        moodLabel = 'Low'
        moodEmoji = '😔'
    } else {
        moodLabel = 'Difficult'
        moodEmoji = '😢'
    }

    insights.push({
        type: 'trend',
        title: `Average mood: ${moodLabel}`,
        description: `Based on ${moods.length} entries, your average mood is ${avgMood.toFixed(1)}/5. ${moodEmoji}`,
        icon: moodEmoji,
        confidence,
    })

    // Mood trend (comparing recent to older)
    const sortedMoods = [...moods].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    const midPoint = Math.floor(sortedMoods.length / 2)
    const olderMoods = sortedMoods.slice(0, midPoint)
    const recentMoods = sortedMoods.slice(midPoint)

    if (olderMoods.length > 0 && recentMoods.length > 0) {
        const olderAvg = olderMoods.reduce((sum, m) => sum + m.mood, 0) / olderMoods.length
        const recentAvg = recentMoods.reduce((sum, m) => sum + m.mood, 0) / recentMoods.length
        const trend = recentAvg - olderAvg

        if (Math.abs(trend) > 0.3) {
            insights.push({
                type: 'trend',
                title: trend > 0 ? 'Mood improving 📈' : 'Mood declining 📉',
                description: trend > 0 
                    ? `Your mood has improved by ${trend.toFixed(1)} points recently. Keep it up!`
                    : `Your mood has dropped by ${Math.abs(trend).toFixed(1)} points. Consider taking a break.`,
                icon: trend > 0 ? '📈' : '📉',
                confidence: Math.min(recentMoods.length / 7, 1) * 0.8,
            })
        }
    }

    // Energy level insights
    const withEnergy = moods.filter(m => m.energyLevel !== null)
    if (withEnergy.length > 3) {
        const avgEnergy = withEnergy.reduce((sum, m) => sum + (m.energyLevel || 0), 0) / withEnergy.length
        
        if (avgEnergy >= 4) {
            insights.push({
                type: 'achievement',
                title: 'High energy days! ⚡',
                description: `Your average energy level is ${avgEnergy.toFixed(1)}/5. Great vitality!`,
                icon: '⚡',
                confidence: Math.min(withEnergy.length / 10, 1),
            })
        } else if (avgEnergy < 2.5) {
            insights.push({
                type: 'warning',
                title: 'Low energy detected',
                description: `Your average energy level is ${avgEnergy.toFixed(1)}/5. Consider more rest or exercise.`,
                icon: '🔋',
                confidence: Math.min(withEnergy.length / 10, 1),
            })
        }
    }

    return insights
}

function predictMoodBasedPerformance(moods: MoodEntry[], sessions: FocusSession[]): Prediction[] {
    const predictions: Prediction[] = []
    
    if (moods.length < 5) return predictions

    // Correlate mood with session completion
    const moodByDate: Record<string, number> = {}
    moods.forEach(m => {
        const dateKey = m.date.split('T')[0]
        moodByDate[dateKey] = m.mood
    })

    const recentAvgMood = moods.slice(0, 7).reduce((sum, m) => sum + m.mood, 0) / Math.min(moods.slice(0, 7).length, 7)

    // Predict performance based on mood
    if (recentAvgMood < 2.5) {
        predictions.push({
            type: 'failure',
            target: 'Productivity this week',
            probability: 0.7,
            timeframe: 'next 7 days',
            description: 'Low mood may affect your focus. Consider lighter tasks or self-care.',
        })
    } else if (recentAvgMood >= 4) {
        predictions.push({
            type: 'success',
            target: 'Productivity this week',
            probability: 0.8,
            timeframe: 'next 7 days',
            description: 'High mood correlates with productive days. Strike while the iron is hot!',
        })
    }

    return predictions
}

function generateMoodBasedSuggestions(moods: MoodEntry[]): Suggestion[] {
    const suggestions: Suggestion[] = []
    
    const avgMood = moods.reduce((sum, m) => sum + m.mood, 0) / moods.length

    if (avgMood < 3) {
        suggestions.push({
            category: 'recovery',
            title: 'Mood boost needed',
            description: 'Your mood has been low. Try activities you enjoy, connect with friends, or take a mental health day.',
            priority: 9,
            actionLabel: 'Take it easy',
        })
    }

    // Check for patterns in low mood days
    const lowMoodDays = moods.filter(m => m.mood <= 2)
    if (lowMoodDays.length > 2) {
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
        const dayCounts: Record<number, number> = {}
        lowMoodDays.forEach(m => {
            const day = new Date(m.date).getDay()
            dayCounts[day] = (dayCounts[day] || 0) + 1
        })
        
        const problemDay = Object.entries(dayCounts).sort((a, b) => b[1] - a[1])[0]
        if (problemDay && problemDay[1] >= 2) {
            suggestions.push({
                category: 'scheduling',
                title: `${dayNames[parseInt(problemDay[0])]}s are tough`,
                description: `You often feel low on ${dayNames[parseInt(problemDay[0])]}s. Consider lighter tasks or special self-care on these days.`,
                priority: 6,
            })
        }
    }

    return suggestions
}

function formatHour(hour: number): string {
    const suffix = hour >= 12 ? 'PM' : 'AM'
    const h = hour % 12 || 12
    return `${h}:00 ${suffix}`
}

function getTimeIcon(hour: number): string {
    if (hour >= 5 && hour < 8) return '🌅'
    if (hour >= 8 && hour < 12) return '☀️'
    if (hour >= 12 && hour < 14) return '🌞'
    if (hour >= 14 && hour < 18) return '🌤️'
    if (hour >= 18 && hour < 21) return '🌆'
    return '🌙'
}

function calculateVariance(values: number[], mean: number): number {
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2))
    return squaredDiffs.reduce((sum, v) => sum + v, 0) / values.length
}
