# Phase 5 Implementation Specification — Living Loop Closure

**Status:** 🔒 LOCKED CONTRACT (Approved by Product Owner)  
**Parent Commit:** `802e07c` on `main` (Working tree clean, all 177 Vitest + 36 Playwright green)  
**Assigned Implementer:** MiMo  
**Reviewer & Gatekeeper:** Gemini (Architect)

---

## 1. Mission & Architectural Directive

Phase 5 completes and closes the foundational feedback loop of Kadence:

$$\text{Intention (Today / Goals)} \longrightarrow \text{Action (Todo / Habit)} \longrightarrow \text{Focus / Reflection} \longrightarrow \text{Review (Week / Stats)} \longrightarrow \text{Growth (AI / Streaks)}$$

In Phases 1–4, we established the relational spine (Goals ↔ Todos ↔ Blocks), the responsive Today grid, the Focus Desk with note capture, and the vector Journal canvas. Phase 5 connects user actions and reflections into **Analytics & Stats**, **Weekly Reviews**, and **Habit Streaks** without introducing new parallel data stores or regressions.

---

## 2. Non-Negotiable Prohibitions (Hard Rejection on Any Breach)

1. **NO Schema Alterations:** `prisma/schema.prisma` is locked. Do not add, modify, or drop models, columns, enums, or migrations.
2. **NO Focus Timer Engine Modifications:** `hooks/useFocusTimer.tsx` and `lib/focus-timer/*` are locked. Do not modify timer tick, timestamp, or mathematical state logic.
3. **NO Today Grid Regressions:** `TodayGrid.tsx` and responsive 3-column CSS Grid layout mechanics are locked.
4. **NO Journal Canvas Regressions:** `app/journal/lib/stroke-math.ts`, `JournalCanvas.tsx`, and `useJournalDrawing.ts` are locked.
5. **NO Auth / Middleware Modifications:** `lib/auth.ts` and `proxy.ts` are locked.
6. **NO New Parallel Sources of Truth:** No client-only habit state, no `localStorage` analytics, no parallel weekly state stores. All features must consume and persist to canonical database models.
7. **NO AI Algorithm Rewrites:** `lib/ai-analysis.ts` is strictly out of scope. Do not redesign, retrain, or rewrite analysis heuristics; data plumbing only.

---

## 3. Authorized Touch Matrix

| Target File | Action | Purpose & Scope |
|---|---|---|
| `app/api/focus-sessions/route.ts` | **Modify** | Eager-load canonical `goal: { select: { id, name, color } }` and `todo: { select: { id, title } }` in `GET` handler. |
| `components/AnalyticsDashboard.tsx` | **Modify** | Prioritize canonical `goal` relation; surface linked `todoTitle` and `note` preview in Recent Focus Sessions. |
| `components/AIInsights.tsx` | **Modify** | Remove `localStorage` calls; consume `/api/daily-streak?type=status`; resolve `goalName` via canonical relation. Zero changes to analysis algorithms. |
| `app/week/page.tsx` | **Modify** | Pass explicit calendar date `weekStart` (`YYYY-MM-DD`) prop to `<WeeklyReview />`. |
| `components/planner/WeeklyReview.tsx` | **Modify** | Accept `weekStart: string`; pass `weekStart` to reflection API; surface week's actual focus hours and completed task counts. |
| `app/api/weekly-reflections/route.ts` | **Modify** | Enforce strict `YYYY-MM-DD` date validation; parse UTC midnight to eliminate timezone drift; log idempotent `WEEKLY_REFLECTION` activity (at most 1 per week). |
| `app/api/habits/route.ts` | **Modify** | Concurrency-safe atomic `HABIT_COMPLETED` activity logging on `false → true` transition; no-op on uncheck or repeated check. |
| `components/HabitSection.tsx` | **Modify** | Optimistically append new habit to local state on creation without requiring page reload. |
| `app/api/stats/route.ts` | **Modify** | Count habit completions in `weeklyData` without double-counting against ActivityLog. |
| `tests/unit/analytics-relational.test.ts` | **NEW** | Vitest: verify relation prioritization, task carry, note surface, and AI session mapping. |
| `tests/unit/weekly-reflections.test.ts` | **NEW** | Vitest: strict calendar-date contract, idempotency, UTC day boundary. |
| `tests/unit/habits-activity.test.ts` | **NEW** | Vitest: habit creation state append, atomic toggle idempotency rules. |
| `tests/e2e/analytics-habit-review.spec.ts` | **NEW** | Playwright: 4 deterministic cross-domain integration tests. |

