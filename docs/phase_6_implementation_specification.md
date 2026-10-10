# Phase 6 Implementation Specification — API Query Efficiency & Codebase Hygiene

**Status:** 🔒 LOCKED IMPLEMENTATION SPECIFICATION (Approved by Product Owner)  
**Parent Baseline:** `87ac031` on `main` (Frozen, verified, clean working tree)  
**Assigned Implementer:** MiMo  
**Architect & Reviewer:** Gemini  

---

## 1. Mission & Architectural Directive

Phase 6 hardens Kadence by addressing two specific technical debts identified after the Living Loop closure:
1. **API Query Scalability (6A):** Eliminating client-side over-fetching in weekly review workflows by introducing date-bounded server-side filtering on `/api/focus-sessions` and `/api/todos`.
2. **Navigation Consolidation & Pruning (6B):** Deleting three proven-unused legacy navigation components to eliminate structural ambiguity, establishing `SideNav` (desktop) and `BottomDock` (mobile) as the single authoritative navigation architecture.

---

## 2. Non-Negotiable Prohibitions (Hard Rejection on Any Breach)

1. **NO Schema Alterations:** `prisma/schema.prisma` is locked. Zero migrations, model removals, or column alterations.
2. **NO Modifications to Collaborations:** The `Collaborations` subsystem (`app/collaborations/**`, `app/api/collaborations/**`, `lib/services/collaborations.ts`, `tests/integration/collaborations.integration.test.ts`) is an intact standalone feature linked from profile. It remains **completely untouched**.
3. **NO Modifications to `/api/analytics`:** Leave `app/api/analytics/route.ts` and `lib/services/analytics.ts` completely untouched.
4. **NO Focus Timer Engine Modifications:** `hooks/useFocusTimer.tsx` and `lib/focus-timer/*` remain locked.
5. **NO Today Grid Regressions:** `TodayGrid.tsx` and responsive layout mechanics remain locked.
6. **NO Journal Canvas Regressions:** `app/journal/lib/stroke-math.ts`, `JournalCanvas.tsx`, and `useJournalDrawing.ts` remain locked.
7. **NO Auth / Middleware Modifications:** `lib/auth.ts` and `proxy.ts` remain locked.
8. **NO PWA / Push Overhauls:** Push notifications and service workers remain untouched.
9. **NO AI Heuristic Alterations:** `lib/ai-analysis.ts` remains locked.
10. **NO Unrelated Navigation Redesign or Styling:** No CSS changes or restyling of `SideNav` or `BottomDock`.

---

## 3. Authorized Touch Matrix

| Target File | Action | Purpose & Scope |
|---|---|---|
| `app/api/focus-sessions/route.ts` | **Modify** | Add `from` and `to` query parameters with strict calendar-date validation, inclusive boundaries, explicit limit enforcement, and 100% baseline compatibility when absent. |
| `app/api/todos/route.ts` | **Modify** | Add `from` and `to` query parameters filtering `completedAt` with strict calendar-date validation, inclusive boundaries, null handling, and 100% baseline compatibility when absent. |
| `components/planner/WeeklyReview.tsx` | **Modify** | Update `fetchStats` to pass exact calendar 7-day bounds (`from` and `to`) to both endpoints; eliminate `limit=500` correctness ceiling. |
| `components/MainNav.tsx` | **DELETE** | Proven dead code (0 imports across repository, verified pre-deletion). |
| `components/NavigationBar.tsx` | **DELETE** | Proven dead code (0 imports across repository, verified pre-deletion). |
| `components/BottomNav.tsx` | **DELETE** | Proven dead code (0 imports across repository, verified pre-deletion). |
| `tests/unit/api-focus-sessions-dates.test.ts` | **NEW** | Vitest: API-level route tests covering the full boundary & regression test matrix. |
| `tests/unit/api-todos-dates.test.ts` | **NEW** | Vitest: API-level route tests covering the full boundary & regression test matrix. |

---

## 4. Architectural Invariants & Behavioral Contracts

### Pillar 6A: Date-Bounded API Endpoints & Consumer Migration

#### 4.1 Strict Calendar-Date Contract & Validation Rules
1. **Format & Calendar Validity:**
   - Both `from` and `to` represent absolute UTC calendar dates and must strictly conform to `YYYY-MM-DD` (regex: `/^\d{4}-\d{2}-\d{2}$/`).
   - Timestamps, localized formats, or partial dates (e.g. `2026-10-05T12:00:00Z`, `10/05/2026`, `2026-1-5`) are strictly forbidden.
   - Strict calendar-day validity must be enforced:
     - Leap years: `2024-02-29` is valid; `2026-02-29` is invalid.
     - Month bounds: `2026-02-30`, `2026-04-31`, `2026-13-01` are invalid.
   - Validation helper must construct `Date.UTC(year, month - 1, day)` and verify `date.getUTCFullYear() === year`, `date.getUTCMonth() === month - 1`, `date.getUTCDate() === day`.
