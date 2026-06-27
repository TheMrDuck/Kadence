# Rebuild Plan: Foundation Refactor

## 1. Current Baseline Status
- The application currently functions but suffers from architectural bloat, duplicate files, a flat `components/` directory (with over 50 top-level files), and an overly complex custom authentication implementation.
- API layer spans 30+ separate REST endpoints that lack shared server helpers for auth or validation.

## 2. Current Build / Lint / Prisma Results
- **Build**: Successfully compiles optimized production build.
- **Lint**: Contains 10 warnings (all `react-hooks/exhaustive-deps` related to missing dependencies in `useEffect` and `useCallback`). No errors.
- **Prisma**: Schema validates correctly with 39 models. (Requires standard environment variables provided).

## 3. Auth Files to be Replaced
- `lib/auth.ts`: Custom PIN hashing, JWT generation (`SignJWT`/`jwtVerify`), and custom daily key rotation.
- `app/api/auth/login/route.ts`
- `app/api/auth/logout/route.ts`
- `app/api/auth/forgot-password/route.ts`
- `app/api/auth/validate-reset-token/route.ts`
- `middleware.ts`: Custom token validation.

## 4. Core Database Models (Should Stay)
- `User`
- `Goal`
- `SubGoal`
- `TodoItem`
- `DailyBlock`
- `WeeklyPlan`
- `FocusSession`
- `UserSettings`
- `ActivityLog`
- `Notification`
- `GlobalStreak`
- `Collaboration`
- `Submission`

## 5. Specific Database Models (Merge Candidates)
- `TechnicalCourse`, `TechnicalCourseProgress`, `TechnicalCourseStreak`
- `LearningPath`, `LearningStreak`
- `TranslationTask`
- `Exam`
- `PrayerTime`
- *To be consolidated into a generic model like `TrackableActivity` / `TrackableProgress`.*

## 6. API Routes to Convert to Server Actions
- Simple CRUD actions:
  - `app/api/goals`
  - `app/api/todos`
  - `app/api/habits`
  - `app/api/subgoals`
  - `app/api/blocks` (and `/api/blocks/reorder`)
  - `app/api/focus-sessions`
  - `app/api/moods`

## 7. API Routes to Keep as API Routes
- External integrations and PWA webhooks:
  - `app/api/prayer-times`
  - `app/api/health`
  - `app/api/snapshots` (export functionality)
  - `app/api/auth/*` (until fully replaced by a provider like Auth.js)

## 8. Components to Move into Feature Folders
- The flat root of `components/` has over 50 files. Target feature folders (e.g., `features/dashboard`, `features/goals`, `features/social`, `features/focus`):
  - `GoalShare.tsx`, `GoalForm.tsx` (duplicates exist) -> `features/goals/components`
  - `DailyCheckIn.tsx`, `DashboardGrid.tsx`, `MotivationalQuote.tsx` -> `features/dashboard/components`
  - `AnalyticsDashboard.tsx`, `DayArc.tsx` -> `features/analytics/components`
  - `FocusTimer.tsx`, `UniversalFocusTimer.tsx` -> `features/focus/components`
  - `AIInsights.tsx` -> `features/insights/components`

## 9. Risks Before Starting
- Modifying authentication could break active sessions or lock out users if the migration is flawed.
- Moving files into domain folders will break imports everywhere in the app. Care must be taken to update paths systematically.
- Rebuilding the API routes to Server Actions could break frontend forms and interactive client components if not tested thoroughly.

## 10. Safe Rollback Plan
- Create a backup of user data prior to any schema changes.
- Since we are working on a specific branch (`rebuild/foundation-refactor`), any broken state can be safely discarded by resetting to `main`.
- If a specific phase (like Server Actions conversion) breaks the app UI, we `git revert` the commits related to that phase only.
