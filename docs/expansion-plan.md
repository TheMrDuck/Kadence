# Expansion Plan: Rebrand to "Cadence" + Universal App

**App Name:** Cadence
**Tagline:** "Find your rhythm."
**Goal:** Make the app usable by anyone — students, professionals, freelancers, hobbyists — by adding role-based terminology, fixed schedule input, generalized features, and fixing known planner limitations.

**Status:** In Progress — Phase 0, 1, 3, 4 complete. Phase 5B (Streak Redesign) added.

---

## Phase 0: Rebrand to "Cadence"

Rename all student/EduDash/Learning OS references to "Cadence".

### 0.1 Metadata & Manifest

- [ ] `app/layout.tsx:42` — `title: 'Daily Schedule & Student Dashboard'` → `title: 'Cadence — Personal Productivity OS'`
- [ ] `app/layout.tsx:43` — `description: 'A comprehensive dashboard for students.'` → `description: 'Your personal rhythm for productivity, focus, and growth.'`
- [ ] `app/layout.tsx:52` — `appleWebApp: { title: 'EduDash' }` → `title: 'Cadence'`
- [ ] `public/manifest.json:2` — `"name": "EduDash"` → `"name": "Cadence"`
- [ ] `public/manifest.json:3` — `"short_name": "EduDash"` → `"short_name": "Cadence"`
- [ ] `public/manifest.json:4` — `"description": "Daily Schedule & Student Dashboard"` → `"description": "Your personal rhythm for productivity, focus, and growth."`
- [ ] `public/sw.js:1` — service worker cache name `learning-os-v9` → `cadence-v1`

### 0.2 Header & Navigation Branding

- [ ] `app/layout.tsx:71` — `'EduDash Home'` → `'Cadence Home'`
- [ ] `app/layout.tsx:78` — `<span>EduDash</span>` → `<span>Cadence</span>`
- [ ] `app/layout.tsx:86` — `'EduDash Home'` → `'Cadence Home'`
- [ ] `app/layout.tsx:93` — `<span>EduDash</span>` → `<span>Cadence</span>`
- [ ] `components/LearningOSNav.tsx` — Consider renaming component to `MainNav.tsx`

### 0.3 Login & Onboarding

- [ ] `app/login/page.tsx:103` — `"Learning OS"` → `"Cadence"`
- [ ] `components/OnboardingFlow.tsx:237` — `🎓` → `🎯`
- [ ] `components/OnboardingFlow.tsx:239` — `"Welcome to Learning OS!"` → `"Welcome to Cadence!"`
- [ ] `components/OnboardingFlow.tsx:242` — `"Your personal dashboard for academic success."` → `"Your personal rhythm for productivity and growth."`

### 0.4 Email Service

- [ ] `lib/email-service.ts:24` — sender name `"Learning OS"` → `"Cadence"`
- [ ] `lib/email-service.ts:120` — footer `Learning OS` → `Cadence`
- [ ] `lib/email-service.ts:281` — subject `'Password Reset — Learning OS'` → `'Password Reset — Cadence'`
- [ ] `lib/email-service.ts:361` — subject `'Welcome Back — Learning OS'` → `'Welcome Back — Cadence'`

### 0.5 Exports & Filenames

- [ ] `lib/export.ts:77` — CSV header `"Learning OS Progress Report"` → `"Cadence Progress Report"`
- [ ] `app/settings/page.tsx:198` — backup filename `learning-os-backup-...` → `cadence-backup-...`

### 0.6 XP Level Titles (Academic → Universal)

- [ ] `hooks/useXP.tsx:31` — Level 4: `'Student'` → `'Practitioner'`
- [ ] `hooks/useXP.tsx:32` — Level 5: `'Scholar'` → `'Strategist'`
- [ ] `hooks/useXP.tsx:33` — Level 6: `'Academic'` → `'Architect'`
- [ ] `hooks/useXP.tsx:34` — Level 7: `'Scholar'` (duplicate) → `'Expert'`

### 0.7 Documentation

- [ ] `README.md` — Update all "EduDash" / "Learning OS" references to "Cadence"
- [ ] `CLAUDE.md` — Update project name references
- [ ] `UI_DESIGN_REFERENCE.md` — Full pass: replace "Learning OS" → "Cadence", remove "academic" / "student" framing
- [ ] `docs/planner-feedback-loop-design.md` — Update any branding references

---

## Phase 1: Role-Based Terminology

Rename student-specific text to be role-aware. User selects a role during onboarding; labels change dynamically.