2. **Parameter Independence & Presence:**
   - `from` and `to` are independently optional:
     - `from` only: valid (filters records $\ge \text{from}$).
     - `to` only: valid (filters records $\le \text{to}$).
     - `from` and `to`: valid (filters records $\text{from} \le \text{record} \le \text{to}$).
     - Neither provided: valid (triggers 100% baseline legacy behavior).
   - Empty supplied parameters (e.g. `?from=` or `?to=`) are treated as **invalid** and must return HTTP 400.
3. **Range Ordering:**
   - When both `from` and `to` are supplied and $\text{from} > \text{to}$, the request must be rejected with HTTP 400 Bad Request.
4. **Boundary Normalization (Inclusive Window):**
   - `from` normalizes to UTC midnight: `YYYY-MM-DDT00:00:00.000Z`.
   - `to` normalizes to UTC end-of-day: `YYYY-MM-DDT23:59:59.999Z`.
   - Both boundaries are **strictly inclusive**:
     - A record at `YYYY-MM-DDT00:00:00.000Z` on `from` is INCLUDED.
     - A record at `YYYY-MM-DDT23:59:59.999Z` on `to` is INCLUDED.
     - A record at `from - 1ms` is EXCLUDED.
     - A record at `to + 1ms` is EXCLUDED.
5. **Error Response Schema:**
   - Validation failure returns HTTP 400: `{ success: false, error: '<descriptive message>' }`.

#### 4.2 `/api/focus-sessions` Route Contract & Pagination Policy
1. **Target Field:** Filters against `createdAt` (backed by existing schema index `@@index([userId, createdAt])`).
2. **Limit & Pagination Policy (Explicit Limit Always Respected):**
   - **Explicit `limit` Rule:** Whenever a client passes an explicit `limit` parameter (e.g. `?limit=10`), that limit **MUST ALWAYS BE RESPECTED** (`take: limit`), regardless of whether date parameters are present, absent, or fully bounded. It must never be silently bypassed or ignored.
   - **Case 1: No Date Bounds (`from` and `to` omitted):**
     - Exactly preserve baseline `87ac031` behavior: `take: limit` where `limit = parseInt(searchParams.get('limit') || '20')`.
     - Preserves existing default limit of 20, existing ordering (`createdAt: 'desc'`), existing auth, and existing stats calculation.
   - **Case 2: Fully Bounded Window (Both `from` AND `to` present):**
     - If client supplies explicit `limit`: apply `take: limit`.
     - If client omits `limit`: do NOT apply default 20 or 500 ceiling; return **all matching records** within the bounded window. This guarantees Weekly Review never undercounts.
   - **Case 3: Open-Ended Date Bound (`from` only OR `to` only):**
     - If client supplies explicit `limit`: apply `take: limit`.
     - If client omits `limit`: apply safe default limit of 20 to prevent unbounded table scans.
3. **Relation Payloads:** Retains eager-loaded `goal` (`id`, `name`) and `todo` (`id`, `title`) as established in Phase 5.

#### 4.3 `/api/todos` Route Contract
1. **Target Field:** Filters against `completedAt`.
2. **Null Semantics & Filter Interaction:**
   - When `from` and/or `to` are supplied:
     - Records with `completedAt === null` (incomplete tasks) must NEVER match a date range filter.
     - When `filter=completed` (or when querying completed items with date bounds):
       `where.isCompleted = true` and `where.completedAt = { ...(from ? { gte: fromDate } : {}), ...(to ? { lte: toDate } : {}) }`.
     - When `filter=active`: `where.isCompleted = false` (returns active tasks; date filter does not apply or yields empty if completed date requested).
     - When `filter=all` without dates: exactly preserves baseline `87ac031` behavior.
3. **Backward Compatibility:** Omitting date parameters preserves 100% existing response shape, filtering, and ordering.

#### 4.4 `WeeklyReview.tsx` Consumer Migration & Calendar Date Semantics
1. **Calendar Date Calculation (No Local Timezone Skew):**
   - In `components/planner/WeeklyReview.tsx`, `weekStart` is received as an absolute calendar date string (`YYYY-MM-DD`, e.g. `2026-10-05`).
   - The end of the week (`weekEnd`) must be calculated by parsing `[y, m, d]` from `weekStart`, adding 6 days via UTC calendar math (`Date.UTC(y, m - 1, d + 6)`), and formatting back to `YYYY-MM-DD`.
   - Do NOT use local `new Date(...)` or `toLocaleDateString()` which skew date strings based on browser timezone offsets.
2. **Bounded Queries Without Arbitrary Ceilings:**
   - Update fetch calls:
     ```ts
     fetch(`/api/focus-sessions?from=${weekStart}&to=${weekEnd}`)
     fetch(`/api/todos?filter=completed&from=${weekStart}&to=${weekEnd}`)
     ```
   - Omit `limit=500`. The server returns all matching records for the weekly window without arbitrary truncation.
   - Calculate weekly focus minutes and task completions directly from the bounded response.

---

### Pillar 6B: Navigation Consolidation & Pruning

