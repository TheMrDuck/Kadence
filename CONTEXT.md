# Project Context: Daily Schedule App (Learning OS)

## Overview
This is a personal tracking application (Learning OS) designed to manage academic and personal goals leading to graduation in July 2026. The app helps users track habits, focus sessions, courses, language learning, schedule, exams, prayer times, and more.

## Tech Stack
- **Frontend**: React (Next.js 16), TypeScript, Tailwind CSS
- **Backend**: Node.js, Next.js API Routes, Prisma ORM
- **Database**: PostgreSQL (via Prisma)
- **State Management**: React hooks (useState, useEffect, useContext)
- **Persistence**: localStorage for offline timer state, Prisma for server data
- **Deployment**: Vercel (production)

## Key Features Implemented

### 1. Motivational System
- Daily motivational quotes (rotating by date)
- Daily check-in streak calendar with celebrations
- Achievement/badge system (20 unlockable badges)
- Progress milestones for courses/goals (25/50/75/100%)
- Streak milestones with confetti celebrations (3, 7, 14, 21, 30, 60, 100, 180, 365 days)
- EmptyState components for all sections

### 2. UI/UX Polish
- Error boundaries + SectionWrapper for crash protection
- Loading skeletons for all major sections
- Enhanced animations (slideDown, scaleIn, bounceIn, shimmer, float, wiggle, hover-lift, fire-glow, pop-in)
- Improved mobile responsiveness (bottom nav, single-column on mobile)
- Keyboard shortcuts help modal
- Onboarding flow with welcome screen and step-by-step tour
- Celebration animations (small/medium/big/epic confetti effects)

### 3. Analytics & Data Accuracy
- Real data in AnalyticsDashboard from API
- Weekly comparison endpoint (/api/stats?weekly=true)
- Real charts showing completion rates, XP, focus time
- Week-over-week comparison and productivity by day

### 4. Week Planner Enhancements
- Drag-and-drop block reordering within days (dnd-kit)
- Adaptive Planning Engine v2.0 (cognitive-load-aware, performance-adaptive)
- UI improvements: progress bars, completion celebrations, block type badges
- Smart rescheduler for missed blocks (timezone-safe with explicit dateString)
- Goal templates for quick setup
- Timezone-safe week queries (±1 day range) for Vercel deployment

### 5. Focus Timer Improvements
- "Stop & Save" button for early completion
- Timer persists across app switches (localStorage)
- Timer continues counting in background
- Auto-saves completed sessions
- Restores timer state on return

### 6. Language Learning Subtasks
- Seeded subtasks for Japanese (6), Chinese (2), Italian (2)
- Expandable subtask checklists in Today's Focus section
- Streak badges and auto-complete for goals with subtasks
- SubGoal API (POST, PATCH, DELETE) for managing subtasks

### 7. AI Insights (Local Pattern Analysis)
- Time pattern analysis (peak hours, best days)
- Session quality analysis and optimal duration detection
- Goal health scoring (0-100 score with factor breakdown)
- Streak loss predictions
- Burnout detection
- Weekly completion predictions
- Smart scheduling suggestions
- Recovery suggestions for sustainable pace
- Habit suggestions
- 3-tab interface: Insights, Predictions, Health

### 8. Push Notifications
- Service worker with scheduled daily reminders
- Notification settings UI (enable/disable, time picker)
- Streak reminders and test notification
- Works in background

### 9. Offline-First Capabilities
- Action queue for offline operations
- Online/offline status indicator banner
- Automatic sync when back online
- Timer state persists offline

### 10. Accessibility (WCAG 2.2)
- Skip to main content link
- Screen reader announcer component
- Focus trap for modals
- ARIA labels on interactive elements
- Keyboard navigation for sortable lists
- Focus rings on interactive elements

### 11. Data Export/Import
- JSON full backup export/import
- CSV export for goals and focus sessions
- Snapshot manager for backup management

### 12. PWA Support
- Installable as mobile app
- Service worker for offline caching
- Manifest with app icons

### 13. Theme System
- Light/dark mode toggle (next-themes)
- Auto theme scheduling (light by day, dark by night)
- Customizable scheduling hours
- ThemeInitializer component for persisting accent across navigations