---

## 4. Architectural Invariants & Behavioral Contracts

### Pillar 1: Analytics & AI Insights Relational Spine Alignment
1. **Authoritative Relational API Contract:**
   - In `app/api/focus-sessions/route.ts`, the `GET` endpoint must include populated relations for `goal` (`id`, `name`, `color`) and `todo` (`id`, `title`).
2. **Canonical Relation Prioritization:**
   - In `components/AnalyticsDashboard.tsx`, focus session mapping must resolve goal names strictly by the canonical priority:
     $$\text{Canonical goal relation} \longrightarrow \text{goalId map} \longrightarrow \text{legacy tag fallback} \longrightarrow \text{null ('General')}$$
   - Legacy `tag` is strictly a read-only compatibility fallback for historical records and must never be a new dependency.
3. **Task & Note Surface:**
   - In the "Recent Focus Sessions" display, when a session has an associated task (`todoTitle`), it must be displayed alongside the goal name.
   - When a session has a reflection note (`note`), a preview or badge must be rendered to visually reconnect the session to the Living Journal.
4. **AI Insights Real Data Plumbing:**
   - Discard all `localStorage` reads (`dailyCheckIns`).
   - Query actual check-ins / completions from `/api/daily-streak?type=status` and map them into the required `DailyCheckIn[]` format.
   - Map sessions using the canonical `goal` relation before passing to `analyzeProductivity`.
   - Do NOT modify `lib/ai-analysis.ts`.

---

### Pillar 2: Weekly Review & Reflection Calendar Contract
1. **Strict Calendar-Date Contract (`YYYY-MM-DD`):**
   - The `/api/weekly-reflections` endpoint must strictly enforce that `week` (GET) and `weekStart` (POST) conform to the calendar-date format `YYYY-MM-DD`.
   - Any malformed string (e.g., CUIDs, non-date text, malformed month/day) must be rejected with HTTP 400 Bad Request.
2. **UTC Calendar Midnight Normalization:**
   - `weekStart` represents an absolute calendar date, not a localized timestamp.
   - Parsing must construct a UTC midnight `Date` instance (`00:00:00.000Z`) to ensure query lookup against `userId_weekStart` is deterministic and immune to local timezone day-drift.
3. **Component Contract & Aggregation:**
   - `app/week/page.tsx` must pass `weekStart` formatted as `YYYY-MM-DD` to `<WeeklyReview />`.
   - `WeeklyReview.tsx` must use this `weekStart` string for fetching and saving reflections.
   - `WeeklyReview.tsx` must aggregate and display the week's actual focus hours (from `/api/focus-sessions`) alongside planned block metrics.
4. **Reflection Activity Idempotency:**
   - Saving a reflection must create an `ActivityLog` event with `action: 'WEEKLY_REFLECTION'`.
   - A user saving or updating the same week's reflection multiple times must produce **at most one** `WEEKLY_REFLECTION` activity event.

---

### Pillar 3: Habit Loop & Streak Engine Integration
1. **Instant UI Feedback on Creation:**
   - In `components/HabitSection.tsx`, upon successful creation API response, the newly created habit returned by the server must be immediately appended to local state so it renders without a page reload.
2. **Habit Completion State Semantics:**
   - `false → true`: Habit is marked completed, `lastCompletedAt` is updated, and an activity log is triggered.
   - `true → false`: Habit is marked incomplete. No activity log is created.
   - Repeated `true → true`: Duplicate completion requests must not log redundant activity.
