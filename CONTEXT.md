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
1. **Motivational System**:
   - Daily motivational quotes (rotating by date)
   - Daily check-in streak calendar with celebrations
   - Achievement/badge system (20+ unlockable badges)
   - Progress milestones for courses/goals (25/50/75/100%)
   - Streak milestones with confetti celebrations
   - EmptyState components for all sections

2. **UI/UX Polish**:
   - Error boundaries + SectionWrapper for crash protection
   - Loading skeletons for all major sections
   - Enhanced animations (slideDown, scaleIn, bounceIn, shimmer, float, wiggle)
   - Improved mobile responsiveness (bottom nav, single-column on mobile)
   - Keyboard shortcuts help modal (polished)
   - Onboarding flow with welcome screen and step-by-step tour

3. **Analytics & Data Accuracy**:
   - Replaced fake data in AnalyticsDashboard with real API data
   - Added weekly comparison endpoint (/api/stats?weekly=true)
   - Real charts showing actual completion rates, XP, focus time
   - Week-over-week comparison and productivity by day

4. **Week Planner Enhancements**:
   - Adaptive Planning Engine v2.0 (cognitive-load-aware, performance-adaptive)
   - UI improvements: progress bars, completion celebrations, block type badges
   - Better visual feedback and goal selection
   - Smart rescheduler for missed blocks

5. **Focus Timer Improvements**:
   - Added "Stop & Save" button for early completion
   - Made timer persist across app switches using localStorage
   - Timer continues counting time in background (switching apps/tabs)
   - Auto-saves session if completed while app was in background
   - Restores timer state when user returns to the page

6. **Language Learning Subtasks**:
   - Seeded subtasks for Japanese (6), Chinese (2), Italian (2)
   - Fixed naming: "Aomei" → "Aomi" (removed duplicate)
   - Subtasks appear when clicking language tasks in Today's Focus

7. **Data Integrity & Seeding**:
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

## Current Status
All core features are functional:
- Dashboard shows today's focus blocks (if weekly plan exists)
- Motivational widgets (quote, check-in, achievements) visible
- Focus timer works across app switches
- Language subtasks visible
- Analytics show real data
- Error boundaries and loading states improve UX
- Onboarding flow guides new users

## Next Steps / Potential Improvements
- Add drag-and-drop to weekly planner for block reordering
- Enhance AI insights with more personalized predictions
- Add push notifications for timer completion (service worker)
- Implement offline-first capabilities for more sections
- Add more celebration animations and micro-interactions
- Improve accessibility (WCAG 2.2) further
- Add unit/integration tests for critical functions

## Files of Note
- `components/planner/FocusTimer.tsx` - Timer with localStorage persistence
- `components/planner/WeeklyPlanner.tsx` - Enhanced weekly planner UI
- `components/AIInsights.tsx` - Enhanced AI insights with tabs
- `components/MotivationalQuote.tsx`, `DailyCheckIn.tsx`, `DailyAchievements.tsx`, etc.
- `app/page.tsx` - Home dashboard with all widgets
- `app/api/stats/route.ts` - Real stats API with weekly comparison
- `prisma/seed-subgoals.ts` - Seeds language subtasks
- `prisma/schema.prisma` - Database schema (includes subGoals)
