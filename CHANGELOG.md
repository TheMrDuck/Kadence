# Changelog

All notable changes to Kadence will be documented in this file.

## [1.23.0] - 2026-12-10

### Added
- The daily planner now uses a two-page journal spread with movable sections and shared Drawably pen-stroke card outlines.
- The weekly planner adds a clearer schedule, reflections, and planning-methodology layout across the notebook spread.

### Fixed
- Sign-in and other rate-limited routes continue with process-local throttling when Upstash is unreachable, instead of failing with an internal error.

## [1.22.0] - 2026-10-19

### Added
- Introduced the SVG logo suite and Cadence Arc brand identity.

## [1.21.0] - 2026-10-11

### Added
- BottomDock now includes Journal and Settings in a balanced 7-item mobile dock
- Tactile active:scale-95 press feedback on MoodSelector buttons

### Fixed
- CommandPalette now includes Journal navigation and fixes live search array unpacking
- Mobile touch visibility restored for actions in GoalCard, HabitSection, SortableTodoItem, and SubTasksSection
- Standardized badge typography across 43 components to prevent desktop font ballooning
- FocusTimer task selector styled identically to goal selector with semantic tokens
- DailyStreakCard completion badge motion updated to enter from scale 0.9 with opacity (Emil Kowalski motion principle)
- Expanded PrayerTimesSection refresh button to 44px minimum accessible tap target
- Decoupled touch target from dot indicator size in JournalNoteElement washi and pin pickers
- FirstRunToast dark mode contrast failure resolved with semantic theme tokens

### Changed
- Refined heading hierarchy in GoalManagement, AnalyticsDashboard, and TodoListSection to eliminate duplicate headers
- AnalyticsDashboard top stats reshaped to a balanced 3-column bento grid

## [1.12.7] - 2026-09-05

### Fixed
- Removed hardcoded VAPID fallback keys and guarded `webpush.setVapidDetails` so build succeeds without env vars
- Push API routes now return 503 when VAPID keys are not configured instead of crashing at module load

## [1.12.6] - 2026-09-05

### Fixed
- Added `@types/web-push` devDependency to resolve TS7016 errors in push API routes

## [1.12.5] - 2026-09-05

### Added
- Cookie consent banner with localStorage persistence and Accept/Decline actions
- Privacy Policy and Terms of Service pages at `/privacy` and `/terms`
- Legal links added to sidebar footer and login page footer

### Fixed
- Replaced `z-index: 9999` on draggable UniversalFocusTimer with `z-index: 60` to avoid eclipsing modals/command palette
- Removed exclamation-mark clichés from AI mood label and goal lifecycle celebration copy
- Rewrote transactional email copy in active voice: deletion, recovery, and submission messages
- Replaced cool green gradient on collaboration completion screen with warm sage semantic tokens
- Replaced cliché Sun/Moon theme toggle with custom quill-nib SVG metaphor
- Changed collaboration status badges from pill-shaped `rounded-full` to `rounded-lg`
- Replaced profile avatar circle with slightly rotated rounded-square for differentiation
- Removed generic "John Doe" placeholder from signup name input
- Leaderboard no longer exposes raw email addresses; top-3 spotlight and table rows show name only
- Fixed dynamic Tailwind class template literal in leaderboard scale transform by using inline style

## [1.12.4] - 2026-09-05

### Fixed
- WeeklyPlanner buttons replaced with `btn btn-primary`; cards replaced with `journal-card`; empty state uses `journal-card organic-card`
- WeeklyPlanner typography migrated to semantic type classes: `type-headline`, `type-caption`, `type-label`, `type-label-sm`
- Undefined note variants removed: `note-blush`, `note-lavender`, `note-sky`, `note-cream`, `note-orange` replaced with `note-wheat`, `note-rose` in sticky notes and stats cards
- TodaysFocus modal and completion banner migrated to `journal-card paper-grain` and `journal-card`
- FocusTimer buttons migrated to `btn btn-primary`, `btn btn-danger`, `btn btn-secondary`, `btn btn-icon`; timer display uses `type-display`
- FocusTimer activity card and settings panel migrated to `journal-card`
- GoalCard hover state relies on `journal-card` CSS hover instead of generic shadow/translate utilities
- SectionWrapper sticky color palette restricted to 3 defined variants: wheat, sage, rose

