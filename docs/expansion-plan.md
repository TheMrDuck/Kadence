# Expansion Plan: Rebrand to "Cadence" + Universal App

**App Name:** Cadence
**Tagline:** "Find your rhythm."
**Goal:** Make the app usable by anyone — students, professionals, freelancers, hobbyists — by adding role-based terminology, fixed schedule input, generalized features, and fixing known planner limitations.

**Status:** In Progress — Phases 0, 1, 2, 3, 4, 5B complete.

---

## Phase 0: Rebrand to "Cadence"

Rename all student/EduDash/Learning OS references to "Cadence".

### 0.1 Metadata & Manifest

- [x] `app/layout.tsx:42` — `title: 'Daily Schedule & Student Dashboard'` → `title: 'Cadence — Personal Productivity OS'`
- [x] `app/layout.tsx:43` — `description: 'A comprehensive dashboard for students.'` → `description: 'Your personal rhythm for productivity, focus, and growth.'`
- [x] `app/layout.tsx:52` — `appleWebApp: { title: 'EduDash' }` → `title: 'Cadence'`
- [x] `public/manifest.json:2` — `"name": "EduDash"` → `"name": "Cadence"`
- [x] `public/manifest.json:3` — `"short_name": "EduDash"` → `"short_name": "Cadence"`
- [x] `public/manifest.json:4` — `"description": "Daily Schedule & Student Dashboard"` → `"description": "Your personal rhythm for productivity, focus, and growth."`
- [x] `public/sw.js:1` — service worker cache name `learning-os-v9` → `cadence-v1`

### 0.2 Header & Navigation Branding

- [x] `app/layout.tsx:71` — `'EduDash Home'` → `'Cadence Home'`
- [x] `app/layout.tsx:78` — `<span>EduDash</span>` → `<span>Cadence</span>`
- [x] `app/layout.tsx:86` — `'EduDash Home'` → `'Cadence Home'`
- [x] `app/layout.tsx:93` — `<span>EduDash</span>` → `<span>Cadence</span>`
- [x] `components/LearningOSNav.tsx` — Consider renaming component to `MainNav.tsx`

### 0.3 Login & Onboarding

- [x] `app/login/page.tsx:103` — `"Learning OS"` → `"Cadence"`
- [x] `components/OnboardingFlow.tsx:237` — `🎓` → `🎯`
- [x] `components/OnboardingFlow.tsx:239` — `"Welcome to Learning OS!"` → `"Welcome to Cadence!"`
- [x] `components/OnboardingFlow.tsx:242` — `"Your personal dashboard for academic success."` → `"Your personal rhythm for productivity and growth."`

### 0.4 Email Service

- [x] `lib/email-service.ts:24` — sender name `"Learning OS"` → `"Cadence"`
- [x] `lib/email-service.ts:120` — footer `Learning OS` → `Cadence`
- [x] `lib/email-service.ts:281` — subject `'Password Reset — Learning OS'` → `'Password Reset — Cadence'`
- [x] `lib/email-service.ts:361` — subject `'Welcome Back — Learning OS'` → `'Welcome Back — Cadence'`

### 0.5 Exports & Filenames

- [x] `lib/export.ts:77` — CSV header `"Learning OS Progress Report"` → `"Cadence Progress Report"`
- [x] `app/settings/page.tsx:198` — backup filename `learning-os-backup-...` → `cadence-backup-...`

### 0.6 XP Level Titles (Academic → Universal)

- [x] `hooks/useXP.tsx:31` — Level 4: `'Student'` → `'Practitioner'`
- [x] `hooks/useXP.tsx:32` — Level 5: `'Scholar'` → `'Strategist'`
- [x] `hooks/useXP.tsx:33` — Level 6: `'Academic'` → `'Architect'`
- [x] `hooks/useXP.tsx:34` — Level 7: `'Scholar'` (duplicate) → `'Expert'`

### 0.7 Documentation

- [x] `README.md` — Update all "EduDash" / "Learning OS" references to "Cadence"
- [x] `CLAUDE.md` — Update project name references
- [x] `UI_DESIGN_REFERENCE.md` — Full pass: replace "Learning OS" → "Cadence", remove "academic" / "student" framing
- [ ] `docs/planner-feedback-loop-design.md` — Update any branding references

---

## Phase 1: Role-Based Terminology

Rename student-specific text to be role-aware. User selects a role during onboarding; labels change dynamically.

### 1.1 Add User Role to Settings

