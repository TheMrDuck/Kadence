export interface ChangelogEntry {
    version: string
    date: string
    title?: string
    changes: {
        type: 'added' | 'fixed' | 'changed' | 'removed'
        description: string
    }[]
}

export const CURRENT_VERSION = '1.11.1'

export const changelog: ChangelogEntry[] = [
    {
        version: '1.11.1',
        date: '2026-08-14',
        title: 'Journal Bug Fixes',
        changes: [
            { type: 'fixed', description: 'Fixed passive event listener warning — canvas wheel listener now attached imperatively with { passive: false } so preventDefault() works' },
            { type: 'fixed', description: 'Fixed duplicate font loading — removed redundant @import url() from globals.css that loaded same fonts as next/font/google' },
            { type: 'fixed', description: 'Fixed localStorage pan Y coordinate saving to wrong key (was using PAN_KEY for both X and Y)' },
            { type: 'fixed', description: 'Fixed VercelBlobStorage.get() to use @vercel/blob get() API instead of raw fetch' },
            { type: 'fixed', description: 'Added error logging to image upload endpoint for debugging 500 errors' },
        ],
    },
    {
        version: '1.11.0',
        date: '2026-08-14',
        title: 'Local-First Focus Timer',
        changes: [
            { type: 'changed', description: 'Focus timer refactored to local-first architecture — browser is source of truth for live timer state' },
            { type: 'changed', description: 'Timer elapsed time now derived from timestamps (Date.now() - startedAt) instead of setInterval decrement — accurate across tab switches, background tabs, and laptop sleep' },
            { type: 'changed', description: 'Consolidated 8 scattered localStorage keys into single kadence_focus_session JSON with versioned structure' },
            { type: 'added', description: 'Sync queue with exponential backoff retry (5 attempts, 2s-60s) for failed session saves' },
            { type: 'added', description: 'Idempotent session creation via clientId — retries cannot create duplicate records' },
            { type: 'added', description: 'Legacy localStorage migration — old 8-key format auto-converted to new structure' },
            { type: 'fixed', description: 'UniversalFocusTimer no longer silently loses sessions on API failure (was catch {} with no retry)' },
            { type: 'removed', description: 'Removed server heartbeat pings (/api/health every 3min) that consumed unnecessary compute resources' },
            { type: 'removed', description: 'Removed dead TimerContext (132 lines, never imported)' },
        ],
    },
    {
        version: '1.10.4',
        date: '2026-08-10',
        title: 'Free-Form Canvas — Visibility Fix & Smart Suggestions',
        changes: [
            { type: 'fixed', description: 'Sections invisible after Done — animate-fade-in-up opacity:0 persisted when animation was disabled in canvas' },
            { type: 'fixed', description: 'Smart Suggestions is now a draggable journal section inside the canvas (wrapped in SectionWrapper)' },
            { type: 'fixed', description: 'Canvas height recalculates on mount and resize — eliminates empty space in normal mode' },
            { type: 'changed', description: 'Default section positions rebalanced for two-column journal layout' },
        ],
    },
    {
        version: '1.10.3',
        date: '2026-08-10',
        title: 'Free-Form Canvas — Smart Suggestions Integration & Height Fix',
        changes: [
            { type: 'fixed', description: 'Smart Suggestions is now a proper draggable journal section inside the canvas (wrapped in SectionWrapper with persisted position)' },
            { type: 'fixed', description: 'Canvas height recalculates on mount and window resize — eliminates massive empty space in normal mode' },
            { type: 'fixed', description: 'Removed circular dependency in recalcCanvasHeight — always persists correct height' },
            { type: 'changed', description: 'Default section positions rebalanced for better two-column journal spacing' },
        ],
    },
    {
        version: '1.10.2',
        date: '2026-08-09',
        title: 'Free-Form Canvas — Layout Persistence & Full Width',
        changes: [
            { type: 'fixed', description: 'Clicking Done no longer reverts to old two-column grid — canvas always renders, positions persist across edit/view modes' },
            { type: 'fixed', description: 'Canvas now fills all available workspace width next to sidebar — removed page-inner max-width constraint on home page' },
        ],
    },
    {
        version: '1.10.1',
        date: '2026-08-09',
        title: 'Free-Form Journal Canvas — Bug Fixes',
        changes: [
            { type: 'fixed', description: 'Journal canvas edit mode now activates — fixed useOrder() called inside onClick handler (violated Rules of Hooks)' },
            { type: 'fixed', description: 'Timer drag persistence — position now correctly saved on pointerup instead of drag start' },
            { type: 'fixed', description: 'MoodSelector allows multiple entries per day' },
        ],
    },
    {
        version: '1.10.0',
        date: '2026-08-08',
        title: 'UX Improvements — Mood, Nudges & Day Detail',
        changes: [
            { type: 'added', description: 'Compact mood tracker on Today page — quick 1-5 star rating inline' },
            { type: 'added', description: 'Subtask completion nudge — "Almost there! Mark as complete" when most subtasks are checked' },
            { type: 'added', description: 'Day detail panel on Weekly page — click a day name to see mood + focus sessions for that day' },
            { type: 'added', description: 'VelocityInsights moved to Weekly page for per-goal breakdown context' },
            { type: 'fixed', description: 'Mood keyboard shortcuts (1-5) now work — dispatch event to MoodSelector' },
        ],
    },
    {
        version: '1.9.2',
        date: '2026-08-07',
        title: 'Completion Modal Fix & Duplicate Session Prevention',
        changes: [
            { type: 'fixed', description: 'Done button in completion modal restyled — verdigris green with clean rounded corners instead of muddy primary color' },
            { type: 'fixed', description: 'Marking a block as complete no longer creates duplicate focus sessions — now checks for existing sessions by goal+date, not just block ID' },
        ],
    },
    {
        version: '1.9.1',
        date: '2026-08-07',
        title: 'Health Score Baseline Fix',
        changes: [
            { type: 'fixed', description: 'AI Health scores now start at 60 baseline instead of 100 — goals show meaningful variation based on activity, recency, and progress' },
        ],
    },
    {
        version: '1.9.0',
        date: '2026-08-07',
        title: 'Static Block Handling & AI Health Fix',
        changes: [
            { type: 'fixed', description: 'AI Insights Health tab now uses actual goal data (sessions, updatedAt, progressValue) instead of stale fields — goals now show varied, accurate health scores' },
            { type: 'fixed', description: 'RescheduleSuggestions Apply button now actually modifies blocks — reduce/increase time via PATCH, move to lighter day via PUT' },
            { type: 'fixed', description: 'SmartRescheduler dismiss now marks blocks as skipped (isSkipped: true) instead of falsely marking them completed' },
            { type: 'added', description: 'Static goal blocks can no longer be dragged to other days — shown with a lock icon and disabled drag handle' },
            { type: 'added', description: 'Smart suggestion to convert static goals to dynamic when consistently missed (3+ skips in 3 weeks)' },
        ],
    },
    {
        version: '1.8.0',
        date: '2026-08-06',
        title: 'Weekly Planner Redesign & Sticky Note Toasts',
        changes: [
            { type: 'changed', description: 'Weekly planner redesigned from 7-column grid to horizontal row layout — each day is a full-width row with day header on left and tasks flowing horizontally' },
            { type: 'changed', description: 'Task blocks redesigned as compact inline pills with full names visible, drag handle, time, and action buttons' },
            { type: 'changed', description: 'Toast notifications restyled as sticky notes — wheat/sage/blush/sky/lavender backgrounds, washi tape on top, paper shadow, slight rotation' },
            { type: 'changed', description: 'Cognitive load barometer moved to day header with horizontal tooltip' },
        ],
    },
    {
        version: '1.7.4',
        date: '2026-08-06',
        title: 'Break Timer Persistence Fix',
        changes: [
            { type: 'fixed', description: 'Break timer no longer gets stuck when it finishes while user is on another page — auto-clears stale break state on return' },
        ],
    },
    {
        version: '1.7.3',
        date: '2026-08-06',
        title: 'Weekly Planner Sticky Notes & Task Names',
        changes: [
            { type: 'fixed', description: 'Task names in weekly plan no longer truncate — removed truncate class so full names are visible' },
            { type: 'changed', description: 'Weekly stats cards (Completion Rate, Tasks Done, Time Spent, Planned) restyled as sticky notes with washi tape' },
        ],
    },
    {
        version: '1.7.2',
        date: '2026-08-06',
        title: 'Satellite Goals Layout Fix',
        changes: [
            { type: 'fixed', description: 'Satellite goals grid reduced from 3 columns to 2 on large screens — cards are now wide enough for content' },
            { type: 'fixed', description: 'Goal action buttons (Edit, Complete, Archive, Share) now wrap instead of overflowing on narrow cards' },
        ],
    },
    {
        version: '1.7.1',
        date: '2026-08-06',
        title: 'Hardcoded Color Cleanup',
        changes: [
            { type: 'fixed', description: 'GoalCard migrated from hardcoded blue/purple HSL to semantic tokens (bg-card, border-l-primary, border-l-verdigris)' },
            { type: 'fixed', description: 'GoalForm SATELLITE type selection uses verdigris instead of hardcoded purple' },
            { type: 'fixed', description: 'Toast info accent uses sienna instead of hardcoded blue' },
            { type: 'fixed', description: 'DecisionForm, SubmissionForm, SmartRescheduler, AIInsights, QuickAddFloatingBar, DailyStreakCard all migrated to semantic color tokens' },
            { type: 'changed', description: 'Zero hardcoded Tailwind color utilities remain in any component' },
        ],
    },
    {
        version: '1.7.0',
        date: '2026-08-06',
        title: 'Design System & Launch Polish',
        changes: [
            { type: 'added', description: 'Command palette (Ctrl+K) — search goals, tasks, habits, and navigate across the app' },
            { type: 'added', description: 'SideNav "New Entry" button wired to QuickAddFloatingBar' },
            { type: 'added', description: 'Toast sticky-note theme — paper shadows, left accent borders, serif titles matching the journal aesthetic' },
            { type: 'changed', description: 'Full design system migration — 100% semantic tokens (text-primary, bg-card, border-border) across all components' },
            { type: 'changed', description: 'Typography standardized — all font-serif → font-display, font-sans → font-ui, zero hardcoded font families' },
            { type: 'changed', description: 'Dark mode fixed — all 5 collaboration pages and WeeklyPlanner now use bg-card/border-border instead of hardcoded bg-white' },
            { type: 'changed', description: 'Skip reasons expanded — 4 → 6 (Too hard, Tired, Got busy, Unexpected guests, Feeling unwell, Other with custom text)' },
            { type: 'changed', description: 'Time prompt validation — input errors shown inline, disabled button on invalid time' },
            { type: 'changed', description: 'WeeklyPlanner day colors and cognitive load barometer migrated to semantic CSS custom properties' },
            { type: 'fixed', description: 'Skip button now works on blocks with subtasks (removed hasSubGoals guard)' },
            { type: 'fixed', description: 'All colored buttons use text-*-foreground instead of text-white for proper contrast' },
            { type: 'fixed', description: 'Accessibility — toggle switches get role="switch" + aria-checked, form inputs get aria-label' },
        ],
    },
    {
        version: '1.6.0',
        date: '2026-08-04',
        title: 'UX Polish & Productivity Shortcuts',
        changes: [
            { type: 'added', description: 'Loading states (skeleton screens) for DayArc, DailyCheckIn, VelocityInsights, and RescheduleSuggestions' },
            { type: 'added', description: '"Complete All" button for habits — mark every habit done in one click' },
            { type: 'added', description: '"Complete All" button for todos — mark all active tasks done in one click' },
            { type: 'added', description: 'Keyboard shortcuts: 1-5 for mood, N for new todo, H for new habit' },
            { type: 'added', description: 'Shortcut hint bar at bottom-left showing available keys' },
        ],
    },
    {
        version: '1.5.3',
        date: '2026-08-03',
        title: 'Server Warmth During Focus Sessions',
        changes: [
            { type: 'fixed', description: 'Focus timer now pings server every 3 minutes to prevent cold starts during long sessions' },
        ],
    },
    {
        version: '1.5.2',
        date: '2026-08-03',
        title: 'Timer Pause Fix',
        changes: [
            { type: 'fixed', description: 'Focus timer no longer disappears when paused and navigating away — FocusTimerWrapper now checks for paused state in localStorage' },
        ],
    },
    {
        version: '1.5.1',
        date: '2026-08-03',
        title: 'Unplanned Session Weighting',
        changes: [
            { type: 'changed', description: 'Unplanned focus sessions (no daily block) now count at 50% weight for momentum and stagnation scoring' },
            { type: 'changed', description: 'Planner better distinguishes between planned priorities and spontaneous interest' },
        ],
    },
    {
        version: '1.5.0',
        date: '2026-08-03',
        title: 'Goal Progress Rework & Smart Planning',
        changes: [
            { type: 'changed', description: 'Goal progress bar replaced with total time invested (hours + minutes) + session count' },
            { type: 'added', description: 'Optional deadline field for goals — shows as badge, helps with planning' },
            { type: 'fixed', description: 'Focus timer no longer loses state when paused and navigating away — remaining time saved to localStorage' },
            { type: 'changed', description: 'Planner now learns your daily capacity from actual focus sessions (last 14 days, 80th percentile blend)' },
        ],
    },
    {
        version: '1.4.0',
        date: '2026-08-03',
        title: 'Analytics & Velocity Fixes',
        changes: [
            { type: 'fixed', description: 'Focus sessions now save with correct duration — timer sends completed: true, blocks route enforces minimum 1 minute' },
            { type: 'fixed', description: 'Subtasks auto-mark as completed when their parent block is completed' },
            { type: 'fixed', description: 'Block uncheck→recheck no longer creates duplicate FocusSessions' },
            { type: 'fixed', description: 'Productivity by Day chart now has a time filter (7d/30d/90d/6m/1y)' },
            { type: 'fixed', description: 'Weekly planner navigation stuck on old week — removed UTC timezone mismatch' },
            { type: 'fixed', description: 'Goals no longer show 100% from skipped blocks — skipped blocks no longer inflate totalMinutes or session count' },
            { type: 'fixed', description: 'Velocity "Faster than planned" now accounts for skipped blocks (0 actual time)' },
            { type: 'fixed', description: 'Week/Month filter on Goals & Velocity now actually re-fetches data' },
        ],
    },
    {
        version: '1.3.1',
        date: '2026-08-01',
        title: 'Security Hardening',
        changes: [
            { type: 'changed', description: 'Wired proxy.ts as Next.js middleware — DDoS protection, auth enforcement, security headers now active' },
            { type: 'fixed', description: 'IDOR in mood deletion — ownership check added before delete' },
            { type: 'fixed', description: 'Goals ownership null bypass — separate 404/403 responses in PATCH and DELETE' },
            { type: 'fixed', description: 'Health endpoint no longer leaks database error messages' },
            { type: 'fixed', description: 'Export endpoint uses field selection to avoid exposing internal DB columns' },
            { type: 'removed', description: 'Removed unused $executeRawUnsafe/$queryRawUnsafe from PrismaModule' },
            { type: 'changed', description: 'Settings endpoint validates role enum, pomodoro ranges, and day name arrays' },
            { type: 'changed', description: 'Habit titles capped at 200 chars, focus sessions capped at 480 min (8h)' },
            { type: 'added', description: 'Rate limiting on habits (10/min), focus-sessions (20/min), todos (20/min) POST endpoints' },
            { type: 'added', description: 'Dependabot configured for weekly grouped dependency updates' },
        ],
    },
    {
        version: '1.3.0',
        date: '2026-07-29',
        title: 'Mobile-First UI Redesign',
        changes: [
            { type: 'added', description: 'Mobile-first design system — compact cards, progress bars, stat pills, touch targets, bottom-sheet modals' },
            { type: 'added', description: 'Compact mobile header (48px) with glassmorphic blur' },
            { type: 'added', description: 'Redesigned bottom navigation with active indicator and rounded icons' },
            { type: 'added', description: 'FAB converted to bottom-sheet pattern with drag handle' },
            { type: 'added', description: 'Settings page uses accordion pattern on mobile for better navigation' },
            { type: 'changed', description: 'All pages redesigned for compact mobile-first layout while preserving desktop parchment aesthetic' },
            { type: 'changed', description: 'TodaysFocus blocks use compact cards with inline progress and checkbox touch targets' },
            { type: 'changed', description: 'DailyStreakCard flame SVG reduced to 40px for mobile, tighter heatmap' },
            { type: 'changed', description: 'Login, Forgot Password, Reset Password pages compact on mobile' },
            { type: 'changed', description: 'Changelog timeline uses compact dots on mobile' },
        ],
    },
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
        title: 'Kadence Rebrand & Smart Planning',
        changes: [
            { type: 'added', description: 'Adaptive weekly planner with budget-based, energy-aware scheduling' },
            { type: 'added', description: 'Role-based labels — Student, Professional, Freelancer, Hobbyist' },
            { type: 'added', description: 'Mood-aware planning — mood affects next week\'s schedule' },
            { type: 'added', description: 'Per-section time range filters in analytics (7d/30d/90d/6m/1y)' },
            { type: 'added', description: 'Skip block feedback with visual prefix and toast' },
            { type: 'changed', description: 'Rebranded from "Learning OS" to "Kadence"' },
            { type: 'changed', description: 'Mood is now the daily check-in — no separate check-in needed' },
            { type: 'removed', description: 'Gamification system (Quests, XP, levels, achievements) — streamlined for focus' },
        ],
    },
    {
        version: '1.0.0',
        date: '2026-01-30',
        title: 'Feature Complete',
        changes: [
            { type: 'added', description: 'Multi-user authentication with JWT and profiles' },
            { type: 'added', description: 'Focus timer with Pomodoro, ambient sounds, and cross-tab sync' },
            { type: 'added', description: 'Goal tracking with Percentage, Artifacts, and Completion types' },
            { type: 'added', description: 'Daily check-in with mood tracking and streak system' },
            { type: 'added', description: 'Habit tracker and todo list with drag-and-drop' },
            { type: 'added', description: 'Analytics dashboard with performance trends' },
            { type: 'added', description: 'Exam countdown feature' },
            { type: 'added', description: 'Server Components for improved performance' },
            { type: 'added', description: 'Mobile-responsive design with hamburger menu' },
            { type: 'added', description: 'Dark/light theme with system preference detection' },
        ],
    },
    {
        version: '0.2.0',
        date: '2026-01-07',
        title: 'Exam Countdown',
        changes: [
            { type: 'added', description: 'Exam countdown feature with full CRUD API' },
            { type: 'added', description: 'Dedicated exam countdown UI component' },
        ],
    },
    {
        version: '0.1.0',
        date: '2025-12-25',
        title: 'Initial Release',
        changes: [
            { type: 'added', description: 'Database schema and migrations (PostgreSQL + Prisma)' },
            { type: 'added', description: 'Basic project structure and deployment setup' },
            { type: 'added', description: 'Vercel deployment configuration' },
        ],
    },
]