### 14. XP System & Gamification
- 20 levels from Beginner to Ultimate
- XP rewards for completing blocks and focus sessions
- Level-up celebrations with confetti
- XP counter displayed in header with progress bar
- Level display with title (e.g., "Apprentice", "Master", "Legend")

### 15. Quick-Add Floating Action Bar
- Floating button for fast task/goal/timer entry
- Expandable menu with quick actions
- Add todo, add goal, start focus timer
- Mobile-friendly positioning

### 16. Streak Freeze
- Shield to protect streaks when missing a day
- Costs XP to activate
- Earn free streak freezes with XP
- Visual indicator when active

### 17. Mood Tracking
- Daily mood tracking with 5 emoji options (Terrible → Great)
- Optional energy level tracking (1-5 scale)
- Mood history with trends visualization
- Mood distribution chart
- Integrated into daily check-in flow
- AI insights use mood data for better predictions

### 18. Daily/Mastery Quests
- Daily challenges with XP rewards
- Mastery quests for long-term achievements
- Quest completion tracking with progress bars
- Automatic quest generation
- Confetti celebrations on completion

### 19. Habit Templates Library
- 15+ pre-built habit templates
- Categories: Health, Learning, Wellness, Productivity, Social
- Quick one-click habit creation
- Search and filter by category
- Suggested times for daily habits

### 20. Goal Sharing
- Share goal progress via social media
- Generate shareable text with stats
- Twitter, WhatsApp, Telegram integration
- Copy to clipboard functionality
- Progress preview before sharing

### 21. Calendar Integration
- iCal export for weekly blocks
- Export focus sessions to calendar
- Compatible with Google Calendar, Apple Calendar
- Download .ics files

### 22. Email Digest
- Weekly progress summary generation
- Focus time, completion rate, streaks
- Copy-ready email format
- Goal progress highlights
- Mood tracking integration

### 23. Quick-Add Modal
- Fast task/goal/timer entry
- Keyboard shortcut support
- Triggered from notifications
- Tab-based interface

### 24. Theme Customizer
- 9 primary accent color presets + custom hue slider
- 8 secondary color presets (Slate, Warm, Cool Blue, Rose, Mint, Lavender, Sand)
- Injects `<style>` tag with `:root`/`.dark` selectors (proper light/dark compatibility)
- Live preview showing Primary, Secondary, and Muted
- Persisted to localStorage, restored via ThemeInitializer

### 25. Schedule Editor
- Multi-day selector with circle-shaped toggle buttons
- Create schedule items for recurring classes across multiple days
- Color-filled visual feedback for selected days

### 26. Static/Dynamic Goal Scheduling
- Toggle between Static (fixed days) and Dynamic (distributed) scheduling
- Static goals stay on their preferredDays only
- Dynamic goals get distributed across available days by the planner
- Visual toggle in GoalForm with clear descriptions

### 27. Cross-Device Check-in & Timer Sync
- Daily check-ins sync to database via /api/lifecycle
- Focus timer tracks deviceId for cross-device awareness
- Active sessions marked with isActive in database
- PWA v6 cache forces refresh for new features

### 28. Timezone Settings
- Timezone selector in Settings page with 12 major timezones
- Auto-detect device timezone as default
- Persists to localStorage
- Shows current device time based on selected timezone
- Helps with goal scheduling consistency

## Database Schema (29 Models)
User, Goal, SubGoal, WeeklyPlan, DailyBlock, WeekTemplate, TodoItem, Habit, FocusSession, ScheduleItem, PrayerTime, Exam, LearningPath, LearningStreak, TechnicalCourse, TechnicalCourseProgress, TechnicalCourseStreak, TranslationTask, GlobalStreak, UserSettings, ActivityLog, Snapshot, MoodEntry, Quest, QuestCompletion, DailyCompletion, StreakSettings, CategoryStreak

Goal fields: id, userId, name, description, category, type, cognitiveLoad, status, progressType, progressValue, targetValue, milestones, totalModules, totalMinutes, preferredDays, isDynamic, estimatedMinutes, currentStreak, longestStreak, lastWorkedAt, deadline, createdAt, updatedAt, subGoals[], dailyBlocks[]