- [x] Add `role` field to `UserSettings` in `prisma/schema.prisma`
  - Values: `STUDENT`, `PROFESSIONAL`, `FREELANCER`, `HOBBYIST`
  - Default: `STUDENT` (backwards compatible)
- [x] Create Prisma migration: `npx prisma migrate dev --name add-user-role`
- [x] Update `app/api/settings/route.ts` to read/write `role`
- [x] Update `types/index.ts` to include `role` in settings types

### 1.2 Role-Based Label Map

- [x] Create `lib/role-labels.ts` — a mapping of role → UI labels:
- [x] Create `hooks/useRoleLabels.ts` hook that reads role from settings and returns the label set

### 1.3 Apply Role Labels to UI Components

- [x] `app/settings/page.tsx` — "University Days" → role label, "Rest Days" description
- [x] `components/ScheduleSection.tsx` — "No classes today" → role label
- [x] `components/CalendarExport.tsx` — "Study Blocks", "Classes/Week", "University" button, export toasts
- [x] `components/CalendarExport.tsx` — iCal `category: 'university'` → role label
- [x] `components/ExamCountdownSection.tsx` — "Exam" → role label
- [x] `components/exam/ExamComponents.tsx` — Exam types (mid/final → role-appropriate types)
- [x] `components/DashboardGrid.tsx` — "Exam Countdown" section title
- [x] `components/QuickAddFloatingBar.tsx` — Goal type `EXAM` → role label
- [x] `lib/planner/adaptive-planner.ts` — `DAILY_STUDY_MINUTES`, log messages
- [x] `lib/ical-export.ts` — `category: 'university'`

---

## Phase 2: Database Renames (Prisma Migration)

Rename student-specific models and fields to generic equivalents.

### 2.1 Model Renames

- [x] `Exam` → `Deadline`
  - [x] `examDate` → `dueDate`
  - [x] `examType` → `deadlineType` (values: "milestone", "deliverable", "review", "assessment")
  - [x] `subject` → `name`
  - [x] Update all foreign keys and relations
- [x] `TechnicalCourse` → `SkillTrack`
  - [x] `TechnicalCourseProgress` → `SkillTrackProgress`
  - [x] `TechnicalCourseStreak` → `SkillTrackStreak` (dropped in Phase 5B)
  - [x] Update all foreign keys and relations
- [x] `universityDays` → `activeDays` in `UserSettings`

### 2.2 API Route Updates

- [x] `app/api/exams/route.ts` → rename to `app/api/deadlines/route.ts`
- [x] `app/api/technical-courses/route.ts` → rename to `app/api/skill-tracks/route.ts`
- [x] Update all fetch calls in components to use new endpoints
- [x] `app/api/settings/route.ts` — `universityDays` → `activeDays`

### 2.3 Component Updates

- [x] `components/ExamCountdownSection.tsx` → rename to `DeadlineTracker.tsx`
- [x] `components/exam/ExamComponents.tsx` → rename to `deadline/DeadlineComponents.tsx`
- [x] Update imports across all files
- [x] `types/index.ts` — `Exam` → `Deadline`, `ExamWithCountdown` → `DeadlineWithCountdown`

### 2.4 Service Layer Updates

- [x] `lib/services/schedule.ts` — `DEFAULT_UNIVERSITY_DAYS` → `DEFAULT_ACTIVE_DAYS`
- [x] `lib/planner/adaptive-planner.ts` — all `study` variable names → `work`
- [x] `app/actions.ts` — technical course streak computation
- [x] `prisma/seed.ts` — update demo data

### 2.5 Migration & Testing

- [x] Run `npx prisma migrate dev --name rename-student-models`
- [x] Verify no data loss
- [x] Test all CRUD operations on renamed models

---

## Phase 3: Fixed Schedule Input (Time-Block Awareness)

Let users enter their recurring fixed commitments with clock times. The planner displays them and schedules around them.

### 3.1 Enhance ScheduleItem Model

- [x] Add `isFixed` Boolean to `ScheduleItem` (default: true for manually entered items)
- [x] Add `category` String field (e.g., "work", "class", "client", "personal")
- [x] Ensure `startTime` and `endTime` are required for fixed items
- [x] Create Prisma migration

### 3.2 Schedule Input UI

- [x] Create `components/ScheduleEditor.tsx` — form for adding/editing fixed time blocks:
  - Day of week selector (multi-select)
  - Start time / end time (time inputs)
  - Label (e.g., "Work", "Lecture: Math 101", "Client Call")
  - Optional: color/category picker
