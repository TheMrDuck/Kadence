# Kadence — Complete Feature Inventory

**Version**: 1.12.1 | **Stack**: Next.js 16, React 18, TypeScript, Tailwind CSS, Prisma ORM, PostgreSQL (Neon), Vercel

---

## 1. Dashboard and Daily View

### Home / Today Page (/ , /today)
- Main dashboard with today schedule blocks, prayer times, exam countdowns, todos, habits, and daily blocks
- Server-side rendered with force-dynamic, maintains daily streaks on each load
- Greeting changes by time of day
- Parallel data fetching via Promise.all
- Files: app/page.tsx, app/today/page.tsx, components/DashboardCanvas.tsx, components/JournalPageHeader.tsx, components/ReorderProvider.tsx

### Dashboard Canvas and Section System
- Free-form canvas with draggable, reorderable, customizable dashboard sections
- Edit mode vs. view mode with section visibility toggling
- Canvas height persisted to localStorage
- Sections: prayer times, todos, habits, blocks, exams, mood, streak, focus timer, velocity
- Files: components/DashboardCanvas.tsx, components/DashboardGrid.tsx, components/SectionWrapper.tsx, components/SectionCustomizer.tsx, components/ReorderProvider.tsx

### Widget Page (/widget)
- Lightweight quick view: next prayer time, top 3 priority todos, incomplete habits
- Designed for mobile/home screen widget use
- Files: app/widget/page.tsx

---

## 2. Weekly Planning and Scheduling

### Week Page (/week)
- Full weekly planner with navigation between weeks
- Smart rescheduling, weekly planner grid, weekly reflection/review
- Files: app/week/page.tsx, components/planner/WeeklyPlanner.tsx, components/planner/WeekNavigation.tsx, components/planner/SmartRescheduler.tsx, components/planner/WeeklyReview.tsx, components/planner/PlanningWizard.tsx

### Adaptive Planning Engine (1300+ lines, no paid APIs)
- Cognitive-load-aware, performance-adaptive weekly schedule generation
- Scoring Engine: Priority, stagnation risk, momentum, cognitive balance, exam boost scores
- Load Balancer: Cognitive variety across days, daily capacity from focus session history (80th percentile)
- Burnout Detector: Monitors completion rate, missed days, mood-completion correlation, afternoon completion rates
- Schedule Awareness: Subtracts class/meeting time from study budget, computes available time windows
- Static vs Dynamic Goals: Static on preferred days, dynamic distributed by planner
- Buffer Recovery Blocks: 30-minute recovery blocks on high-stress days
- Mood-Aware: Routes secondary tasks to low-energy time slots
- Structured Explanation: Human-readable plan explanations with time budgets and cognitive balance analysis
- Files: lib/planner/adaptive-planner.ts, lib/planner/priority-calculator.ts, lib/planner/smart-rescheduler.ts, lib/planner/recovery-detector.ts

### Velocity Tracking
- Planned vs. actual time per goal with velocity ratios, trends, suggested adjustments
- First-half vs second-half session comparison (faster/slower/consistent)
- Files: lib/planner/velocity.ts, components/planner/VelocityInsights.tsx, components/planner/TodaysFocus.tsx

### Smart Rescheduler
- Suggests rescheduling incomplete blocks from missed days to available slots
- Does NOT double-up tasks to prevent burnout
- Files: components/planner/SmartRescheduler.tsx, lib/planner/smart-rescheduler.ts, app/api/reschedule-suggestions/route.ts

### Planning Wizard
- Guided step-by-step flow: time available, energy level, special events
- Engine generates plan based on answers
- Files: components/planner/PlanningWizard.tsx

---

## 3. Goals System

### Goals Page (/goals)
- Full goal management: creation, editing, archiving, completion, subgoals, progress tracking
- Goal Types: CORE vs SATELLITE (primary vs supplementary)
- Cognitive Load: LIGHT, MEDIUM, HEAVY classification
- Progress Types: COMPLETION (binary), PERCENTAGE (0-100%), ARTIFACTS (count-based)
- Hybrid Progress: Subgoal completion (40%) + minutes (60%) composite score
- Milestones: Configurable markers (25%, 50%, 75%, 100%)
- Static vs Dynamic Scheduling: Static on fixed days, dynamic distributed by planner
- Status: ACTIVE, PAUSED, COMPLETED, ARCHIVED
- Files: app/goals/page.tsx, components/goals/GoalManagement.tsx, components/goals/GoalForm.tsx, components/goals/GoalCard.tsx, components/goals/SubTasksSection.tsx, lib/services/goals.ts