### 1.1 Add User Role to Settings

- [ ] Add `role` field to `UserSettings` in `prisma/schema.prisma`
  - Values: `STUDENT`, `PROFESSIONAL`, `FREELANCER`, `HOBBYIST`
  - Default: `STUDENT` (backwards compatible)
- [ ] Create Prisma migration: `npx prisma migrate dev --name add-user-role`
- [ ] Update `app/api/settings/route.ts` to read/write `role`
- [ ] Update `types/index.ts` to include `role` in settings types

### 1.2 Role-Based Label Map

- [ ] Create `lib/role-labels.ts` — a mapping of role → UI labels:

```typescript
export const ROLE_LABELS = {
  STUDENT: {
    scheduleItem: 'Lecture',
    scheduleItems: 'Lectures',
    fixedBlocks: 'Class Schedule',
    activeDays: 'University Days',
    restDays: 'Rest Days',
    deadlineLabel: 'Exam',
    deadlinesLabel: 'Exams',
    workLabel: 'Study',
    focusBlocks: 'Study Blocks',
    courseLabel: 'Course',
    calendarCategory: 'university',
    emptySchedule: 'No classes today',
    scheduleDescription: 'Days when you have university classes',
    restDescription: 'Days when no study goals are scheduled',
  },
  PROFESSIONAL: {
    scheduleItem: 'Meeting',
    scheduleItems: 'Meetings',
    fixedBlocks: 'Work Schedule',
    activeDays: 'Work Days',
    restDays: 'Off Days',
    deadlineLabel: 'Deadline',
    deadlinesLabel: 'Deadlines',
    workLabel: 'Work',
    focusBlocks: 'Focus Blocks',
    courseLabel: 'Skill Track',
    calendarCategory: 'work',
    emptySchedule: 'No meetings today',
    scheduleDescription: 'Days when you have work commitments',
    restDescription: 'Days when no work goals are scheduled',
  },
  FREELANCER: {
    scheduleItem: 'Client Block',
    scheduleItems: 'Client Blocks',
    fixedBlocks: 'Client Schedule',
    activeDays: 'Active Days',
    restDays: 'Off Days',
    deadlineLabel: 'Deliverable',
    deadlinesLabel: 'Deliverables',
    workLabel: 'Deep Work',
    focusBlocks: 'Deep Work Blocks',
    courseLabel: 'Skill Track',
    calendarCategory: 'client',
    emptySchedule: 'No client blocks today',
    scheduleDescription: 'Days when you have client commitments',
    restDescription: 'Days when no goals are scheduled',
  },
  HOBBYIST: {
    scheduleItem: 'Event',
    scheduleItems: 'Events',
    fixedBlocks: 'Weekly Schedule',
    activeDays: 'Active Days',
    restDays: 'Rest Days',
    deadlineLabel: 'Milestone',
    deadlinesLabel: 'Milestones',
    workLabel: 'Practice',
    focusBlocks: 'Practice Blocks',
    courseLabel: 'Learning Track',
    calendarCategory: 'personal',
    emptySchedule: 'No events today',
    scheduleDescription: 'Days when you have scheduled commitments',
    restDescription: 'Days when no goals are scheduled',
  },
}
```

- [ ] Create `hooks/useRoleLabels.ts` hook that reads role from settings and returns the label set

### 1.3 Apply Role Labels to UI Components

- [ ] `app/settings/page.tsx` — "University Days" → role label, "Rest Days" description
- [ ] `components/ScheduleSection.tsx` — "No classes today" → role label
- [ ] `components/CalendarExport.tsx` — "Study Blocks", "Classes/Week", "University" button, export toasts
- [ ] `components/CalendarExport.tsx` — iCal `category: 'university'` → role label
- [ ] `components/ExamCountdownSection.tsx` — "Exam" → role label
- [ ] `components/exam/ExamComponents.tsx` — Exam types (mid/final → role-appropriate types)
- [ ] `components/DashboardGrid.tsx` — "Exam Countdown" section title
- [ ] `components/QuickAddFloatingBar.tsx` — Goal type `EXAM` → role label
- [ ] `lib/planner/adaptive-planner.ts` — `DAILY_STUDY_MINUTES`, log messages
- [ ] `lib/ical-export.ts` — `category: 'university'`

---

## Phase 2: Database Renames (Prisma Migration)

Rename student-specific models and fields to generic equivalents.

### 2.1 Model Renames