FocusSession fields: id, userId, startTime, endTime, durationMinutes, completed, deviceId, isActive, tag, note, createdAt

## API Routes (26 Endpoints)
/auth/login, /blocks (GET, PATCH, PUT), /blocks/reorder, /daily-streak, /exams, /focus-sessions, /global-streak, /goals, /habits, /learning-paths, /lifecycle, /moods, /prayer-times, /quests, /reset-streaks, /schedule, /settings, /snapshots, /stats, /subgoals (POST, PATCH, DELETE), /technical-courses, /todos, /translation-task, /weekly-plan

## Recent Changes (Git Commits)
- feat: Add Daily Completion Streak system for dynamic weekly plans
- feat: Add DailyStreakCard UI component showing streak + progress
- feat: Add /api/daily-streak endpoint for streak tracking
- feat: Add StreakSettings and CategoryStreak models for configurable streaks
- refactor: Consolidate streak logic into lib/streak-calculator.ts (single source of truth)
- refactor: Database normalization - UserSettings relation, remove FocusSession default, derive completionRate on-read
- fix: Move viewport/themeColor from metadata to viewport export (Next.js 14+)
- fix: Adaptive planner respects isDynamic for static goal scheduling
- fix: Check-in cross-device sync via DB fetch and localStorage merge
- fix: Rename useTimezone.ts to .tsx for JSX support
- feat: Add timezone selector to settings
- fix: Add Stats to mobile nav, fix static goal update
- feat: Update PWA service worker and add timer sync
- feat: Add static/dynamic scheduling option for goals
- feat: Add quest dismiss, auto-complete, and check-in sync
- fix: Add GET handler to blocks API and improve error handling
- fix: Add explicit types to EmailDigest API responses
- feat: Add secondary color picker to Theme Customizer (8 presets)
- fix: Theme works with light/dark, tour shows tips, exam names fully visible
- fix: Use explicit dateString (YYYY-MM-DD) for timezone-safe block rescheduling
- fix: Use range query for weekStart to handle timezone drift on Vercel
- feat: Multi-day schedule selector, stats reset to zero
- fix: SmartRescheduler reschedule/dismiss buttons now functional (PUT /api/blocks)
- feat: SubGoal subtasks in Today's Focus with expandable checklists

## Current Status
All core features functional:
- Dashboard with today's focus blocks
- Daily Completion Streak system (completion-based, not task-based)
- DailyStreakCard showing current streak, longest streak, and today's progress
- Motivational widgets (quote, check-in, achievements)
- Focus timer with background persistence + "Stop & Save" + device sync
- Language subtasks for Japanese/Chinese/Italian
- Real analytics with week-over-week comparison
- AI insights analyzing patterns and making predictions
- Push notifications for reminders
- Offline indicator and action queue
- 20-badge achievement system
- XP System with 20 levels (Beginner → Ultimate)
- Quick-Add Floating Action Bar
- Streak Freeze feature
- Mood Tracking with 5 emoji moods + AI insights
- Daily/Mastery Quests with XP rewards, auto-complete, and dismiss
- Habit Templates Library (15+ templates)
- Goal Sharing via social media
- Calendar Integration (iCal export with sync)
- Email Digest (weekly summary with improved UX)
- Quick-Add Modal for fast task entry
- Theme Customizer (9 primary + 8 secondary color presets, custom hue slider)
- Data export/import (JSON + CSV)
- PWA installable as mobile app (v6 cache)
- Theme auto-scheduling (uses device local time)
- Accessibility improvements (skip link, ARIA, focus management)
- Exam countdown with polished cards (2-column grid, full name display)
- Onboarding tour with auth check and flexible page-ready detection (2+ targets)
- Multi-day schedule selector for recurring university classes
- Timezone-safe block rescheduling and weekly plan queries
- Static/Dynamic goal scheduling (static = fixed days, dynamic = distributed)
- Adaptive planner enforces static goals on preferredDays only
- Check-in syncs to database for cross-device tracking
- Check-in loads from DB on mount for cross-device sync (GET /api/lifecycle?checkins=true)
- Stats accessible from mobile navbar
- 84+ unit tests passing