### SubGoals
- Hierarchical sub-tasks under goals with per-block completion tracking
- Progress feeds into hybrid progress calculation
- Files: lib/services/goals.ts, components/goals/SubTasksSection.tsx

### Exam/Deadline Tracking
- Countdown timers for exams/deadlines, integrated into dashboard and goals
- Exams within 7 days get priority boosts (up to 30 points) in adaptive planner
- Files: components/ExamCountdownSection.tsx, components/exam/ExamComponents.tsx, lib/services/exam.ts, app/api/exams/route.ts

---

## 4. Focus Timer

### Focus Timer System
- Full Pomodoro/focus timer with cross-tab sync, ambient sounds, goal/block linking, break management
- Local-First Architecture: Timer state in localStorage (kadence_focus_session), persists across tab refreshes
- Cross-Tab Sync: BroadcastChannel-based, one active session per browser, clientId/deviceId idempotency
- Sync Queue: Offline-capable, failed API syncs queued with exponential backoff
- Break Management: Work/break cycling with configurable durations
- Session Persistence: Syncs to /api/focus-sessions, duplicate prevention via clientId
- Ambient Sounds: Web Audio API oscillator synthesis (sine, triangle, square, sawtooth) - no audio files needed
- Draggable Position: Position persisted in localStorage with responsive defaults
- Goal/Block Linking: Links to specific goals and daily blocks for automatic time tracking
- Files: components/FocusTimer.tsx, components/FocusTimerWrapper.tsx, components/UniversalFocusTimer.tsx, lib/focus-timer/types.ts, lib/focus-timer/local-storage.ts, lib/focus-timer/sync-queue.ts, lib/focus-timer/api.ts, hooks/useFocusTimer.ts

---

## 5. Habits

### Habit Tracker
- Daily habit tracking with categories, completion toggling, automatic daily reset
- Daily Reset: maintainStreaks() server action resets when stale
- Activity Logging: Completions logged to ActivityLog for analytics
- Templates Library: Pre-built habit templates for quick creation
- Category Support: Health, Study, Fitness, etc.
- Files: components/HabitSection.tsx, components/HabitTemplatesLibrary.tsx, lib/services/habit.ts, app/api/habits/route.ts, app/actions.ts

---

## 6. Todo List

### Todo System
- Full todo management with priorities, due dates, drag-and-drop reordering, recurring tasks
- Recurring Tasks: Daily and weekly recurrence with recurrenceDays array
- Drag-and-Drop: @dnd-kit/sortable for task ordering
- Priority Levels: low, medium, high with color-coded indicators
- SWR Sync: Real-time client-side data fetching
- Complete All: Bulk completion action
- Filtering: By status (active/completed), priority
- Files: components/TodoListSection.tsx, components/todo/TodoComponents.tsx, components/SortableTodoItem.tsx, lib/services/todo.ts, lib/validations/todos.ts, app/api/todos/route.ts

---

## 7. Journal

### Canvas-Based Journal System
- Freeform pages and daily entry pages with text, drawings, sticky notes, images, embed cards
- Page Types: daily (date-linked), freeform (creative canvas)
- Element Types: text, drawing, image, note (sticky), goal card, habit card, todo card, focus-session card
- Canvas Positioning: x, y, width, height, rotation, zIndex for free-form placement
- Drawing Support: Stroke-based drawing with pen/eraser tools, color/width selection
- Sticky Notes: Washi tape and pin attachment styles, color options
- Image Upload: Vercel Blob (production) or local filesystem (dev) via StorageAdapter
- Batch Operations: Batch element updates via API
- Lock/Unlock: Elements can be locked to prevent accidental movement
- Files: app/journal/page.tsx, app/journal/new/page.tsx, app/journal/[pageId]/page.tsx, app/journal/[pageId]/JournalPageClient.tsx, types/journal.ts, lib/journal-storage.ts, components/JournalPageHeader.tsx, components/EditingToolbar.tsx

---

## 8. Mood and Daily Check-in