- [x] Embed `ScheduleEditor` in Settings page inside Super-Card 1
- [x] Show existing schedule items as editable chips/cards with delete option

### 3.3 Weekly Planner Display

- [x] Update `WeeklyPlanner.tsx` to show fixed blocks as gray/locked blocks in day columns
- [x] Fixed blocks visually distinct (different color, lock icon, no drag)
- [x] Show time labels on fixed blocks (e.g., "09:00 - 17:00 Work")

### 3.4 Planner Logic: Time-Aware Budget

- [x] Update `computeScheduleLoad()` to calculate **available windows** per day
  - Subtract fixed block time ranges from the day
  - If fully booked (no windows >= 30 min), skip the day
  - If partially booked, only count available minutes toward budget
- [x] Update `DayCapacity` type to include `availableWindows: { start: number, end: number }[]`
- [x] Log which windows are used when placing focus blocks

### 3.5 Calendar Export Updates

- [x] Export fixed blocks as timed events in iCal
- [x] Category matches role label (university/work/client/personal)

---

## Phase 4: Onboarding Role Selection

### 4.1 Onboarding Flow Update

- [x] Add role-selection step after welcome screen in `OnboardingFlow.tsx`:
  - Title: "What describes you best?"
  - Options: Student, Professional, Freelancer, Hobbyist
  - Each with icon + description
  - Selection saves to `role` in UserSettings
- [x] Based on role, pre-configure default section visibility
- [x] Update rest of onboarding tour to use role-appropriate labels

### 4.2 Section Visibility Defaults by Role

- [x] Define defaults:
  ```
  STUDENT:      hidden = ['prayer'] (unless enabled)
  PROFESSIONAL: hidden = ['prayer']
  FREELANCER:   hidden = ['prayer']
  HOBBYIST:     hidden = ['prayer']
  ```
- [x] Apply when creating new UserSettings
- [x] Allow users to show/hide any section regardless of role

---

## Phase 5: Planner Improvements (Fix Known Limitations)

Fix all known issues with the adaptive planner.

### 5.1 Fix `averageCompletionLast4Weeks` (Currently a Lie)

**Problem:** `averageCompletionLast4Weeks` is set to `lastWeekCompletionRate`, not a true rolling average.

**Fix:**
- [x] In `buildPerformanceContext()` (`app/api/weekly-plan/route.ts`), fetch last 4 weeks of `WeeklyPlan` records
- [x] Calculate true average: `sum(completionRate for weeks N-3 to N) / 4`
- [x] If fewer than 4 weeks exist, average what's available
- [x] Use this real average in burnout detection and intensity calculations

### 5.2 Add Cross-Day Drag-and-Drop

**Problem:** Users can reorder blocks within a day but can't move blocks between days.

**Fix:**
- [x] In `WeeklyPlanner.tsx`, remove the same-day restriction on `onDragEnd`
- [x] Allow `SortableBlock` to be dropped into different day containers
- [x] Update `PATCH /api/blocks/reorder` to accept day changes (update `dayOfWeek` and `date`)
- [x] Add visual feedback: highlight valid drop targets across all days
- [x] Recalculate cognitive load barometer for both source and destination days after drop

### 5.3 Persist Weekly Review Reflections

**Problem:** Weekly review saves reflections to `localStorage`, not the database.

**Fix:**
- [x] Create `WeeklyReflection` model in Prisma:
  ```prisma
  model WeeklyReflection {
    id          String   @id @default(cuid())
    userId      String
    weekStart   DateTime
    wentWell    String?
    improve     String?
    focusNext   String?
    createdAt   DateTime @default(now())
    @@unique([userId, weekStart])
  }
  ```
- [x] Create `app/api/weekly-reflections/route.ts` — GET/POST
- [x] Update `WeeklyReview.tsx` to POST reflections to API instead of localStorage
- [x] Load existing reflections when opening review for a past week
- [x] Create Prisma migration

### 5.4 Dynamic Class Energy Cost

**Problem:** Energy cost is fixed at 40 min/hour regardless of class type (lecture vs lab vs seminar).

**Fix:**
- [x] Add `energyMultiplier` field to `ScheduleItem` (default: 1.0)
- [x] Allow users to set energy level per schedule item type:
  - Lecture: 1.0 (40 min/hour)
  - Lab/Workshop: 1.3 (52 min/hour) — more draining
  - Seminar/Discussion: 0.7 (28 min/hour) — less draining
  - Meeting: 0.8 (32 min/hour)
