# Project Context: Daily Schedule App (Learning OS)

## Overview
This is a personal tracking application (Learning OS) designed to manage academic and personal goals leading to graduation in July 2026. The app helps users track habits, focus sessions, courses, language learning, schedule, exams, prayer times, and more.

## Tech Stack
- **Frontend**: React (Next.js 14), TypeScript, Tailwind CSS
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
- Smart rescheduler for missed blocks
- Goal templates for quick setup

### 5. Focus Timer Improvements
- "Stop & Save" button for early completion
- Timer persists across app switches (localStorage)
- Timer continues counting in background
- Auto-saves completed sessions
- Restores timer state on return

### 6. Language Learning Subtasks
- Seeded subtasks for Japanese (6), Chinese (2), Italian (2)
- Subtasks visible when clicking language tasks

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
- Light/dark mode toggle
- Auto theme scheduling (light by day, dark by night)
- Customizable scheduling hours

## Database Schema (22 Models)
User, Goal, SubGoal, WeeklyPlan, DailyBlock, WeekTemplate, TodoItem, Habit, FocusSession, ScheduleItem, PrayerTime, Exam, LearningPath, LearningStreak, TechnicalCourse, TechnicalCourseProgress, TechnicalCourseStreak, TranslationTask, GlobalStreak, UserSettings, ActivityLog, Snapshot

## API Routes (20 Endpoints)
/auth/login, /blocks, /blocks/reorder, /exams, /focus-sessions, /global-streak, /goals, /learning-paths, /lifecycle, /prayer-times, /schedule, /settings, /snapshots, /stats, /subgoals, /technical-courses, /todos, /translation-task, /weekly-plan

## Recent Changes (Git Commits)
- feat: Add motivational system, UI polish, and analytics improvements
- fix: Improve daily blocks loading and exam card styling
- fix: Seed subgoals for Japanese, Chinese, and Italian language goals
- fix: Rename Aomei to Aomi in subtask seed
- feat: Add stop button to focus timer to save early completion
- feat: Make focus timer persist across app switches using localStorage (mobile friendly)
- fix: Resolve lint warnings in FocusTimer
- feat: Implement missing features (drag-drop, notifications, AI insights, accessibility, offline, tests)
- docs: Update CONTEXT.md with all implemented features

## Current Status
All core features functional:
- Dashboard with today's focus blocks
- Motivational widgets (quote, check-in, achievements)
- Focus timer with background persistence
- Language subtasks for Japanese/Chinese/Italian
- Real analytics with week-over-week comparison
- AI insights analyzing patterns and making predictions
- Push notifications for reminders
- Offline indicator and action queue
- 20-badge achievement system
- Data export/import (JSON + CSV)
- PWA installable as mobile app
- Theme auto-scheduling
- Accessibility improvements
- 80+ unit tests passing

## Next Steps / Potential Improvements

### High Priority
- [ ] **XP System & Levels** - Add experience points for completing tasks, levels unlock rewards
- [ ] **Daily/Mastery Quests** - Give daily challenges and track completion
- [ ] **Quick-Add Floating Bar** - Floating action button for fast task entry

### Medium Priority
- [ ] **Habit Templates Library** - Pre-built templates for common habits (morning routine, study routine)
- [ ] **Collaborative Features** - Share goals with study partners for accountability
- [ ] **Streak Freeze** - Shield to protect streaks when you miss a day (costs XP)
- [ ] **Mood Tracking** - Track mood with check-ins for better AI insights

### Low Priority
- [ ] **Calendar Integration** - Export to Google Calendar/iCal
- [ ] **Email Digest** - Weekly summary sent to email
- [ ] **Quick-Add from Notifications** - Add tasks directly from push notifications
- [ ] **Custom Accent Colors** - More theme customization beyond light/dark

## Files of Note
- `components/planner/FocusTimer.tsx` - Timer with localStorage persistence
- `components/planner/WeeklyPlanner.tsx` - Weekly planner with drag-drop
- `components/planner/PlanningWizard.tsx` - Adaptive planning engine
- `components/planner/SmartRescheduler.tsx` - Auto-reschedule missed blocks
- `components/planner/DraggableBlockList.tsx` - Drag-and-drop component
- `components/AIInsights.tsx` - AI insights with 3-tab interface
- `components/DailyAchievements.tsx` - 20-badge achievement system
- `components/StreakMilestones.tsx` - Streak milestone celebrations
- `components/SnapshotManager.tsx` - Backup/restore UI
- `components/ThemeScheduler.tsx` - Auto theme scheduling
- `components/OnboardingFlow.tsx` - Welcome tour
- `lib/ai-analysis.ts` - Core AI pattern analysis engine
- `lib/planner/adaptive-planner.ts` - Planning engine v2.0
- `hooks/usePWA.tsx` - Push notification hooks
- `hooks/useOfflineQueue.tsx` - Offline action queue
- `hooks/useAccessibility.tsx` - Accessibility utilities
- `hooks/useCelebrations.tsx` - Celebration effects
- `public/sw.js` - Service worker with notifications
- `public/manifest.json` - PWA manifest
- `app/page.tsx` - Home dashboard
- `app/settings/page.tsx` - Settings with export/import
- `app/api/*/route.ts` - 20 API endpoints
- `prisma/schema.prisma` - Database schema (22 models)