## Recent Fixes
- Database Normalization: Added UserSettings → User relation with cascade delete, removed hardcoded FocusSession userId default, removed derived completionRate field (now calculated on-read)
- Streak System: Consolidated duplicate streak logic into lib/streak-calculator.ts (single source of truth)
- Daily Completion Streak: Integrated with block completion - records tasksCompleted/totalTasks/categories on each PATCH
- Timezone Hook: Fixed build error by renaming useTimezone.ts to .tsx for JSX support
- Timezone Settings: Added timezone selector to Settings page (12 major timezones)
- Mobile Navbar: Added Stats/Analytics to bottom navigation for mobile
- Static Goal Update: Fixed updateGoal to save isDynamic field properly
- Quest System: Added dismiss (✕) button to remove unwanted quests
- Quest Auto-complete: Early Bird, Streak Keeper, and Mood Tracker auto-complete based on user activity
- Adaptive Planner: Phase 0 pre-schedules static goals (isDynamic=false) on preferredDays; dynamic goals fill remaining capacity
- Check-in Sync: DailyCheckIn fetches from DB via GET /api/lifecycle?checkins=true and merges with localStorage for cross-device sync
- Check-in Sync: Daily check-ins now sync to database via /api/lifecycle
- PWA Service Worker: Updated to v6 to force cache refresh for new features
- Focus Timer Sync: Added deviceId and isActive fields to track timer across devices
- Theme Customizer: Uses `<style>` injection with `:root`/`.dark` selectors (light/dark compatible)
- Theme Customizer: Added secondary color picker with 8 presets
- Onboarding Tour: Navigates to dashboard on restart; only needs 2+ DOM targets
- Exam Section: 2-column grid with `break-words` for full name display
- SmartRescheduler: Reschedule/dismiss buttons now functional with PUT /api/blocks
- Block Rescheduling: Uses explicit `dateString` (YYYY-MM-DD) + `dayOfWeek` to avoid timezone issues
- Weekly Plan Queries: Use ±1 day date range to handle Vercel server vs user timezone drift
- Schedule Editor: Multi-day circle selector for classes spanning multiple days
- Goal Scheduling: Static goals stay on preferredDays, dynamic goals distribute across week

## Database Changes Required

Run `npx prisma db push` to apply these changes:
- Goal: Added `isDynamic` Boolean field (default: true)
- FocusSession: Added `deviceId` String field, added `isActive` Boolean field (default: true), removed hardcoded `userId` default
- DailyCompletion: New model for tracking daily plan completion (tasksCompleted, totalTasks). completionRate is derived on-read.
- StreakSettings: New model for user streak preferences (minCompletionRate, minTasks, useTimeThreshold, freezes)
- CategoryStreak: New model for category-specific streaks
- UserSettings: Added relation to User with cascade delete
- All streak calculations consolidated into lib/streak-calculator.ts

## Next Steps / Potential Improvements

All planned features have been implemented! Potential future enhancements:
- [ ] **AI-powered planning assistant** - Natural language task scheduling
- [ ] **Mobile app** - React Native wrapper for iOS/Android
- [ ] **Data visualization** - D3.js charts for deep analytics
- [ ] **Collaboration server** - Real-time goal sharing with friends