- [x] Update `computeScheduleLoad()` to use `energyMultiplier` instead of fixed 40

### 5.5 Decouple Buffer Goal from Name

**Problem:** Buffer injection fails silently if user renames "Buffer & Margin Scrap" goal.

**Fix:**
- [x] Add `isBuffer` Boolean field to `Goal` model (default: false)
- [x] Mark the buffer goal with `isBuffer: true` instead of relying on name match
- [x] Update `generateAdaptivePlan()` to find buffer goal by `isBuffer` flag
- [x] Create Prisma migration
- [x] Update `app/api/weekly-plan/route.ts` buffer goal creation to set `isBuffer: true`

### 5.6 Improve Recovery Day Detection

**Problem:** Only checks previous 2 days, not a rolling window.

**Fix:**
- [x] In `shouldBeRecoveryDay()`, check rolling 3-day window instead of just previous day + day-before-yesterday
- [x] Calculate: if any of the last 3 days had cognitive load >= 12, today is a recovery day
- [x] Add a "recovery cooldown" — can't have 2 recovery days in a row (unless rest day follows)

### 5.7 Fix Sunday Over-Scheduling

**Problem:** If nothing was scheduled on Sunday historically, it's treated as 100% capacity.

**Fix:**
- [x] In `buildPerformanceContext()`, if a day has zero scheduled blocks in history, set its completion rate to `null` (unknown) instead of `1.0`
- [x] In `computeWeekdayCalibration()`, skip days with unknown rates instead of treating them as perfect
- [x] Sunday (or any rest day) should not get extra capacity just because nothing was scheduled

### 5.8 Improve Manual Completion Time Prompt

**Problem:** The time prompt shows hardcoded `[25, 50, 75]` min options regardless of the block's planned time.

**Fix:**
- [x] In `TodaysFocus.tsx`, update the quick-pick buttons to include the block's `plannedMinutes` as the first option
- [x] Example: if block is planned for 45 min, show `[45 min (planned), 25 min, 50 min, 75 min, Custom]`
- [x] Highlight the planned time option as the default/recommended choice
- [x] This gives users context about what was planned vs what they actually did

---

## Phase 5B: Streak Redesign (Remove Per-Goal Streaks)

Per-goal streaks are fundamentally broken with irregular schedules. A Mon/Wed/Fri goal can't sustain a "consecutive days" streak. Replace with honest metrics.

### 5B.1 Remove Per-Goal Streak Fields from Schema

- [x] Remove `currentStreak`, `longestStreak`, `lastWorkedAt` from Goal model
- [x] Remove streak fields from Habit model (use `completed: Boolean` + `lastCompletedAt` only)
- [x] Remove streak fields from LearningStreak model
- [x] Remove streak fields from TechnicalCourseStreak model
- [x] Remove `StreakSettings` model (streak freezes no longer needed)
- [x] Create Prisma migration

### 5B.2 Delete Broken Streak Calculator

- [x] Delete `lib/streak-calculator.ts` entirely (contains broken `calculateStreak` and `checkAndResetStreak`)
- [x] Delete `lib/utils.ts` deprecated `calculateStreak` wrapper
- [x] Update all imports across ~10 API routes:
  - `app/actions.ts` — uses `calculateStreak`, `checkAndResetStreak`, `isCompletedToday`
  - `app/api/focus-sessions/route.ts` — uses `calculateStreak`
  - `app/api/habits/route.ts` — uses `calculateStreak`
  - `app/api/global-streak/route.ts` — uses `checkAndResetStreak`, `calculateGlobalStreak`
  - `app/api/learning-paths/route.ts` — uses `calculateStreak`, `checkAndResetStreak`
  - `app/api/subgoals/route.ts` — uses `calculateStreak`
  - `app/api/translation-task/route.ts` — uses `calculateStreak`, `checkAndResetStreak`
  - `app/api/technical-courses/route.ts` — uses `calculateStreak`, `checkAndResetStreak`
  - `lib/services/goals.ts` — uses `calculateStreak`, `checkAndResetStreak`, `checkAndResetGoalStreaks`

### 5B.3 Replace With Session Completion Count