3. **Concurrency-Safe Idempotency:**
   - The habit completion activity trigger must be safe against simultaneous concurrent requests.
   - Implementers must use an **atomic database-level conditional state transition** (such as updating conditionally where `completed == false`) so that exactly one request wins the transition race and is granted permission to log activity. Read-then-write checks alone are not acceptable.
4. **Non-Double-Counting Stats Aggregation:**
   - In `/api/stats`, `activityHistory` automatically reflects `HABIT_COMPLETED` and `WEEKLY_REFLECTION` through `ActivityLog`.
   - In `weeklyData`, completed habits must be counted from the `Habit` model directly for the specified week.
   - Do NOT count habits from both `Habit` and `ActivityLog` in `weeklyData`. Exactly one data source must be used per metric.

---

## 5. Test Strategy & Acceptance Gates

### Acceptance Gates (All 6 Required in Single Pass)
1. `npx prisma validate`: Exit 0 (schema untouched).
2. `npx tsc --noEmit`: 0 TypeScript errors.
3. `npm run lint`: 0 ESLint errors/warnings.
4. `npx vitest run --no-file-parallelism`: **100% green (Baseline 177 + all new Phase 5 tests)**.
5. `npx playwright test`: **40/40 passing (36 baseline + 4 new Phase 5 tests)**.
6. `npm run build`: Exit 0 (all 93 routes compiled successfully).

### Vitest Unit Tests
1. **`tests/unit/analytics-relational.test.ts`**:
   - Verify resolution hierarchy: `goal.name` takes priority over `goalId` map, which takes priority over legacy `tag`.
   - Verify task title and reflection note pass through session mapping.
   - Verify AI analysis inputs receive correctly formatted sessions without `localStorage`.
2. **`tests/unit/weekly-reflections.test.ts`**:
   - Rejects non-date strings (`clx123...`, `2026-1-5`, `invalid-date`) with HTTP 400.
   - Accepts valid `YYYY-MM-DD` and normalizes to UTC midnight without day drift.
   - Verifies upsert binds cleanly to `userId_weekStart`.
   - Verifies idempotency: 3 consecutive saves of the same reflection produce exactly 1 `ActivityLog` entry.
3. **`tests/unit/habits-activity.test.ts`**:
   - Verifies `false → true` creates an `ActivityLog` entry with action `HABIT_COMPLETED`.
   - Verifies `true → false` does not create an `ActivityLog`.
   - Verifies concurrent duplicate `completed: true` requests on the same day create at most 1 `ActivityLog` entry.
   - Verifies habit creation API returns the complete created habit object for immediate state append.

### Playwright E2E Tests (`tests/e2e/analytics-habit-review.spec.ts`)
*All tests use deterministic fast-forward fixtures / controlled clock — **zero production timer waiting**.*
1. **`analytics-relational-spine`**: Complete focus session with task + goal -> navigate to `/stats` -> verify session is under Goal name (not "General") and displays Todo title and note preview.
2. **`weekly-review-persistence`**: Navigate to `/week` -> open reflection modal -> enter reflection notes -> save -> reload page -> verify reflection text persists and loads without 500 errors.
3. **`habit-optimistic-creation`**: Navigate to Today/Habits -> add habit -> verify habit item immediately appears in DOM without reload.
4. **`habit-activity-contribution-flow`**: Toggle habit complete -> navigate to `/stats` -> verify activity heatmap registers completed habit activity -> untoggle habit -> verify no phantom duplicates.

### Regression Invariant Suites
All existing 36 tests must pass untouched:
- `tests/e2e/today-layout.spec.ts` (16 tests)
- `tests/e2e/focus-relational.spec.ts` (4 tests)
- `tests/e2e/journal-canvas.spec.ts` (16 tests)

---

## 6. Execution Instructions for MiMo

1. Implement code changes strictly within the Authorized Touch Matrix.
2. Author Vitest unit tests and Playwright E2E tests to satisfy all invariants.
3. Run and verify all 6 quality gates in order.
4. Commit changes to `main`:
   ```bash
   git commit -m "feat(analytics): Phase 5 living loop closure, weekly review date contract & idempotent habit activity"
   ```
5. Report results with diffstat, test outputs, and evidence for independent review.