## [1.12.3] - 2026-09-05

### Added
- New "Goal completed" skip reason for remaining planned blocks after early goal completion

### Fixed
- Goal-completed skips are now excluded from velocity skip counts and smart-rescheduler suggestions
- CI workflows updated from actions/checkout@v4 and actions/setup-node@v4 to v5 to resolve Node.js 20 deprecation warnings
- Escaped apostrophe in app/not-found.tsx to satisfy lint/security rules

## [1.12.2] - 2026-09-04

### Fixed
- iOS Safari viewport jump in journal editor — `100vh` → `100dvh` (dynamic viewport height survives address-bar collapse)
- Modal scrims were pure black (`bg-black/50`) — replaced with warm ink-tinted `--scrim` token matching the parchment palette (19 backdrops)

### Added
- Branded 404 page (`app/not-found.tsx`) — "This page was never written" with return-home affordance
- OpenGraph/Twitter card image metadata — link previews no longer blank

## [1.12.1] - 2026-09-03

### Fixed
- Duplicate FocusSession records — root cause: `clientId` idempotency check was a race-prone "check-then-insert" with no DB unique constraint. Added `@@unique([userId, clientId])` to schema, extended idempotency window from 5 minutes to permanent, and server now returns the existing session on P2002 conflicts instead of failing.
- Added `scripts/dedupe-focus-sessions.mjs` to remove existing duplicate sessions and fix inflated goal totals (run with `--delete` to apply).

## [1.12.0] - 2026-08-31

### Added
- **Push Notifications (Web Push API)** — Full VAPID-based push subscription with `/api/push` endpoints. Users can subscribe/unsubscribe from Settings page. Works offline via Service Worker.
- **Celebration Animations** — New `useCelebrations` hook with `triggerConfetti`, `triggerStreakCelebration`, `triggerMilestoneCelebration`, `triggerCelebration` (completion, streak, milestone, levelUp, perfectWeek).
- **WCAG 2.2 Accessibility** — New hooks: `useReducedMotion`, `useHighContrast`, `useFocusVisible`, `useKeyboardNavigation`. Utility functions: `getAriaDescribedBy`, `useAriaDescribedBy`, `generateId`.
- **Enhanced Offline Queue** — Retry logic with exponential backoff (3 retries, 1s/3s/10s delays). Supports 10 action types: blocks, goals, habits, todos, moods, focus sessions, settings. Added `clearQueue` and `retryFailed` functions.
- **Unit Tests** — Added tests for `useCelebrations` (7 tests), `useAccessibility` (10 new tests), `useOfflineQueue` (9 tests). Total: 116 tests passing.

### Changed
- Updated Service Worker to v7 with push event handling
- Extended `usePWA` hook with push subscription management
- Settings page now includes push subscription UI

## [1.11.13] - 2026-08-20

### Fixed
- Canvas height no longer changes after hard refresh/offline→online — persisted canvasHeight now respected on mount, recalcCanvasHeight skipped when height already restored from localStorage
- Fixed stale comment in ReorderProvider claiming canvas height was "intentionally NOT restored" — code actually restores it, comment updated to reflect reality

## [1.11.12] - 2026-08-20

### Fixed
- Shift+? no longer opens shortcuts modal when typing in ANY text input (todo, habits, journal, sticky notes, command palette search) — early return for all input types
- Shift+? still works to open shortcuts modal when NOT in a text input
- Command palette search input: Shift+? types "?" but does not open shortcuts modal

## [1.11.11] - 2026-08-20