- [x] Add `totalSessionsCompleted Int @default(0)` to Goal model
- [x] Increment on block completion and focus session end
- [x] Add `totalSessionsScheduled Int @default(0)` to Goal model (computed from planner)
- [x] Create a `getGoalCompletionRate(goalId)` helper: `totalSessionsCompleted / totalSessionsScheduled`
- [x] Update `markGoalWorked()` to increment `totalSessionsCompleted` instead of calculating streak

### 5B.4 Update Goal Service Layer

- [x] `lib/services/goals.ts` — remove `checkAndResetGoalStreaks()`, remove streak calculation from `getGoals()`
- [x] `app/api/focus-sessions/route.ts` — remove streak calculation on session end
- [x] `app/api/blocks/route.ts` — remove `recalculateGoalStreak()` call, use `totalSessionsCompleted` increment instead

### 5B.5 Update UI Components

- [x] `components/goals/GoalCard.tsx` — replace fire emoji streak badge with "8/10 sessions" or completion rate
- [x] `components/DailyStreakCard.tsx` — remove outer clay flame (learning streak), keep daily completion streak + check-in streak
- [x] `components/HabitSection.tsx` — remove streak display, keep completion tracking
- [x] `components/FocusTimer.tsx` — remove XP streak rewards
- [x] `hooks/useXP.tsx` — remove streak-based XP bonuses, keep task/session/goal completion XP

### 5B.6 What Stays

- [x] Daily completion streak (`calculateDailyStreak` in `lib/services/streaks.ts`) — this one works because rest days are bridges
- [x] Check-in streak (`calculateCheckInStreak`) — simple daily habit, no schedule conflict
- [x] XP system — already localStorage, no streak dependency
- [x] Confetti celebrations — keep for completions, remove for streak milestones

### 5B.7 Update Tests

- [x] Update `tests/unit/streaks-simulation.test.ts` — remove `recalculateGoalStreak` tests
- [x] Update `tests/unit/utils.test.ts` — remove `calculateStreak` tests
- [x] Add tests for `getGoalCompletionRate()` — function does not exist, obsolete
- [x] Update `tests/unit/useXP.test.ts` — remove `StreakFreezeBadge` test

---

## Phase 6: Planner Architecture Improvements

Larger enhancements to make the planner smarter. Note: strict time-slot scheduling (assigning exact clock times to focus blocks) was intentionally excluded — it creates a "missed the window" psychology where users skip tasks if they're even a few minutes late. The budget + windows model (Phase 3) is the right level of structure.

### 6.1 Multi-Week Planning

- [x] Currently each week is planned independently
- [x] Add semester/project-level view: "I have 8 weeks to finish this course"
- [x] Distribute workload evenly across weeks based on deadline proximity
- [x] Show progress toward long-term goals, not just this week

### 6.2 Energy-Aware Scheduling

- [x] Track energy patterns from focus session data (when does the user do their best work?)
- [x] Schedule HEAVY goals during peak energy windows
- [x] Schedule RECOVERY/SECONDARY goals during low-energy windows
- [x] Learn from completion data: if user always skips afternoon blocks, reduce afternoon scheduling

### 6.3 Mood-Aware Planning

**Goal:** Use mood data to explain *why* tasks failed (or succeeded), not just *that* they failed. Mood + completion together are a signal — mood alone is noise.

**Design principles:**
- Mood IS the check-in — "I'm feeling X" is more meaningful than "I checked in"
- Last mood wins on calendar (clean UI), but timestamped entries preserved in DB for analytics
- Planner uses mood + completion together, not mood alone

#### 6.3.1 DB Schema Change

- [x] Remove `@@unique([userId, date])` from MoodEntry → allow multiple entries per day
- [x] Add `timeOfDay` field: `MORNING`, `AFTERNOON`, `EVENING`, `NIGHT` (optional, for grouping)
- [x] Migration: `npx prisma db push` — schema synced

#### 6.3.2 Merge Mood + Check-In

- [x] `DailyCheckIn.tsx` — rework flow:
  - User clicks "Check in" → mood picker opens (not separate actions)
  - Mood selection = check-in + mood logged (single action)
  - If mood already logged today, button shows "Checked in ✓" (no action needed)
  - "Mood?" state (amber button) = checked in but no mood yet
- [x] `MoodSelector.tsx` — callback fires both mood save and check-in
- [x] `api/moods` — append entry with timeOfDay, don't overwrite

#### 6.3.3 Mood Trajectory Tracking