### Mood Tracking
- Multi-entry mood tracking per day: mood value (1-5), energy level (1-5), time of day, notes
- Time-of-Day Classification: MORNING, AFTERNOON, EVENING, NIGHT
- Mood-Completion Correlation: Planner analyzes and adjusts intensity
- Mood Trajectory: Modal showing mood trends over time
- Files: components/MoodSelector.tsx, components/MoodHistory.tsx, components/MoodTrajectoryModal.tsx, components/DailyCheckIn.tsx, app/api/moods/route.ts

### Daily Check-In
- End-of-day check-in with mood recording and streak tracking
- Check-in streaks tracked separately from completion streaks
- Files: components/DailyCheckIn.tsx, components/DailyStreakCard.tsx

---

## 9. Streaks and Completion Tracking

### Daily Completion Streaks
- Duolingo-style streak system with configurable thresholds, grace periods, streak freezes
- Configurable Thresholds: Min completion rate (50%), min tasks (1), optional time threshold
- Streak Freezes: Available and used freezes tracked
- Rest Days as Bridges: Days with 0 scheduled tasks act as bridges (like Duolingo weekend freeze)
- Grace Period: 1-day grace
- Contribution Graph: GitHub-style activity heatmap via react-activity-calendar
- Files: lib/services/streaks.ts, components/DailyStreakCard.tsx, components/ContributionGraph.tsx, app/api/daily-streak/route.ts, app/api/global-streak/route.ts, app/api/reset-streaks/route.ts

### Global Streak
- Overall any activity streak across all features
- Files: app/api/global-streak/route.ts

---

## 10. Analytics and AI Insights

### Analytics Dashboard (/stats)
- Focus time by goal, activity history, weekly comparisons, AI-generated insights
- Files: app/stats/page.tsx, components/AnalyticsDashboard.tsx, components/AIInsights.tsx, lib/ai-analysis.ts, app/api/analytics/route.ts, app/api/stats/route.ts

### AI Insights Engine (899 lines, entirely local)
- Pattern Detection: Peak productivity hours, power days, session quality, procrastination detection
- Predictions: Goal success probability, streak loss risk, burnout detection, weekly completion projection, mood-based performance prediction
- Suggestions: Scheduling optimization, recovery needs, focus technique recommendations, habit building tips, mood-based suggestions
- Goal Health Scores: Activity level, recency, time investment, progress, deadline proximity scored 0-100

### Collaboration Analytics (/analytics)
- Win rate, score breakdown (readability/robustness/simplicity), trend analysis, recent performance charts
- Files: app/analytics/page.tsx

### Velocity Insights
- Per-goal velocity tracking, planned vs actual, trend analysis, adjustment suggestions
- Files: components/planner/VelocityInsights.tsx, lib/planner/velocity.ts

---

## 11. Authentication and User Management

### Auth System
- Full JWT-based authentication: login, signup, password reset, session management, account deletion
- JWT with Daily Rotation: Non-remember-me tokens expire daily via dailyKey
- Remember Me: 30-day persistent sessions
- Password Reset: Email-based with token validation, 1-hour expiry
- Session Management: Multi-device tracking with device name, IP, last used; view/revoke sessions
- Password Invalidation: passwordChangedAt field invalidates old sessions
- Soft Delete: 30-day grace period with deletedAt field
- Zod Validation: Request body validation
- Rate Limiting: Upstash Redis with in-memory fallback
- Files: app/login/page.tsx, app/forgot-password/page.tsx, app/reset-password/page.tsx, lib/auth.ts, app/api/auth/login/route.ts, app/api/auth/logout/route.ts, app/api/auth/forgot-password/route.ts, app/api/auth/validate-reset-token/route.ts, app/api/auth/sessions/route.ts, components/AuthGuard.tsx

### Role-Based Labels
- Adapts all UI labels based on user persona (Student, Professional, Freelancer, Hobbyist)
- Labels for goals, exams, classes, study time, schedule, semester, professor, classmates
- Files: lib/role-labels.ts, hooks/useRoleLabels.ts

---

## 12. Social and Collaboration

### Social Hub (/social)
- User discovery, friend requests, social connections
- Search by name or email (min 2 characters)
- Friend request workflow: send, accept, reject/cancel
- Files: app/social/page.tsx, components/notifications/UserDiscovery.tsx, lib/services/friendships.ts, app/api/friendships/route.ts, app/api/friendships/[id]/route.ts