### Fixed
- Today page section shifting eliminated — canvas height now only recalculates in EDIT MODE, eliminating feedback loop that caused sections to drift upward when idle
- Dragging a section no longer moves other sections — synchronous isDraggingRef prevents race condition where position updates triggered canvas height recalculation during drag
- Sections no longer overlap when page is stale/idle — canvas height only recalculates in EDIT MODE, keeping view mode stable
- Sticky note color picker now works with select tool active — startDrag ignores clicks on buttons/inputs/color pickers via data-no-drag
- Sticky note tape/pin no longer cut off — overflow: visible when attachment exists
- Pin color picker now works — added data-no-drag to all pin color buttons
- Todo section filters & SWR sync restored — re-added SWR hook with proper hook ordering
- Todo section drag-drop & Complete All work — SWR hook re-added with proper hook ordering
- TodoListSection SWR hook ordering fixed — sensors/handleDragEnd before early returns
- TodoListSection SWR hook restored with proper hook ordering — sensors/handleDragEnd before early returns
- SectionWrapper drag now sets isDraggingRef synchronously to prevent race conditions during drag
- DashboardCanvas canvas height now only recalculates in EDIT MODE — eliminates feedback loop causing sections to drift upward when idle
- SectionCustomizer click-outside close fixed via capture-phase listener (works with Portals)
- CommandPalette Shift+? blocked in search input via capture-phase listener

## [1.10.4] - 2026-08-10

### Fixed
- Sections invisible after Done — animate-fade-in-up opacity:0 persisted when animation was disabled in canvas
- Smart Suggestions is now a draggable journal section inside the canvas (wrapped in SectionWrapper)
- Canvas height recalculates on mount and resize — eliminates empty space in normal mode

### Changed
- Default section positions rebalanced for two-column journal layout

## [1.10.3] - 2026-08-10

### Fixed
- Smart Suggestions is now a proper draggable journal section inside the canvas (wrapped in SectionWrapper with persisted position)
- Canvas height recalculates on mount and window resize — eliminates massive empty space in normal mode
- Removed circular dependency in recalcCanvasHeight — always persists correct height

### Changed
- Default section positions rebalanced for better two-column journal spacing

## [1.10.2] - 2026-08-09

### Fixed
- Clicking Done no longer reverts to old two-column grid — canvas always renders, positions persist across edit/view modes
- Canvas now fills all available workspace width next to sidebar — removed page-inner max-width constraint on home page

## [1.10.1] - 2026-08-09

### Fixed
- Journal canvas edit mode now activates — fixed useOrder() called inside onClick handler (violated Rules of Hooks)
- Timer drag persistence — position now correctly saved on pointerup instead of drag start
- MoodSelector allows multiple entries per day

## [1.10.0] - 2026-08-08

### Added
- Compact mood tracker on Today page — quick 1-5 star rating inline
- Subtask completion nudge — "Almost there! Mark as complete" when most subtasks are checked
- Day detail panel on Weekly page — click a day name to see mood + focus sessions for that day
- VelocityInsights moved to Weekly page for per-goal breakdown context

### Fixed
- Mood keyboard shortcuts (1-5) now work — dispatch event to MoodSelector

## [1.9.0] - 2026-08-07

### Fixed
- AI Insights Health tab now uses actual goal data (sessions, updatedAt, progressValue) instead of stale fields — goals now show varied, accurate health scores
- RescheduleSuggestions Apply button now actually modifies blocks — reduce/increase time via PATCH, move to lighter day via PUT
- SmartRescheduler dismiss now marks blocks as skipped (isSkipped: true) instead of falsely marking them completed

### Added
- Static goal blocks can no longer be dragged to other days — shown with a lock icon and disabled drag handle
- Smart suggestion to convert static goals to dynamic when consistently missed (3+ skips in 3 weeks)

## [1.4.0] - 2026-08-03

### Fixed
- Focus sessions now save with correct duration — timer sends `completed: true`, blocks route enforces minimum 1 minute
- Subtasks auto-mark as completed when their parent block is completed
- Block uncheck→recheck no longer creates duplicate FocusSessions
- Productivity by Day chart now has a time filter (7d/30d/90d/6m/1y)
- Weekly planner navigation stuck on old week — removed UTC timezone mismatch
- Goals no longer show 100% from skipped blocks — skipped blocks no longer inflate totalMinutes or session count
- Velocity "Faster than planned" now accounts for skipped blocks (0 actual time)
- Week/Month filter on Goals & Velocity now actually re-fetches data

## [1.3.1] - 2026-08-01

