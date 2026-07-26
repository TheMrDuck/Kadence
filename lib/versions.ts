export interface ChangelogEntry {
    version: string
    date: string
    title?: string
    changes: {
        type: 'added' | 'fixed' | 'changed' | 'removed'
        description: string
    }[]
}

export const CURRENT_VERSION = '1.2.0'

export const changelog: ChangelogEntry[] = [
    {
        version: '1.2.0',
        date: '2026-07-25',
        title: 'Analytics & Sync Fixes',
        changes: [
            { type: 'fixed', description: 'NaN streak in analytics — Best Streak now fetches from the streak API' },
            { type: 'fixed', description: 'Recent Focus Sessions now reads from the database instead of stale localStorage' },
            { type: 'fixed', description: 'AI Insights no longer shows false "Lower the bar" warning' },
            { type: 'fixed', description: 'Mood selector collapses after selection, re-expands on new day' },
            { type: 'fixed', description: 'Goal auto-complete no longer triggers prematurely for time-based goals' },
            { type: 'added', description: 'Block completions now appear in Focus Time analytics' },
            { type: 'added', description: 'Focus sessions auto-create planner blocks when no block exists' },
            { type: 'added', description: 'All focus work now counts toward daily streaks' },
            { type: 'added', description: 'Session management — view and revoke active sessions' },
            { type: 'added', description: 'Data export — download goals, sessions, habits, and todos' },
            { type: 'added', description: 'In-app changelog so you can see what\'s new' },
            { type: 'changed', description: '"Goal Streaks" chart renamed to "Goal Sessions"' },
        ],
    },
    {
        version: '1.1.0',
        date: '2026-07-20',
        title: 'Multi-User & Smart Planning',
        changes: [
            { type: 'added', description: 'Role-based labels — Student, Professional, Freelancer, Hobbyist' },
            { type: 'added', description: 'Adaptive weekly planner with budget-based scheduling' },
            { type: 'added', description: 'Multi-user authentication with JWT' },
            { type: 'added', description: 'Real-time notification system' },
            { type: 'added', description: 'Social features — friends, user search, activity feed' },
            { type: 'added', description: 'Advanced analytics with per-section time filters' },
            { type: 'added', description: 'Tier achievements — Bronze, Silver, Gold, Platinum' },
            { type: 'changed', description: 'Rebranded from "Learning OS" to "Kadence"' },
            { type: 'removed', description: 'Gamification system (Quests, XP, levels) — streamlined for focus' },
        ],
    },
    {
        version: '1.0.0',
        date: '2026-07-01',
        title: 'Initial Release',
        changes: [
            { type: 'added', description: 'Goal tracking with multiple progress types' },
            { type: 'added', description: 'Focus timer with Pomodoro support' },
            { type: 'added', description: 'Daily check-in with mood tracking' },
            { type: 'added', description: 'Habit tracker and todo list' },
            { type: 'added', description: 'Analytics dashboard' },
            { type: 'added', description: 'Weekly plan visualization' },
            { type: 'added', description: 'Two-user collaboration system' },
        ],
    },
]