- [ ] `Exam` → `Deadline`
  - [ ] `examDate` → `dueDate`
  - [ ] `examType` → `deadlineType` (values: "milestone", "deliverable", "review", "assessment")
  - [ ] `subject` → `name`
  - [ ] Update all foreign keys and relations
- [ ] `TechnicalCourse` → `SkillTrack`
  - [ ] `TechnicalCourseProgress` → `SkillTrackProgress`
  - [ ] `TechnicalCourseStreak` → `SkillTrackStreak`
  - [ ] Update all foreign keys and relations
- [ ] `universityDays` → `activeDays` in `UserSettings`

### 2.2 API Route Updates

- [ ] `app/api/exams/route.ts` → rename to `app/api/deadlines/route.ts`
- [ ] `app/api/technical-courses/route.ts` → rename to `app/api/skill-tracks/route.ts`
- [ ] Update all fetch calls in components to use new endpoints
- [ ] `app/api/settings/route.ts` — `universityDays` → `activeDays`

### 2.3 Component Updates

- [ ] `components/ExamCountdownSection.tsx` → rename to `DeadlineTracker.tsx`
- [ ] `components/exam/ExamComponents.tsx` → rename to `deadline/DeadlineComponents.tsx`
- [ ] Update imports across all files
- [ ] `types/index.ts` — `Exam` → `Deadline`, `ExamWithCountdown` → `DeadlineWithCountdown`

### 2.4 Service Layer Updates

- [ ] `lib/services/schedule.ts` — `DEFAULT_UNIVERSITY_DAYS` → `DEFAULT_ACTIVE_DAYS`
- [ ] `lib/planner/adaptive-planner.ts` — all `study` variable names → `work`
- [ ] `app/actions.ts` — technical course streak computation
- [ ] `prisma/seed.ts` — update demo data

### 2.5 Migration & Testing

- [ ] Run `npx prisma migrate dev --name rename-student-models`
- [ ] Verify no data loss
- [ ] Test all CRUD operations on renamed models

---

## Phase 3: Fixed Schedule Input (Time-Block Awareness)

Let users enter their recurring fixed commitments with clock times. The planner displays them and schedules around them.

### 3.1 Enhance ScheduleItem Model

- [ ] Add `isFixed` Boolean to `ScheduleItem` (default: true for manually entered items)
- [ ] Add `category` String field (e.g., "work", "class", "client", "personal")
- [ ] Ensure `startTime` and `endTime` are required for fixed items
- [ ] Create Prisma migration

### 3.2 Schedule Input UI

- [ ] Create `components/ScheduleEditor.tsx` — form for adding/editing fixed time blocks:
  - Day of week selector (multi-select)
  - Start time / end time (time inputs)
  - Label (e.g., "Work", "Lecture: Math 101", "Client Call")
  - Optional: color/category picker
- [ ] Embed `ScheduleEditor` in Settings page inside Super-Card 1
- [ ] Show existing schedule items as editable chips/cards with delete option

### 3.3 Weekly Planner Display

- [ ] Update `WeeklyPlanner.tsx` to show fixed blocks as gray/locked blocks in day columns
- [ ] Fixed blocks visually distinct (different color, lock icon, no drag)
- [ ] Show time labels on fixed blocks (e.g., "09:00 - 17:00 Work")

### 3.4 Planner Logic: Time-Aware Budget

- [ ] Update `computeScheduleLoad()` to calculate **available windows** per day
  - Subtract fixed block time ranges from the day
  - If fully booked (no windows >= 30 min), skip the day
  - If partially booked, only count available minutes toward budget
- [ ] Update `DayCapacity` type to include `availableWindows: { start: number, end: number }[]`
- [ ] Log which windows are used when placing focus blocks

### 3.5 Calendar Export Updates

- [ ] Export fixed blocks as timed events in iCal
- [ ] Category matches role label (university/work/client/personal)

---

## Phase 4: Onboarding Role Selection

### 4.1 Onboarding Flow Update

- [ ] Add role-selection step after welcome screen in `OnboardingFlow.tsx`:
  - Title: "What describes you best?"
  - Options: Student, Professional, Freelancer, Hobbyist
  - Each with icon + description
  - Selection saves to `role` in UserSettings
- [ ] Based on role, pre-configure default section visibility
- [ ] Update rest of onboarding tour to use role-appropriate labels

### 4.2 Section Visibility Defaults by Role

- [ ] Define defaults:
  ```
  STUDENT:      hidden = ['prayer'] (unless enabled)
  PROFESSIONAL: hidden = ['prayer']
  FREELANCER:   hidden = ['prayer']
  HOBBYIST:     hidden = ['prayer']
  ```