- [x] `api/moods/route.ts` POST — append entry (don't upsert), keep all entries per day
- [x] `api/moods/route.ts` GET — add `trajectory` and `lastMoodByDate` to response
- [x] Calendar UI — last mood shown in day cell (clean), tap to see full trajectory

#### 6.3.4 Planner Integration

- [x] `lib/planner/adaptive-planner.ts` — `PerformanceContext` gets new field:
  ```
  moodCompletionCorrelation: {
    goodMoodCompletionRate: number   // completion % when mood >= 4
    badMoodCompletionRate: number    // completion % when mood <= 2
    moodSwingDays: number           // days with 2+ mood changes
  }
  ```
- [x] Planning logic:
  - If bad mood + low completion → reduce next-day load (recovery signal)
  - If good mood + high completion → can push harder (flow signal)
  - If bad mood + high completion → resilient, mood doesn't affect output (no adjustment)
  - If mood swing detected → lighter load (instability signal)
- [x] `isRecoveryDay` already exists — mood data strengthens the recovery signal

#### 6.3.5 Analytics (Future)

- [ ] Mood-productivity correlation chart (mood vs. completion rate)
- [ ] Best mood days for scheduling heavy tasks
- [ ] Mood trend visualization (7-day, 30-day)

---

## Phase 7: Polish & Testing

### 7.1 Light Theme Fixes (Completed)

- [x] `.dashboard-card` theme-aware (white in light, dark in dark)
- [x] `.super-card-divider` theme-aware
- [x] `.input-standard` placeholder opacity
- [x] `.btn-settings-secondary` / `.btn-settings-danger` light theme
- [x] Login subtitle `text-muted-foreground`
- [x] `.journal-card-sketch-sm` overflow fix

### 7.2 Role-Based Testing

- [ ] Test each role (Student, Professional, Freelancer, Hobbyist) end-to-end
- [ ] Verify labels change correctly per role
- [ ] Verify planner works with fixed schedule blocks
- [ ] Verify calendar export uses correct categories
- [ ] Verify onboarding flow saves role and customizes experience

### 7.3 Planner Testing

- [ ] Test burnout detection: complete <40% of blocks → next week should be lighter
- [ ] Test recovery days: heavy day → next day should be recovery
- [ ] Test stagnation: don't work on a goal for 7+ days → should be prioritized
- [ ] Test cross-day drag-and-drop
- [ ] Test buffer injection with renamed buffer goal
- [ ] Test manual completion time prompt with planned time display
- [ ] Test fixed schedule: block 9-5 on Monday → planner should not schedule during those hours

### 7.4 Build & Deploy

- [ ] Run `npm run build` — verify zero errors
- [ ] Run `npm run test` — verify all tests pass
- [ ] Test on mobile (PWA) — verify responsive layout
- [ ] Deploy to Vercel — verify production build

---

## Execution Order

| Phase | Depends On | Estimated Effort |
|-------|-----------|-----------------|
| Phase 0 (Rebrand) | None | 2-3 hours |
| Phase 1 (Terminology) | Phase 0 | 2-3 hours |
| Phase 2 (DB Renames) | Phase 1 | 3-4 hours |
| Phase 3 (Fixed Schedule) | Phase 2 | 4-5 hours |
| Phase 4 (Onboarding) | Phase 1 | 1-2 hours |
| Phase 5 (Planner Fixes) | Phase 2 | 4-5 hours |
| Phase 5B (Streak Redesign) | Phase 1 | 3-4 hours |
| Phase 6 (Planner Architecture) | Phase 5 | 4-5 hours |
| Phase 6.3 (Mood-Aware Planning) | Phase 6 | 3-4 hours |
| Phase 7 (Polish) | Phases 0-6 | 2-3 hours |

**Total estimated: 28-36 hours**

---

## Decisions Made

| Question | Decision |
|----------|----------|
| App name | **Cadence** — "Find your rhythm." |
| Fixed schedule granularity | Start/end times (exact clock times) |
| Planner approach | Stage 1 first (time-aware budget), then Stage 2 (time-slot scheduling) |
| Role switching | Yes, configurable in Settings |
| Backwards compatibility | Existing users default to `STUDENT` role |
| Focus timer manual completion | Show planned time as default in time prompt |
| Per-goal streaks | **Removed** — replace with session completion count (irregular schedules break streak concept) |
| Mood + check-in | **Merged** — mood selection IS the check-in (single action) |
| Mood trajectory | **Last mood wins** on calendar (clean), but timestamped entries preserved for analytics |
| Mood in planner | **Mood + completion together** — mood alone is noise, but mood + incomplete tasks = signal |
