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
- Achievement/badge system (20+ unlockable badges)
- Progress milestones for courses/goals (25/50/75/100%)
- Streak milestones with confetti celebrations
- EmptyState components for all sections

### 2. UI/UX Polish
- Error boundaries + SectionWrapper for crash protection
- Loading skeletons for all major sections
- Enhanced animations (slideDown, scaleIn, bounceIn, shimmer, float, wiggle, hover-lift, fire-glow, pop-in)
- Improved mobile responsiveness (bottom nav, single-column on mobile)
- Keyboard shortcuts help modal (polished)
- Onboarding flow with welcome screen and step-by-step tour
- Celebration animations (small/medium/big/epic confetti effects)

### 3. Analytics & Data Accuracy
- Replaced fake data in AnalyticsDashboard with real API data
- Added weekly comparison endpoint (/api/stats?weekly=true)
- Real charts showing actual completion rates, XP, focus time
- Week-over-week comparison and productivity by day

### 4. Week Planner Enhancements
- Drag-and-drop block reordering within days (dnd-kit)
- Adaptive Planning Engine v2.0 (cognitive-load-aware, performance-adaptive)
- UI improvements: progress bars, completion celebrations, block type badges
- Better visual feedback and goal selection
- Smart rescheduler for missed blocks

### 5. Focus Timer Improvements
- Added "Stop & Save" button for early completion
- Made timer persist across app switches using localStorage
- Timer continues counting time in background (switching apps/tabs)
- Auto-saves session if completed while app was in background
- Restores timer state when user returns to the page

### 6. Language Learning Subtasks
- Seeded subtasks for Japanese (6), Chinese (2), Italian (2)
- Fixed naming: "Aomei" → "Aomi" (removed duplicate)
- Subtasks appear when clicking language tasks in Today's Focus

### 7. AI Insights (Local Pattern Analysis)
- Time pattern analysis (peak hours, best days)
- Session quality analysis and optimal duration detection
- Goal health scoring (0-100 score with factor breakdown)
- Streak loss predictions (warns when streaks at risk)
- Burnout detection (identifies overwork patterns)
- Weekly completion predictions
- Smart scheduling suggestions based on patterns
- Recovery suggestions for sustainable pace
- Habit stacking suggestions
- 3-tab interface: Insights, Predictions, Health

### 8. Push Notifications
- Service worker with scheduled daily reminders
- Notification settings UI (enable/disable, time picker)
- Streak reminders and test notification
- Works when app is in background

### 9. Offline-First Capabilities
- Action queue for offline operations
- Online/offline status indicator banner
- Automatic sync when back online
- localStorage persistence for timer state

### 10. Accessibility (WCAG 2.2)
- Skip to main content link
- Screen reader announcer component
- Focus trap for modals
- ARIA labels on interactive elements
- Keyboard navigation for sortable lists
- Focus rings on interactive elements

### 11. Data Integrity & Seeding
- Fixed timezone issues in weekly plan loading (use UTC + range query)
- Ensured database consistency with proper seeding
- Fixed weekly-plan API to use timezone-safe queries

## Recent Changes (Git Commits)
- feat: Add motivational system, UI polish, and analytics improvements
- fix: Improve daily blocks loading and exam card styling
- fix: Seed subgoals for Japanese, Chinese, and Italian language goals
- fix: Rename Aomei to Aomi in subtask seed
- feat: Add stop button to focus timer to save early completion
- feat: Make focus timer persist across app switches using localStorage (mobile friendly)
- fix: Resolve lint warnings in FocusTimer (add missing dependencies to useEffect)
- feat: Implement missing features (drag-drop, notifications, AI insights, accessibility, offline, tests)

## Current Status
All features are functional:
- Dashboard shows today's focus blocks (if weekly plan exists)
- Motivational widgets (quote, check-in, achievements) visible
- Focus timer works across app switches
- Language subtasks visible
- Analytics show real data
- AI insights analyze patterns and make predictions
- Push notifications for reminders
- Offline indicator and action queue
- Error boundaries and loading states improve UX
- Onboarding flow guides new users
- Drag-and-drop for block reordering
- Accessibility improvements in place
- 80+ unit tests passing

## Next Steps / Potential Improvements
- [ ] Add more AI-powered suggestions (habit stacking, optimal break times)
- [ ] Add data export/import with scheduled backups
- [ ] Add collaborative features (share goals with study partners)
- [ ] Add more gamification (XP system, levels, quests)
- [ ] Add habit templates library
- [ ] Add calendar integration (Google Calendar, iCal)
- [ ] Add email/digest summaries
- [ ] Add dark mode with more theme options
- [ ] Add widgets for mobile home screen
- [ ] Add quick-add from notifications

## Files of Note
- `components/planner/FocusTimer.tsx` - Timer with localStorage persistence
- `components/planner/WeeklyPlanner.tsx` - Weekly planner with drag-drop
- `components/AIInsights.tsx` - AI insights with 3-tab interface
- `lib/ai-analysis.ts` - Core AI pattern analysis engine
- `hooks/usePWA.tsx` - Push notification hooks
- `hooks/useOfflineQueue.tsx` - Offline action queue
- `hooks/useAccessibility.tsx` - Accessibility utilities
- `hooks/useCelebrations.tsx` - Celebration effects
- `public/sw.js` - Service worker with notifications
- `components/MotivationalQuote.tsx`, `DailyCheckIn.tsx`, `DailyAchievements.tsx`, etc.
- `app/page.tsx` - Home dashboard with all widgets
- `app/api/stats/route.ts` - Real stats API with weekly comparison
- `prisma/seed-subgoals.ts` - Seeds language subtasks
- `prisma/schema.prisma` - Database schema (includes subGoals)