- [ ] Apply when creating new UserSettings
- [ ] Allow users to show/hide any section regardless of role

---

## Phase 5: Planner Improvements (Fix Known Limitations)

Fix all known issues with the adaptive planner.

### 5.1 Fix `averageCompletionLast4Weeks` (Currently a Lie)

**Problem:** `averageCompletionLast4Weeks` is set to `lastWeekCompletionRate`, not a true rolling average.

**Fix:**
- [ ] In `buildPerformanceContext()` (`app/api/weekly-plan/route.ts`), fetch last 4 weeks of `WeeklyPlan` records
- [ ] Calculate true average: `sum(completionRate for weeks N-3 to N) / 4`
- [ ] If fewer than 4 weeks exist, average what's available
- [ ] Use this real average in burnout detection and intensity calculations

### 5.2 Add Cross-Day Drag-and-Drop

**Problem:** Users can reorder blocks within a day but can't move blocks between days.

**Fix:**
- [ ] In `WeeklyPlanner.tsx`, remove the same-day restriction on `onDragEnd`
- [ ] Allow `SortableBlock` to be dropped into different day containers
- [ ] Update `PATCH /api/blocks/reorder` to accept day changes (update `dayOfWeek` and `date`)
- [ ] Add visual feedback: highlight valid drop targets across all days
- [ ] Recalculate cognitive load barometer for both source and destination days after drop

### 5.3 Persist Weekly Review Reflections

**Problem:** Weekly review saves reflections to `localStorage`, not the database.

**Fix:**
- [ ] Create `WeeklyReflection` model in Prisma:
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
- [ ] Create `app/api/weekly-reflections/route.ts` — GET/POST
- [ ] Update `WeeklyReview.tsx` to POST reflections to API instead of localStorage
- [ ] Load existing reflections when opening review for a past week
- [ ] Create Prisma migration

### 5.4 Dynamic Class Energy Cost

**Problem:** Energy cost is fixed at 40 min/hour regardless of class type (lecture vs lab vs seminar).

**Fix:**
- [ ] Add `energyMultiplier` field to `ScheduleItem` (default: 1.0)
- [ ] Allow users to set energy level per schedule item type:
  - Lecture: 1.0 (40 min/hour)
  - Lab/Workshop: 1.3 (52 min/hour) — more draining
  - Seminar/Discussion: 0.7 (28 min/hour) — less draining
  - Meeting: 0.8 (32 min/hour)
- [ ] Update `computeScheduleLoad()` to use `energyMultiplier` instead of fixed 40

### 5.5 Decouple Buffer Goal from Name

**Problem:** Buffer injection fails silently if user renames "Buffer & Margin Scrap" goal.

**Fix:**
- [ ] Add `isBuffer` Boolean field to `Goal` model (default: false)
- [ ] Mark the buffer goal with `isBuffer: true` instead of relying on name match
- [ ] Update `generateAdaptivePlan()` to find buffer goal by `isBuffer` flag
- [ ] Create Prisma migration
- [ ] Update `app/api/weekly-plan/route.ts` buffer goal creation to set `isBuffer: true`

### 5.6 Improve Recovery Day Detection

**Problem:** Only checks previous 2 days, not a rolling window.

**Fix:**
- [ ] In `shouldBeRecoveryDay()`, check rolling 3-day window instead of just previous day + day-before-yesterday
- [ ] Calculate: if any of the last 3 days had cognitive load >= 12, today is a recovery day
- [ ] Add a "recovery cooldown" — can't have 2 recovery days in a row (unless rest day follows)

### 5.7 Fix Sunday Over-Scheduling

**Problem:** If nothing was scheduled on Sunday historically, it's treated as 100% capacity.

**Fix:**
- [ ] In `buildPerformanceContext()`, if a day has zero scheduled blocks in history, set its completion rate to `null` (unknown) instead of `1.0`
- [ ] In `computeWeekdayCalibration()`, skip days with unknown rates instead of treating them as perfect
- [ ] Sunday (or any rest day) should not get extra capacity just because nothing was scheduled

### 5.8 Improve Manual Completion Time Prompt

**Problem:** The time prompt shows hardcoded `[25, 50, 75]` min options regardless of the block's planned time.