### Changed
- Wired `proxy.ts` as Next.js middleware — DDoS protection, auth enforcement, security headers now active
- Settings endpoint validates role enum, pomodoro ranges (1-120min work, 1-60min break), day name arrays
- Habit titles capped at 200 chars, focus sessions capped at 480 min (8h)

### Fixed
- IDOR in mood deletion — ownership check added before delete
- Goals ownership null bypass — separate 404/403 responses in PATCH and DELETE
- Health endpoint no longer leaks database error messages
- Export endpoint uses field selection to avoid exposing internal DB columns (id, userId)

### Removed
- Removed unused `$executeRawUnsafe` / `$queryRawUnsafe` from PrismaModule

### Added
- Rate limiting on habits (10/min), focus-sessions (20/min), todos (20/min) POST endpoints
- Dependabot configured for weekly grouped dependency updates (minor+patch in one PR, major separate)

## [1.3.0] - 2026-07-29

### Added
- Mobile-first design system — compact cards, progress bars, stat pills, touch targets, bottom-sheet modals
- Compact mobile header (48px) with glassmorphic blur
- Redesigned bottom navigation with active indicator and rounded icons
- FAB converted to bottom-sheet pattern with drag handle
- Settings page uses accordion pattern on mobile for better navigation

### Changed
- All pages redesigned for compact mobile-first layout while preserving desktop parchment aesthetic
- TodaysFocus blocks use compact cards with inline progress and checkbox touch targets
- DailyStreakCard flame SVG reduced to 40px for mobile, tighter heatmap
- Login, Forgot Password, Reset Password pages compact on mobile
- Changelog timeline uses compact dots on mobile

## [1.2.0] - 2026-07-25

### Fixed
- NaN streak in analytics — Best Streak now fetches from `/api/daily-streak` instead of using removed `currentStreak` field
- Recent Focus Sessions data mismatch — Analytics now reads from API instead of stale localStorage
- AI Insights false "Lower the bar" — Fixed field name mismatch (`checked` → `completed`) that caused completion rate to always be 0
- Mood selector not collapsing — Mood selector now collapses immediately after selection, re-expands on new day
- Goal auto-complete premature — Fixed `progressValue` calculation using `targetValue` instead of `estimatedMinutes` for time-based goals

### Added
- Focus sessions sync to analytics — Block completion via time picker now creates a `FocusSession` record
- Auto-create blocks from focus timer — Focus sessions without a linked block now auto-create a `SECONDARY` block
- Streak tracking for all focus work — Both block completions and standalone focus sessions now count toward streaks
- Session management — View and revoke active sessions from Settings
- Data export — Export goals, sessions, habits, and todos as JSON or CSV
- In-app changelog page at `/changelog`

### Changed
- "Goal Streaks" chart renamed to "Goal Sessions" (uses `totalSessionsCompleted`)

## [1.1.0] - 2026-07-20

### Added
- Adaptive weekly planner with budget-based, energy-aware scheduling
- Role-based labels — Student, Professional, Freelancer, Hobbyist
- Mood-aware planning — mood affects next week's schedule
- Per-section time range filters in analytics (7d/30d/90d/6m/1y)
- Skip block feedback with visual prefix and toast

### Changed
- Rebranded from "Learning OS" to "Kadence"
- Mood is now the daily check-in — no separate check-in needed

### Removed
- Gamification system (Quests, XP, levels, achievements) — streamlined for focus

## [1.0.0] - 2026-01-30

### Added
- Multi-user authentication with JWT and profiles
- Focus timer with Pomodoro, ambient sounds, and cross-tab sync
- Goal tracking with Percentage, Artifacts, and Completion types
- Daily check-in with mood tracking and streak system
- Habit tracker and todo list with drag-and-drop
- Analytics dashboard with performance trends
- Exam countdown feature
- Server Components for improved performance
- Mobile-responsive design with hamburger menu
- Dark/light theme with system preference detection

## [0.2.0] - 2026-01-07

### Added
- Exam countdown feature with full CRUD API
- Dedicated exam countdown UI component

## [0.1.0] - 2025-12-25

### Added
- Database schema and migrations (PostgreSQL + Prisma)
- Basic project structure and deployment setup
- Vercel deployment configuration