### Collaboration System
- Two-user collaboration on plan tasks with submission, peer review, comparison, winner selection
- Workflow: Submit -> Rate Partner -> Compare Side-by-Side -> Decide Winner
- Scoring: Readability, Robustness, Simplicity (1-10 each)
- Hybrid Flag: Option to merge best parts of both solutions
- Status: active, comparing, decided, archived
- Self-collaboration prevention
- Files: app/collaborations/page.tsx, app/collaborations/[collabId]/page.tsx, components/collaboration/SubmissionForm.tsx, components/collaboration/RatingForm.tsx, components/collaboration/SubmissionComparison.tsx, components/collaboration/DecisionForm.tsx, lib/services/collaborations.ts, app/api/collaborations/route.ts, app/api/collaborations/[collabId]/route.ts, app/api/collaborations/[collabId]/rate/route.ts, app/api/collaborations/[collabId]/decide/route.ts

### Leaderboard (/leaderboard)
- Global ranking by collaboration win rate with medal icons for top 3
- Files: app/leaderboard/page.tsx, app/api/users/leaderboard/route.ts

### Notifications
- Real-time notification system for collaboration invites, ratings, decisions, friend requests
- 5 notification types, read/unread tracking, paginated retrieval, mark all as read
- Files: lib/services/notifications.ts, app/api/notifications/route.ts

---

## 13. External Plans and Curriculum

### Learning Plans (/plans, /plans/[planId])
- Import, browse, interact with structured learning curricula
- Hierarchical Structure: ExternalPlan -> PlanWeek -> PlanProject -> PlanTask
- Preset Import: 8-week master curriculum (3 parallel streams: Web Dev, Game Dev, Algorithms, 280+ tasks)
- Custom Import: Drag-and-drop JSON file upload with validation
- Task Tracking: Per-user via PlanTaskTracking (not_started, in_progress, completed)
- Task Conversion: Convert plan tasks to Goals or Todos
- Skills Tracking: Each task/project tracks skills learned
- Files: app/plans/page.tsx, app/plans/[planId]/page.tsx, components/planner/PlanBrowser.tsx, components/planner/PlanTaskCard.tsx, lib/services/external-plans.ts, app/api/external-plans/route.ts, app/api/external-plans/[planId]/route.ts, app/api/plan-tasks/[taskId]/convert/route.ts

---

## 14. Settings and Personalization

### Settings Page (/settings)
- Schedule, timer, theme, notifications, data backup, account management
- Pomodoro Configuration: Customizable work/break durations
- Active Days: Configurable work days and rest days
- User Role: Student/Professional/Freelancer/Hobbyist
- Push Notifications: Browser push notification support
- Calendar Export: iCal export integration
- Data Export/Import: Full JSON backup (goals, weekly plans, stats, habits, todos)
- Snapshot Manager: Save/restore point-in-time snapshots
- Email Digest: Email digest configuration
- Session Management: View/revoke active device sessions
- Account Deletion: Soft delete with 30-day grace, typed confirmation
- Onboarding Restart: Restart guided tour
- Files: app/settings/page.tsx, components/ThemeScheduler.tsx, components/ThemeCustomizer.tsx, components/SessionManager.tsx, components/SnapshotManager.tsx, components/CalendarExport.tsx, components/EmailDigest.tsx, app/api/settings/route.ts

### Theme System
- Light/dark mode, accent colors, scheduled theme switching, custom themes
- Uses next-themes with CSS custom properties
- Custom accent colors: blue, green, purple, orange
- Files: components/ThemeProvider.tsx, components/ThemeToggle.tsx, components/ThemeScheduler.tsx, components/ThemeCustomizer.tsx, components/ThemeInitializer.tsx

---

## 15. Schedule Management

### Schedule System
- Weekly class/meeting schedule with day-of-week items, time slots, energy multipliers
- Energy Multipliers: lecture=1.0, lab=1.3, seminar=0.7, meeting=0.8
- Planner Integration: Adaptive planner subtracts class energy cost from daily study budget
- Block Reordering: API for reordering daily blocks within a plan
- Files: components/ScheduleSection.tsx, components/ScheduleEditor.tsx, lib/services/schedule.ts, app/api/schedule/route.ts, app/api/blocks/route.ts, app/api/blocks/reorder/route.ts