**Fix:**
- [ ] In `TodaysFocus.tsx`, update the quick-pick buttons to include the block's `plannedMinutes` as the first option
- [ ] Example: if block is planned for 45 min, show `[45 min (planned), 25 min, 50 min, 75 min, Custom]`
- [ ] Highlight the planned time option as the default/recommended choice
- [ ] This gives users context about what was planned vs what they actually did

---

## Phase 5B: Streak Redesign (Remove Per-Goal Streaks)

Per-goal streaks are fundamentally broken with irregular schedules. A Mon/Wed/Fri goal can't sustain a "consecutive days" streak. Replace with honest metrics.

### 5B.1 Remove Per-Goal Streak Fields from Schema

- [ ] Remove `currentStreak`, `longestStreak`, `lastWorkedAt` from Goal model
- [ ] Remove streak fields from Habit model (use `completed: Boolean` + `lastCompletedAt` only)
- [ ] Remove streak fields from LearningStreak model
- [ ] Remove streak fields from TechnicalCourseStreak model
- [ ] Remove `StreakSettings` model (streak freezes no longer needed)
- [ ] Create Prisma migration

### 5B.2 Delete Broken Streak Calculator

- [ ] Delete `lib/streak-calculator.ts` entirely (contains broken `calculateStreak` and `checkAndResetStreak`)
- [ ] Delete `lib/utils.ts` deprecated `calculateStreak` wrapper
- [ ] Update all imports across ~10 API routes:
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

- [ ] Add `totalSessionsCompleted Int @default(0)` to Goal model
- [ ] Increment on block completion and focus session end
- [ ] Add `totalSessionsScheduled Int @default(0)` to Goal model (computed from planner)
- [ ] Create a `getGoalCompletionRate(goalId)` helper: `totalSessionsCompleted / totalSessionsScheduled`
- [ ] Update `markGoalWorked()` to increment `totalSessionsCompleted` instead of calculating streak

### 5B.4 Update Goal Service Layer

- [ ] `lib/services/goals.ts` — remove `checkAndResetGoalStreaks()`, remove streak calculation from `getGoals()`
- [ ] `app/api/focus-sessions/route.ts` — remove streak calculation on session end
- [ ] `app/api/blocks/route.ts` — remove `recalculateGoalStreak()` call, use `totalSessionsCompleted` increment instead

### 5B.5 Update UI Components

- [ ] `components/goals/GoalCard.tsx` — replace fire emoji streak badge with "8/10 sessions" or completion rate
- [ ] `components/DailyStreakCard.tsx` — remove outer clay flame (learning streak), keep daily completion streak + check-in streak
- [ ] `components/HabitSection.tsx` — remove streak display, keep completion tracking
- [ ] `components/FocusTimer.tsx` — remove XP streak rewards
- [ ] `hooks/useXP.tsx` — remove streak-based XP bonuses, keep task/session/goal completion XP

### 5B.6 What Stays

- [ ] Daily completion streak (`calculateDailyStreak` in `lib/services/streaks.ts`) — this one works because rest days are bridges
- [ ] Check-in streak (`calculateCheckInStreak`) — simple daily habit, no schedule conflict
- [ ] XP system — already localStorage, no streak dependency
- [ ] Confetti celebrations — keep for completions, remove for streak milestones

### 5B.7 Update Tests

- [ ] Update `tests/unit/streaks-simulation.test.ts` — remove `recalculateGoalStreak` tests
- [ ] Update `tests/unit/utils.test.ts` — remove `calculateStreak` tests
- [ ] Add tests for `getGoalCompletionRate()`

---

## Phase 6: Planner Architecture Improvements

Larger enhancements to make the planner smarter. Note: strict time-slot scheduling (assigning exact clock times to focus blocks) was intentionally excluded — it creates a "missed the window" psychology where users skip tasks if they're even a few minutes late. The budget + windows model (Phase 3) is the right level of structure.

### 6.1 Multi-Week Planning

- [ ] Currently each week is planned independently
- [ ] Add semester/project-level view: "I have 8 weeks to finish this course"
- [ ] Distribute workload evenly across weeks based on deadline proximity
- [ ] Show progress toward long-term goals, not just this week

### 6.2 Energy-Aware Scheduling

- [ ] Track energy patterns from focus session data (when does the user do their best work?)
- [ ] Schedule HEAVY goals during peak energy windows
- [ ] Schedule RECOVERY/SECONDARY goals during low-energy windows
- [ ] Learn from completion data: if user always skips afternoon blocks, reduce afternoon scheduling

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
| Phase 7 (Polish) | Phases 0-6 | 2-3 hours |

**Total estimated: 25-32 hours**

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
