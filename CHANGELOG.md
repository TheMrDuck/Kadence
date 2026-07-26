# Changelog

All notable changes to Kadence will be documented in this file.

## [1.2.0] - 2026-07-25

### Fixed
- **NaN streak in analytics** — Best Streak now fetches from `/api/daily-streak` instead of using removed `currentStreak` field
- **Recent Focus Sessions data mismatch** — Analytics now reads from API instead of stale localStorage
- **AI Insights false "Lower the bar"** — Fixed field name mismatch (`checked` → `completed`) that caused completion rate to always be 0
- **Mood selector not collapsing** — Mood selector now collapses immediately after selection, re-expands on new day
- **Goal auto-complete premature** — Fixed `progressValue` calculation using `targetValue` instead of `estimatedMinutes` for time-based goals

### Added
- **Focus sessions sync to analytics** — Block completion via time picker now creates a `FocusSession` record, so Focus Time stats, Focus Time by Goal, and Recent Sessions all reflect manual block completions
- **Auto-create blocks from focus timer** — Focus sessions without a linked block now auto-create a `SECONDARY` block for today, keeping the planner in sync
- **Streak tracking for all focus work** — Both block completions and standalone focus sessions now call `recordDailyCompletion` for streak tracking
- **Session management** — View and revoke active sessions from Settings → Sessions & Security
- **Data export** — Export goals, sessions, habits, and todos as JSON or CSV from Settings
- **Changelog page** — In-app version history so users can see what's new

### Changed
- "Goal Streaks" chart renamed to "Goal Sessions" (uses `totalSessionsCompleted`)

## [1.1.0] - 2026-07-20

### Added
- **Role-based labels** — Student/Professional/Freelancer/Hobbyist roles with dynamic section labels
- **Weekly planner** — Adaptive budget-based planning with `activeDays` and rest days
- **Multi-user authentication** — JWT-based auth with profile management
- **Notification system** — Real-time polling with 5 notification types
- **Social features** — Friends, user search, activity discovery
- **Advanced analytics** — Win rates, scores, trends, per-section time range filters
- **Tier achievements** — Bronze/Silver/Gold/Platinum with 12+ achievement types

### Changed
- Rebranded from "Learning OS" to "Kadence"
- Fonts: Instrument Serif (headlines), DM Sans (body), JetBrains Mono (labels)
- Dark mode colors: background `#0d0d0c`, surface `#1b1c1a`, primary `#6063ee`

### Removed
- Gamification system (Quests, XP, levels, achievements) — 1,489 lines removed

## [1.0.0] - 2026-07-01

### Added
- Initial release as "Learning OS"
- Goal tracking with progress types (Percentage, Artifacts, Completion)
- Focus timer with Pomodoro support
- Daily check-in with mood tracking
- Habit tracker
- Todo list
- Basic analytics dashboard
- Weekly plan visualization
- Two-user collaboration system
- PostgreSQL database with Prisma ORM
- Next.js 16 + React + TypeScript + Tailwind CSS