---

## 16. Prayer Times

### Prayer Times
- Daily prayer time tracking with next-prayer calculation
- Times for Fajr, Dhuhr, Asr, Maghrib, Isha
- Widget page displays next upcoming prayer
- Files: components/PrayerTimesSection.tsx, lib/services/prayer.ts, lib/prayer-api.ts, app/api/prayer-times/route.ts

---

## 17. Data Export and Backup

### Export System
- JSON (full backup) or CSV (goals, sessions, habits, todos individually)
- CSV Export: Individual generators per data type
- JSON Backup: Full state with version field
- Stats Report: Human-readable text progress report
- iCal Export: Calendar integration
- Files: lib/export.ts, app/api/export/route.ts, lib/ical-export.ts

---

## 18. Navigation and UX

### Navigation
- Responsive: sidebar (desktop), bottom dock (mobile), command palette, keyboard shortcuts
- Command Palette: Cmd+K / Ctrl+K for quick navigation and actions
- Keyboard Shortcuts: Global system with help modal (Shift+?)
- Files: components/AppShell.tsx, components/SideNav.tsx, components/BottomNav.tsx, components/BottomDock.tsx, components/NavigationBar.tsx, components/MainNav.tsx, components/CommandPalette.tsx, components/KeyboardShortcutsProvider.tsx

### Onboarding
- First-run guided tour with restart capability from Settings
- Files: components/OnboardingFlow.tsx

### Quick Add
- Floating action bar for quickly adding todos, habits, or other items from any page
- Files: components/QuickAddFloatingBar.tsx

### Page Transitions
- Smooth page transition animations via framer-motion
- Files: components/PageTransition.tsx

---

## 19. Motivational and Visual

- Daily Motivational Quotes: components/MotivationalQuote.tsx
- Confetti Celebrations: canvas-confetti on milestones/achievements
- **Celebration System**: New `useCelebrations` hook with `triggerConfetti`, `triggerStreakCelebration`, `triggerMilestoneCelebration`, `triggerCelebration` (completion, streak, milestone, levelUp, perfectWeek)
- Wildflower Bloom: Decorative animated SVG - components/WildflowerBloom.tsx
- Margin Doodles: Hand-drawn SVG doodles - components/MarginDoodles.tsx
- SVG Filters: Sketch/wiggle animation filters via feTurbulence + feDisplacementMap in layout SVG defs

---

## 20. Accessibility (WCAG 2.2)

- Skip Link: Skip to main content
- Accessibility Announcer: Live region for screen reader announcements
- Offline Indicator: Online/offline status announcements
- ARIA Attributes: Proper aria-label, aria-invalid, aria-describedby, role on all interactive elements
- Color Contrast: WCAG AA compliant (muted-foreground darkened to 50% lightness)
- Password Requirements: Text + color indicators (not color-only)
- Focus Management: Proper focus rings and tab order
- **Reduced Motion**: `useReducedMotion()` respects `prefers-reduced-motion: reduce`
- **High Contrast**: `useHighContrast()` respects `prefers-contrast: high`
- **Focus Visible**: `useFocusVisible()` distinguishes keyboard vs mouse focus
- **Keyboard Navigation**: `useKeyboardNavigation()` for arrow key navigation
- **ARIA Helpers**: `getAriaDescribedBy()`, `useAriaDescribedBy()`, `generateId()`
- Files: hooks/useAccessibility.ts, components/ErrorBoundary.tsx

---

## 21. PWA and Offline

- Progressive Web App: Service worker registration, offline indicator, installability
- Offline Queue: Queue operations while offline, sync on reconnect. Retry logic with exponential backoff (3 retries, 1s/3s/10s). Supports 10 action types: blocks, goals, habits, todos, moods, focus sessions, settings. Added `clearQueue` and `retryFailed` functions.
- Push Notifications: Full Web Push API support with VAPID keys. Subscribe/unsubscribe from Settings page. Works offline via Service Worker. Files: app/api/push/route.ts, app/api/push/send/route.ts
- Files: hooks/usePWA.ts, public/manifest.json, hooks/useOfflineQueue.ts

---

## 22. Haptics and Sound

### Haptic Feedback
- Device vibration patterns: light, medium, heavy, success, warning, error, selection
- Files: hooks/useHaptics.ts