#### 4.5 Pre-Deletion Evidence Protocol (Strict Requirement)
Immediately prior to deleting `MainNav.tsx`, `NavigationBar.tsx`, and `BottomNav.tsx`, MiMo must verify and provide concrete evidence that:
1. A repository-wide grep confirms zero imports or references across all `app/**`, `components/**`, `lib/**`, and `tests/**`.
2. Zero dynamic imports (`next/dynamic` or `import(...)`) reference these components.
3. `SideNav.tsx` remains the authoritative desktop navigation in `components/AppShell.tsx`.
4. `BottomDock.tsx` remains the authoritative mobile navigation in `components/AppShell.tsx`.
5. All 7 core destinations (Today, Week, Focus, Goals, Journal, Analytics, Settings) remain accessible.
6. **Hard Stop Guard:** If ANY active reference or import is discovered, MiMo must **STOP and report immediately** rather than deleting the file or editing outside the touch matrix.

#### 4.6 Authorized Deletions
- Delete `components/MainNav.tsx`.
- Delete `components/NavigationBar.tsx`.
- Delete `components/BottomNav.tsx`.

---

## 5. Required Acceptance Test Matrix (Vitest)

MiMo must author two new unit test suites:
- `tests/unit/api-focus-sessions-dates.test.ts`
- `tests/unit/api-todos-dates.test.ts`

The test suites must cover these distinct test categories with independent assertions (reporting actual test counts, not an arbitrary fixed number):

| Category | Description & Test Requirements |
|---|---|
| **1. Valid lower bound (`from` only)** | Filters out records before `fromT00:00:00.000Z`; keeps records on or after. Safe default limit (20) applies if limit omitted. |
| **2. Valid upper bound (`to` only)** | Filters out records after `toT23:59:59.999Z`; keeps records on or before. Safe default limit (20) applies if limit omitted. |
| **3. Inclusive start boundary** | Record created exactly at `YYYY-MM-DDT00:00:00.000Z` is included. |
| **4. Inclusive end boundary** | Record created exactly at `YYYY-MM-DDT23:59:59.999Z` is included. |
| **5. Strict boundary exclusion (-1ms)** | Record at `from - 1ms` (`YYYY-MM-(DD-1)T23:59:59.999Z`) is strictly excluded. Tested independently. |
| **6. Strict boundary exclusion (+1ms)** | Record at `to + 1ms` (`YYYY-MM-(DD+1)T00:00:00.000Z`) is strictly excluded. Tested independently. |
| **7. Invalid format rejection** | Malformed strings (`2026-10-5`, `invalid`, `10/05/2026`, ISO timestamps with time component) return HTTP 400. |
| **8. Empty parameter rejection** | `?from=` or `?to=` returns HTTP 400 with a descriptive error. |
| **9. Impossible calendar day rejection** | `2026-02-30`, `2026-04-31`, `2026-13-01` return HTTP 400. |
| **10. Reversed range rejection** | `from=2026-10-10&to=2026-10-05` returns HTTP 400. |
| **11. Leap-day validation** | `2024-02-29` is valid (HTTP 200); `2026-02-29` is invalid (HTTP 400). Tested independently. |
| **12. Explicit limit respected** | Explicit `limit` (e.g. `?from=...&to=...&limit=5`) is strictly honored (`take: 5`) and never bypassed. |
| **13. Full bounded window (no limit ceiling)** | When `from` and `to` are provided without `limit`, all records in range are returned without a 20 or 500 cap. |
| **14. Null / Uncompleted filtering** | In `/api/todos`, uncompleted todos (`completedAt: null`, `isCompleted: false`) NEVER match completed date filters. |
| **15. No-date baseline regression** | Requests without dates return existing response shape, default limit (20), ordering (`desc`), and relation payloads. |

---

## 6. Acceptance Gates (All 6 Required in Single Pass)

1. `npx prisma validate`: Exit code 0 (schema 100% untouched).
2. `npx tsc --noEmit`: 0 TypeScript errors (proves zero broken imports from deleted navigation files).
3. `npm run lint`: 0 ESLint errors/warnings.
4. `npx vitest run --no-file-parallelism`: **100% green (Baseline 216 + all new Phase 6 tests)**.
5. `npx playwright test`: **40/40 passing** (all existing 16 Today + 4 Focus + 16 Journal + 4 Phase 5 tests pass untouched).
6. `npm run build`: Exit code 0, all 93 routes compiled successfully.

---

## 7. Mandatory Execution Safeguards for MiMo

1. **Branching:** Create and work on a dedicated branch `phase-6-query-hygiene` from `main` at `87ac031`:
   ```bash
   git checkout -b phase-6-query-hygiene 87ac031
   ```
2. **Pre-Flight Inspection & Verification:** Verify baseline `87ac031` is clean and uncommitted before changing code.
3. **Pre-Deletion Evidence:** Provide grep proof of zero references before deleting any component. Stop on any conflict.
4. **Zero Schema Alterations:** Never touch `prisma/schema.prisma` or generate migrations.
5. **Zero Collateral Edits:** Strictly abide by the Authorized Touch Matrix. Do not clean up or reformat adjacent files.
6. **No Forced Passes:** If any gate fails, diagnose and fix only in-scope code. Never weaken tests or modify protected subsystems.
7. **Stop & Report:** Once all 6 gates pass, stop and report the exact test matrix results, command exit codes, and diffstat for independent Gemini review.