## Files of Note
- `components/DailyStreakCard.tsx` - Daily streak display with progress bar
- `components/planner/FocusTimer.tsx` - Timer with localStorage persistence + device sync
- `components/FocusTimer.tsx` - Full page FocusTimer with Stop & Save
- `components/planner/WeeklyPlanner.tsx` - Weekly planner with drag-drop
- `components/planner/PlanningWizard.tsx` - Adaptive planning engine
- `components/planner/SmartRescheduler.tsx` - Auto-reschedule missed blocks (timezone-safe)
- `components/planner/TodaysFocus.tsx` - Today's focus with expandable subtask checklists
- `components/planner/DraggableBlockList.tsx` - Drag-and-drop component
- `components/AIInsights.tsx` - AI insights with 3-tab interface
- `components/DailyAchievements.tsx` - 20-badge achievement system
- `components/DailyCheckIn.tsx` - Check-in with database sync
- `components/BottomNav.tsx` - Mobile bottom navigation (Home, Week, Focus, Goals, Stats, Settings)
- `components/StreakMilestones.tsx` - Streak milestone celebrations
- `components/QuickAddFloatingBar.tsx` - Quick-add FAB for tasks/goals/timer
- `components/QuickAddModal.tsx` - Quick-add modal with tabs
- `components/StreakFreezeModal.tsx` - Streak freeze activation UI
- `components/MoodSelector.tsx` - 5-emoji mood selector component
- `components/MoodHistory.tsx` - Mood history and trends visualization
- `components/QuestPanel.tsx` - Daily/Mastery quests panel with auto-complete
- `components/QuestCard.tsx` - Individual quest card with dismiss button
- `components/HabitTemplatesLibrary.tsx` - Pre-built habit templates
- `components/GoalShare.tsx` - Goal sharing component
- `components/GoalForm.tsx` - Goal form with static/dynamic toggle
- `components/CalendarExport.tsx` - iCal export component
- `components/EmailDigest.tsx` - Weekly digest generator
- `components/ThemeCustomizer.tsx` - Primary + secondary color customizer with `<style>` injection
- `components/ThemeInitializer.tsx` - Restores saved accent colors on page load
- `components/SnapshotManager.tsx` - Backup/restore UI
- `components/ThemeScheduler.tsx` - Auto theme scheduling
- `components/OnboardingFlow.tsx` - Welcome tour (flexible target detection)
- `components/ExamCountdownSection.tsx` - Exam countdown with polished 2-col grid
- `components/ScheduleEditor.tsx` - Multi-day schedule item editor
- `components/planner/ProgressInsights.tsx` - Weekly/monthly progress stats
- `hooks/useXP.tsx` - XP system hook with 20 levels
- `lib/ai-analysis.ts` - Core AI pattern analysis engine (with mood analysis)
- `lib/ical-export.ts` - iCal calendar export utilities
- `lib/planner/index.ts` - Weekly plan generator with static/dynamic support
- `lib/planner/adaptive-planner.ts` - Planning engine v2.0
- `lib/services/goal-lifecycle.ts` - Goal lifecycle management
- `lib/services/goals.ts` - Goal CRUD with isDynamic field
- `lib/services/streaks.ts` - Daily completion streak service (calculateDailyStreak, recordDailyCompletion, getStreakStatus)
- `lib/streak-calculator.ts` - Centralized streak calculation utilities (calculateStreak, checkAndResetStreak, isCompletedToday)
- `hooks/usePWA.tsx` - Push notification hooks
- `hooks/useOfflineQueue.tsx` - Offline action queue
- `hooks/useAccessibility.tsx` - Accessibility utilities
- `hooks/useCelebrations.tsx` - Celebration effects
- `public/sw.js` - Service worker v6 with notifications
- `public/manifest.json` - PWA manifest
- `app/page.tsx` - Home dashboard
- `app/week/page.tsx` - Week planner page (timezone-safe queries)
- `app/focus/page.tsx` - Focus timer page
- `app/settings/page.tsx` - Settings with export/import
- `app/api/blocks/route.ts` - Block CRUD + GET + timezone-safe rescheduling (PUT) + daily streak recording
- `app/api/daily-streak/route.ts` - Daily completion streak API (GET, POST)
- `app/api/reset-streaks/route.ts` - Manual streak reset endpoint
- `app/api/lifecycle/route.ts` - Check-in sync + goal lifecycle actions
- `app/api/focus-sessions/route.ts` - Session tracking with deviceId/isActive
- `app/api/goals/route.ts` - Goal CRUD with isDynamic support
- `app/api/quests/route.ts` - Quest management with auto-complete
- `app/api/weekly-plan/route.ts` - Weekly plan with ±1 day range queries
- `app/api/*/route.ts` - 26 API endpoints
- `prisma/schema.prisma` - Database schema (29 models, normalized)