### Sound Effects
- Web Audio API oscillator synthesis (no audio files) for completion, milestones, achievements, clicks, errors
- Toggle persisted in localStorage
- Files: lib/sounds.ts

---

## 23. Shared Infrastructure

### Error Handling
- Centralized API error handling with 8 custom error classes and withApiHandler() wrapper
- Classes: APIError, ValidationError, AuthenticationError, AuthorizationError, NotFoundError, ConflictError, RateLimitError, ServerError
- Files: lib/api-errors.ts

### Validation
- Zod schemas for all API request bodies
- Files: lib/validations/auth.ts, lib/validations/goals.ts, lib/validations/todos.ts, lib/validations/journal.ts, lib/validations/index.ts

### Rate Limiting
- Persistent via Upstash Redis with in-memory fallback
- Files: lib/rateLimit.ts

### Data Layer
- Service-oriented data access with backward-compatible re-exports
- Files: lib/data.ts, lib/services/*.ts (13 service files)

### Changelog
- In-app version history with 50+ entries (v1.11.16)
- Files: lib/versions.ts, app/changelog/page.tsx

---

## 24. Testing

- Unit Tests (Vitest): AI analysis, API security, accessibility, streaks simulation, Prisma, prayer API, forgot password, **celebrations, offline queue** - tests/unit/*.test.ts (116 tests passing)
- Integration Tests (Playwright): Collaboration flows - tests/integration/*.test.ts
- E2E Tests (Playwright): Landing page, various features - tests/*.spec.ts
- QA Scripts: Automated auditing with screenshots - scripts/qa-*.js
- Config: vitest.config.ts

---

## 25. Prisma Data Models (32 Models)

| Model | Purpose |
|---|---|
| User | Core user with soft delete, password reset, composite indexes |
| Goal | Core goal with type, cognitive load, progress, scheduling |
| SubGoal | Hierarchical sub-tasks under goals |
| DailyBlockSubGoal | Per-block subtask completion junction |
| WeeklyPlan | Weekly plan with preferences and generation explanation |
| DailyBlock | Individual task block within a day |
| WeekTemplate | Configurable default weekly structure |
| FocusSession | Focus timer sessions with device/client tracking |
| TodoItem | Todos with recurring task support |
| Habit | Daily habit tracking |
| MoodEntry | Mood/energy entries with time-of-day |
| DailyCompletion | Daily completion records for streaks |
| StreakSettings | User-configurable streak thresholds |
| Snapshot | Point-in-time backup |
| ScheduleItem | Weekly class/meeting schedule |
| PrayerTime | Daily prayer times |
| Deadline | Exam/deadline tracking |
| LearningPath | Language learning paths |
| SkillTrack | Technical course tracking |
| TranslationTask | Translation task tracking (legacy) |
| GlobalStreak | Overall activity streak |
| ActivityLog | Action logging for analytics |
| UserSettings | User preferences |
| UserSession | Multi-device session management |
| ExternalPlan | Imported curriculum structure |
| PlanTaskTracking | Per-user progress on plan tasks |
| Collaboration | Two-user collaboration sessions |
| Submission | Collaboration submissions with scores |
| CollaborationDecision | Winner selection and hybrid flag |
| Notification | Notification system (5 types) |
| Friendship | Social connections with status |
| JournalPage | Canvas-based journal pages |
| JournalElement | Elements within journal pages |

---

## 26. Configuration and Deployment

### Next.js Config
- React strict mode, no powered-by header, no source maps in production, Turbopack, server actions (5MB body limit)

### Vercel Config
- Frankfurt region (fra1), 1024MB/30s for API routes, 256MB/10s for health check, security headers

### Tech Stack
- Frontend: React 18, Next.js 16, TypeScript, Tailwind CSS, Framer Motion, Recharts, SWR, Sonner, Lucide icons
- Backend: Node.js, Prisma ORM, PostgreSQL (Neon), Zod validation
- Auth: JWT (jose), bcrypt
- Storage: Vercel Blob (images), Upstash Redis (rate limiting)
- Drag and Drop: @dnd-kit
- Testing: Vitest, Playwright, Testing Library
- Fonts: Cormorant Garamond (display), Lora (body), Plus Jakarta Sans (sans), Fira Code (mono)
