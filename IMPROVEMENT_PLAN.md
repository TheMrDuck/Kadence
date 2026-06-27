# Learning OS — Full Improvement Plan

*Based on a full read-through of `DOCUMENTATION.md` (1,158 lines). This plan only uses facts stated in that document. Anywhere I am not sure something exists in the real code, I say so instead of guessing.*

---

## 1. Current Website Summary

**What kind of app is this?**
A personal academic/life-management web app ("Learning OS") built for one main use case: helping a student track tasks, goals, focus time, and progress on the way to a July 2026 graduation. It has grown into a large multi-feature platform that also includes social features (friends, leaderboard, messaging), a peer-collaboration/code-review system, gamification (XP, quests, achievements, streak freezes), and several side features (prayer times, language learning, technical course tracking).

**Main features (confirmed in docs):**
- Daily/weekly task and goal tracking with streaks
- Pomodoro-style focus timer with offline persistence
- Weekly plan auto-generation (static vs dynamic goal placement)
- Mood and energy tracking
- AI-style insights/predictions (rule-based pattern analysis, not a real ML model — the doc describes it as factor scoring, not a trained model)
- Achievements (4 tiers, 12+ types) and quests (daily + mastery)
- Peer collaboration workflow: invite → submit → rate → compare → decide a winner
- Social layer: friend search/requests, leaderboard, notifications, direct messages
- 8-week external curriculum import (plans → weeks → projects → tasks)
- Data export (JSON/CSV/iCal), settings, theming, PWA/offline support
- PIN-based authentication with JWT sessions and a password-reset email flow

**Tech stack (confirmed):**
- Next.js 16 (App Router style, given the `app/` folder)
- Prisma ORM + PostgreSQL (hosted on Neon)
- Tailwind CSS
- `jose` for JWT, bcrypt-style PIN hashing
- Recharts (charts), Framer Motion (animation), dnd-kit (drag and drop), Resend (email)
- React hooks for state (no Redux); `localStorage` for timer state and theme prefs
- PWA via service worker + manifest

**Summary in one line:** this is no longer a "daily schedule app" — it is a small SaaS product (planner + gamified social learning platform) being run and maintained by a student team, with the scope of a much larger team's project.

---

## 2. Current Strengths

**Architecture strengths**
- Clear three-layer structure: components → API routes → Prisma/Postgres. This is a standard, understandable pattern.
- A real **service layer** (`lib/services/*.ts`) — business logic is not just dumped into API route files. This is good practice and easier to test than logic embedded in routes.
- Centralized error handling (`lib/api-errors.ts` with typed error classes: Validation, Authentication, Authorization, NotFound, Conflict). This is better than most student projects.
- `requireAuth()` pattern applied consistently across routes, with user-ownership checks — shows security was considered from the start, not bolted on.
- Dedicated `lib/planner/` module for plan generation logic (adaptive planner, priority calculator, recovery detector) — this is a non-trivial scheduling problem and it's been pulled out of the UI layer, which is the right call.

**Feature strengths**
- Streak logic uses UTC dates specifically to avoid timezone bugs — a real bug class in habit-tracker apps, and the docs show it was thought about.
- Focus timer persistence design (localStorage + calculated end-time + cross-tab `StorageEvent` sync) is a genuinely solid pattern for timers that must survive refreshes and multiple tabs.
- Offline queue hook (`useOfflineQueue`) and service worker suggest real PWA effort, not just a manifest file.
- Static vs dynamic goal scheduling for the weekly planner is a thoughtful product idea — recurring fixed commitments vs. flexible work are genuinely different scheduling problems, and treating them differently is correct design.
- Password reset flow follows the standard pattern (token → email → validate → reset) rather than something home-grown and risky.

**Design strengths**
- A defined aesthetic identity ("Living Journal" warm charcoal/cream editorial style) rather than generic dashboard UI — this is a real differentiator if executed consistently.
- Empty states, loading skeletons, and error boundaries (`SectionWrapper`) are explicitly part of the architecture, not afterthoughts.
- Theme system (light/dark/auto + custom accent/secondary colors saved across sessions) is more complete than most personal projects bother with.

---

## 3. Main Problems And Weak Points

### Critical (must fix before any real/graded use)

| # | Problem | Why it's critical |
|---|---|---|
| C1 | **Shared `ACCESS_PIN` env var "default PIN for new users"** | If every new account starts with the *same* PIN value (from an environment variable), any new account is guessable/known until changed. This is a real account-takeover risk and must be replaced with a per-user random PIN/invite flow. |
| C2 | **PIN-only authentication for a multi-user social app** | A short PIN (the reset flow implies password-style PINs, but login is described as PIN-based) is weak compared to email+password+something. Combined with C1, this is the single biggest security risk. |
| C3 | **Token lifetime inconsistency**: access token 1 hour (30 days w/ remember-me) vs. a separately mentioned 7-day refresh token, but no refresh endpoint is listed in the API table. | If there's no `/api/auth/refresh` route, the "refresh token" either doesn't actually exist in code, or users get logged out unexpectedly. This must be confirmed in code — right now the documentation contradicts itself. |
| C4 | **No CSRF protection mentioned**, only CORS. | Cookie-based JWT auth (`auth_token` cookie) is vulnerable to CSRF on state-changing POST/PATCH/DELETE routes unless SameSite cookies + CSRF tokens are confirmed. Docs only mention CORS, which does not stop CSRF. |
| C5 | **Duplicate rate-limit modules**: `lib/rate-limit.ts` and `lib/rateLimit.ts` both exist. | Two files for the same concern is a strong signal that some routes use one and some use the other — meaning rate limiting may be inconsistently applied, which directly weakens the "5 login attempts / 15 min" protection. |
| C6 | **Duplicate component files**: `GoalForm.tsx` exists both at `components/GoalForm.tsx` and `components/goals/GoalForm.tsx`; `DailyAchievements.tsx` is listed twice in the file tree. | This means either dead code is shipping in the bundle, or two different components are quietly diverging, causing bugs where "the form I edited isn't the one that renders." |
| C7 | **`GET /api/reset-streaks` (admin) and `POST /api/reset-streaks` (reset all streaks)** both documented as the same route with two different methods/purposes, described inconsistently. | A route that resets *all* streaks needs to be locked down extremely tightly (admin-only, audited, rate-limited). The doc doesn't say who can call it — if there is no admin role check, any logged-in user could potentially wipe global streak data. |

### Medium priority

| # | Problem | Why it matters |
|---|---|---|
| M1 | **39 database tables / "32 models" comment mismatch** in the schema. | Suggests the schema has grown faster than the documentation, or there are unused/legacy models. Needs an audit pass to find dead tables. |
| M2 | **Feature scope creep**: prayer times, translation tasks, technical course tracking, language learning paths, quests, achievements, leaderboard, messaging, collaboration/code-review — none of these are "daily schedule" features. | For a graduation project being evaluated by a teacher, a sprawling feature set increases bug surface area and dilutes the core value (task/goal/focus tracking). It also makes the app harder to demo clearly in limited time. |
| M3 | **Notification polling every 10 seconds** via `/api/notifications`. | Constant polling from every open client is wasteful on a free/small Postgres tier (Neon) and won't scale past a handful of concurrent users. |
| M4 | **No automated test types beyond "integration tests"** in `tests/integration/`, despite a `TESTING_STRATEGY.md` file existing. | A strategy doc with no matching unit/E2E/accessibility tests means the plan and the implementation have diverged — common in fast-moving student projects. |
| M5 | **Documentation sprawl**: `CLAUDE.md`, `CONTEXT.md`, `GETTING_STARTED.md`, `TESTING_STRATEGY.md`, `QUICK_REFERENCE.md`, `SECURITY_AUDIT_REPORT.md`, `security-remediation-guide.md`, plus this `DOCUMENTATION.md`. | Eight overlapping docs with no clear "read this first" hierarchy. A teacher/evaluator or new contributor won't know which file is authoritative. |
| M6 | **No input validation library mentioned** (e.g., zod). | The error classes exist, but it's unconfirmed whether request bodies are schema-validated before hitting Prisma. Needs code confirmation. |
| M7 | **`audit-output/` and `.copilot/` folders checked into the repo structure.** | These look like generated/session artifacts, not source code, and probably shouldn't be tracked in git. |
| M8 | **Streak reset-on-miss with no grace period besides paid "streak freezes"** | Tying a core motivational mechanic to an XP-cost item adds friction risk — students who miss a day for a legitimate reason (illness, exam) may feel punished, which works against the "graduation support tool" goal. |

### Low priority / polish

| # | Problem |
|---|---|
| L1 | Two separate "Achievements"-style surfaces (`/achievements` page and `DailyAchievements` component) with unclear relationship in the docs. |
| L2 | Widget page (`/widget`) mixes religious feature (prayer times) with todo/habit summary — unclear who this is for, feels bolted on. |
| L3 | No documented dark-mode contrast or accessibility testing despite a full theme system. |
| L4 | No documented image optimization / icon strategy (just `logo.svg` mentioned). |
| L5 | `lib/sounds.ts` (sound effects) and haptics hook exist, but there's no documented "reduce motion / mute sounds" accessibility setting. |

**Note on honesty:** I cannot confirm exact severity of C3, C5, C6, M1, M6 from documentation text alone — these need a direct code read (open the actual files named) before action. I am flagging them as high-confidence *risks based on what's written*, not confirmed bugs.

---

## 4. Product Improvement Plan

**Core idea:** the app currently tries to be five products at once (planner, focus tool, social network, gamified course tracker, collaboration platform). For a project that needs to be gradable and usable by real students, the highest-value move is to make the *core loop* excellent and treat the rest as optional modules.

**Core loop to protect and polish:** Check in → see today's plan → run focus sessions → mark tasks done → see streak/progress → review analytics weekly.

**Suggested user flow changes:**
- **Onboarding:** Add a real first-run flow (there's an `OnboardingFlow.tsx` component already) that does 3 things only: (1) set 2–3 starter goals, (2) pick a daily focus-time target, (3) show the dashboard with a "your plan is ready" state. Skip social/collaboration/quests in onboarding entirely — introduce those later, contextually, after the user has a few days of data.
- **Dashboard reorganization:** Right now the dashboard tries to show check-in, today's blocks, streak, goals, *and* social features all at once. Reorganize into:
  1. **Today** (check-in, today's blocks, focus button) — always on top
  2. **Progress** (streak, goal progress, mood) — second
  3. **Social/Community** (friends, leaderboard) — collapsed by default, opt-in expand
  This matches how habit/planner apps (Things, Todoist, Habitica) order priority: self first, social second.
- **Goals page:** Separate "active focus goals" from "long-term tracked goals" visually — right now priority (low/med/high) and static/dynamic are both shown but it's unclear which matters more to the user at a glance.
- **Analytics:** Keep the 3-tab structure (Insights/Predictions/Health) but add a plain-language one-line summary at the top of each tab ("You're 12% more productive after 9am" instead of just a chart) — this is what makes "AI insights" feel useful instead of decorative.
- **Collaboration & Social:** Keep, but move from "core nav" to a secondary "Community" section. The 5-stage collaboration workflow is well designed — don't change the mechanics, just reduce its visual prominence relative to the personal planner.
- **Things to consider removing or merging for the graded version:**
  - Prayer times — niche, unrelated to "daily schedule for graduation," consider cutting or making a true optional plugin.
  - Language learning + Technical courses + Translation tasks — these three look like three different attempts at the same idea ("track external learning"). Merge into **one** generic "External Learning Tracker" model instead of three separate tables/services.
  - Quests vs. Achievements vs. Streak Milestones — three overlapping gamification systems. Merge into a single "Progress Rewards" system with one data model, to cut both code complexity and user confusion.

---

## 5. UI/UX Redesign Plan

**Goal:** keep the warm charcoal/cream "Living Journal" identity, but make every screen feel intentional, not just styled.

**Layout & spacing**
- Adopt a single 8px spacing scale across the whole app (Tailwind's default `4,8,12,16,24,32,48,64`) and audit existing components for inconsistent padding — easy to introduce when many components were built in different sessions (39 components and 19+ hooks suggest this).
- Cap content width on desktop (e.g., max 1100–1200px) so the "journal page" feel reads like a page, not a stretched dashboard.
- Use a consistent card system: one `Card` component (already exists) with 2–3 defined variants (default, highlighted/streak, muted/empty) instead of ad-hoc styling per feature.

**Typography**
- Pick one serif display font for headers (to support the "journal" feel) and one humanist sans for body/UI text. Define a 5-step type scale (e.g., 13/15/17/22/30px) and apply it everywhere — avoid one-off font sizes per component.
- Use generous line-height (1.5–1.6) for body text to support the editorial feel and improve readability.

**Color & icons**
- Keep warm charcoal/cream as the base, but define the accent system formally: 1 primary accent, 1 semantic success, 1 semantic warning, 1 semantic danger color, each tested for WCAG 2.2 AA contrast against both light and dark backgrounds (current theme system has 9+8 presets — audit all of them for contrast, not just the defaults).
- Use one icon set consistently (pick one: Lucide, Phosphor, or Heroicons) — mixing icon styles across a journal aesthetic breaks the premium feel fast.

**Cards, empty states, loading states, error states**
- Empty states (`EmptyState.tsx` exists) should always include: a short friendly line, a small illustration/icon, and one clear primary action (e.g., "No goals yet — Create your first goal").
- Loading: replace generic skeletons with skeletons shaped like the actual content (card-shaped skeletons for goal cards, list-row skeletons for todos) — this alone makes an app feel far more premium.
- Errors: standardize one error card design used everywhere `SectionWrapper` catches a failure, with a retry button and a muted, non-alarming tone consistent with the journal aesthetic (no harsh red boxes).

**Mobile design**
- Confirm `BottomNav.tsx` covers the 4–5 most-used destinations only (Today, Focus, Goals, Analytics, More) — anything beyond 5 items on mobile bottom nav hurts usability.
- Audit touch target sizes — WCAG 2.2 AA requires effectively 24x24px minimum (44x44px recommended) for all tappable elements, especially drag-and-drop blocks and swipeable items (`SwipeableBlock.tsx`).

**Animation**
- Framer Motion is already used — but every animation (confetti, milestone toasts, wildflower bloom, streak rewards) must respect `prefers-reduced-motion`. Add one shared hook (e.g., `useReducedMotion`) and gate all decorative animation through it.

**Accessibility baked into design (see Section 11 for full plan)**
- Every interactive element needs a visible focus ring that meets contrast requirements — easy to lose when a custom theme system overrides colors.

---

## 6. Architecture Refactor Plan

**What should stay:**
- The 3-layer pattern (components → API → service layer → Prisma) — this is fundamentally correct, keep it.
- `lib/api-errors.ts` centralized error classes — keep and extend (add a generic `RateLimitError` (429) and `ServerError` (500) if not already present).
- `lib/planner/` separation of scheduling logic from UI — keep.

**What should be reorganized:**
- **Consolidate duplicate files first** (`rate-limit.ts`/`rateLimit.ts`, duplicate `GoalForm.tsx`, duplicate `DailyAchievements.tsx` reference) — this is cleanup, not a rewrite, and removes real risk of divergent logic.
- **Group services by domain, not by table.** Currently services map almost 1:1 to Prisma models (goals, habit, todo, exam, learning, etc.) — instead, group into domain folders:
  - `domains/planning/` (goals, subgoals, todos, blocks, schedule, weekly-plan)
  - `domains/focus/` (focus sessions, streaks, mood)
  - `domains/gamification/` (achievements, quests, XP — eventually merged per Section 4)
  - `domains/social/` (friendships, notifications, messages, leaderboard)
  - `domains/collaboration/` (collaborations, submissions, decisions)
  - `domains/learning-extras/` (external plans, courses, language learning — the "optional module" cluster)
  This makes it obvious which files to touch for a given feature, and makes the "optional module" boundary from Section 4 a real code boundary, not just a UI grouping.
- **Shared validation layer:** introduce (or confirm/standardize) one schema-validation approach (e.g., zod) used by *every* API route before it touches Prisma. Right now this is unconfirmed — if it's missing in some routes, that's a real bug risk and a security risk (M6).
- **Shared API handler wrapper:** build one `withApiHandler()` helper that wraps `requireAuth()`, try/catch → `lib/api-errors.ts`, and rate limiting in one place, so each route file is just: validate input → call service → return response. This removes repeated boilerplate across 30+ route files.

**Safe migration plan (so the app doesn't break):**
1. Add the new domain folders alongside the old `lib/services/` files — do not delete anything yet.
2. Move one domain at a time (start with `planning`, the most core), update imports, run the existing integration tests after each move.
3. Only delete the old file location after the new one is confirmed working and a full manual smoke test passes (login → create goal → generate plan → complete a block → check streak).
4. Repeat per domain. Never touch more than one domain per work session — this keeps each change small and revertible.
5. Do the duplicate-file cleanup (rate-limit, GoalForm, DailyAchievements) as Step 0, before any domain move, since those are pure bug-risk removals with no behavior change intended.

---

## 7. Database And Data Model Plan

- **Resolve the 39 tables vs. "32 models" comment mismatch** — run `npx prisma format` and diff the schema against the doc; delete any genuinely unused models (check for zero references in `lib/services/`).
- **Merge overlapping gamification tables**: `Quest` + `QuestCompletion`, `Habit` + `HabitTemplate`, and the achievement system could likely share a more generic `RewardEvent`/`ProgressMilestone` shape instead of fully separate quest/achievement/streak-milestone tables, reducing both schema complexity and duplicated XP-award logic.
- **Merge the three "external learning" clusters**: `TechnicalCourse`/`TechnicalCourseProgress`/`TechnicalCourseStreak`, `LearningPath`/`LearningStreak`, and `TranslationTask` look like three parallel implementations of "track progress on an external learning item." Replace with one generic `ExternalLearningItem` + `ExternalLearningProgress` pair with a `type` enum (`COURSE`, `LANGUAGE`, `TRANSLATION`), unless there's a strong reason in code they must stay separate.
- **Naming consistency:** standardize on one casing convention for table/file names project-wide (the doc shows `rate-limit.ts` vs `rateLimit.ts` — the same inconsistency may exist in the schema; check for naming drift).
- **Indexes:** every foreign key used in a `WHERE` filtered by `userId` (which is most of this schema, since almost every table is per-user) should have a composite index on `(userId, createdAt)` or `(userId, status)` where queries commonly filter — confirm in `schema.prisma` that these exist, since 39 tables with per-user filtering is where missing indexes hurt most as data grows.
- **Multi-user data safety:** since `requireAuth()` returns a user ID, make sure *every* Prisma query in *every* service file includes a `where: { userId }` (or equivalent ownership check through a relation) — this is the single most important thing to verify line-by-line, since a missing ownership filter is a direct cross-user data leak (e.g., one student seeing another's goals).
- **Cross-device sync:** this is already solved correctly by storing everything in Postgres rather than localStorage (confirmed in docs: "all data is stored in database, not localStorage" — only timer/theme state is local, which is correct). No major change needed here; just confirm `FocusSession.deviceId` is actually used to dedupe sessions started on one device and finished on another.
- **Migrations:** confirm the team is using `npx prisma migrate dev` consistently rather than `db push` (the setup guide shows `db push` for initial setup, which is fine for first install, but ongoing schema changes should go through tracked migrations, not push, or schema history will be lost).

---

## 8. API And Backend Plan

- **Standardize REST patterns:** routes are mostly RESTful already (GET/POST/PATCH/DELETE per resource) — good. The inconsistent part is the duplicate-method `/api/reset-streaks` route (GET *and* POST both documented for similar-sounding actions). Split into two clearly separate routes: `GET /api/admin/streaks/status` and `POST /api/admin/streaks/reset`, both gated behind a real admin check.
- **HTTP status codes:** confirm the existing error classes (400/401/403/404/409) are actually returned by every route — add a 429 (rate limited) and 500 (server error) class if missing, and make sure no route silently returns 200 with an error message in the body (a common shortcut that breaks proper error handling on the frontend).
- **Validation:** add one shared request-validation step (zod schema per route, or similar) so malformed input is rejected at the edge with a 400, before reaching the service layer or Prisma.
- **Error handling & logging:** centralize a server-side logger (even a simple structured console logger with request ID) so production errors can be traced — nothing about logging/monitoring is mentioned in the docs, which is a gap for any production deployment.
- **Rate limiting:** after fixing the duplicate rate-limit files (Section 3, C5), apply rate limiting consistently to *all* write routes, not just login — collaboration submissions, friend requests, and notification creation are all reasonable abuse targets at a small scale (spam friend requests, spam notifications).
- **Avoid duplicated logic between routes:** the shared `withApiHandler()` wrapper from Section 6 directly solves this — auth check, error handling, and rate limiting should be one function call per route, not copy-pasted into 30+ files.
- **Caching:** read-heavy, rarely-changing routes (leaderboard, achievements list, habit templates) are good candidates for short-TTL caching (e.g., 30–60s) to reduce database load, especially since `/api/notifications` is polled every 10 seconds per the docs (Section 3, M3) — consider switching notifications to Server-Sent Events or a simple long-poll instead of fixed-interval polling.

---

## 9. Authentication And Security Plan

**Must fix before any real/production or graded use:**
1. **Remove the shared `ACCESS_PIN` env var as a default for new users (C1).** Replace with: generate a random PIN/invite code per new user, or require email verification with a self-chosen PIN/password during signup.
2. **Confirm and document the actual refresh-token mechanism (C3).** If no refresh endpoint exists in code, either remove the "7-day refresh token" claim from docs (so it's accurate) or implement a real refresh flow (`POST /api/auth/refresh`) that rotates tokens safely.
3. **Add explicit CSRF protection (C4)** for all cookie-authenticated state-changing requests: set `SameSite=Strict` or `Lax` on the `auth_token` cookie, and/or add a CSRF token check for POST/PATCH/DELETE routes.
4. **Lock down the streak-reset-all route (C7)** behind a verified admin role, with audit logging (the `lib/audit.ts` file already exists — use it here specifically).
5. **PIN/password rules:** the reset-password flow already enforces 8+ chars, upper/lower/number/special char — confirm the *same* rule applies to initial PIN creation at signup, not just resets.
6. **Account deletion:** confirm `DELETE /api/users/delete` actually cascades and removes/anonymizes all related data (39 tables of mostly per-user data — a real cascade-delete audit is needed, or this becomes a privacy/GDPR-style gap).
7. **Secrets:** confirm `JWT_SECRET` and `ACCESS_PIN` are excluded from git (docs claim this) and are rotated before any public/production deployment, per the deployment notes already in the doc.
8. **Audit logs:** `lib/audit.ts` exists — extend it to cover: login attempts (success/fail), PIN changes, account deletion, and the admin-only streak reset. This is cheap to add now and very valuable if something goes wrong later.

---

## 10. Performance Plan

- **Bundle size:** Next.js 16 — use dynamic imports for heavy/rarely-used screens (collaboration comparison view, analytics charts via Recharts, the plan-tree browser) so they don't bloat the initial dashboard load.
- **Database queries:** audit `lib/services/*.ts` for N+1 query patterns, especially anywhere goals load with subgoals, or the weekly plan loads blocks + goals + schedule items together — use Prisma's `include`/`select` deliberately rather than separate round trips.
- **Caching:** add short-lived caching (in-memory or Redis if available) for leaderboard, achievements catalog, and habit templates — these are read-heavy and don't need to be live every request.
- **Real-time refresh:** replace the 10-second notification poll with SSE or a longer poll interval (30–60s) plus a manual refresh button, to cut unnecessary API calls per active user.
- **PWA behavior:** confirm the service worker caches the *app shell* (not stale data) so offline mode shows the UI correctly even with no cached data, and that background sync correctly retries queued offline actions (`useOfflineQueue`) without duplicating writes on reconnect.
- **Images/icons:** confirm `next/image` is used wherever images appear (none are explicitly named besides `logo.svg`, but any user avatars/illustrations should use it) for automatic optimization.
- **Charts/animations:** Recharts and Framer Motion are both fine performance-wise but should be lazy-loaded on routes that use them (Analytics, Achievements) rather than bundled into the global app shell.
- **Next.js-specific:** use Server Components where data doesn't need client interactivity (e.g., the leaderboard list, achievement catalog display) to cut client JS; keep Client Components only where state/interaction is required (timer, drag-drop, forms).

---

## 11. Accessibility Plan (WCAG 2.2 AA)

| Area | What to check |
|---|---|
| Keyboard navigation | Every action reachable by mouse (drag-drop reorder, swipeable blocks, theme color picker) must have a keyboard-accessible alternative (e.g., up/down buttons alongside drag handles). |
| Focus states | Visible, high-contrast focus ring on every interactive element, tested against *every* theme/accent color combination, not just defaults. |
| ARIA labels | Icon-only buttons (theme toggle, notification bell, FAB quick-add) need `aria-label`s; live regions (`aria-live`) for toast notifications and milestone celebrations so screen readers announce them. |
| Color contrast | Test all 9 accent + 8 secondary color presets against both light and dark backgrounds for 4.5:1 (text) / 3:1 (large text, icons) minimum. |
| Reduced motion | Confetti, wildflower bloom, page transitions, streak reward animations must all respect `prefers-reduced-motion`. |
| Touch targets | Minimum 24x24px (44x44px recommended) for all buttons, especially swipeable block actions and bottom nav items. |
| Semantic HTML | Use real `<button>`/`<nav>`/`<main>`/`<h1-h3>` structure rather than divs with click handlers — easy to drift from when many components were built independently. |
| Form labels | Every form (goal creation, exam form, todo form, settings) needs visible, associated `<label>` elements, not just placeholder text. |
| Screen reader behavior | Test the full check-in → complete task → see streak update flow with a screen reader (VoiceOver/NVDA) — this is the single most-used flow and the most important to get right. |
| Mobile accessibility | Confirm pinch-zoom isn't disabled, and that the bottom nav doesn't overlap content on small screens with software keyboards open. |

---

## 12. Testing Plan

**Priority order (test these flows first — they are the core loop):**
1. Login / signup / password reset (highest risk area given Section 9 findings)
2. Goal create/update/delete + ownership checks (cross-user data leak risk)
3. Daily check-in → streak update
4. Focus session start/pause/complete → persistence across refresh
5. Weekly plan generation (static vs dynamic placement correctness)

**Test types to add:**
- **Unit tests:** `lib/streak-calculator.ts`, `lib/ai-analysis.ts` scoring functions, `lib/planner/*` (priority calculator, recovery detector) — these are pure-ish business logic functions, ideal for fast unit tests with no database needed.
- **API tests:** for every route, test: unauthenticated request → 401; authenticated request for another user's resource → 403/404; valid request → correct shape; invalid input → 400.
- **Database tests:** confirm cascade deletes work correctly (account deletion, Section 9 #6) and that ownership filters are present (Section 7).
- **Integration tests:** already exist for auth, goal CRUD, streaks, focus sessions, collaboration — keep these, expand coverage to social features (friend requests, notifications) which aren't currently listed as covered.
- **Playwright (E2E) tests:** cover the 5 priority flows above end-to-end in a real browser, including mobile viewport sizes.
- **Accessibility tests:** automated axe-core scan on every page as part of CI, plus the manual screen-reader pass from Section 11.
- **Security tests:** automated check that every API route requires auth (a simple script that hits every route without a token and expects 401), plus a manual CSRF test against the login-protected POST routes.
- **Regression tests:** once the duplicate-file cleanup (Section 3, C5/C6) happens, add a test or lint rule that fails CI if two files export a component/util with the same name in different locations.

---

## 13. Documentation Plan

The current docs are split across 8 files with unclear hierarchy. Restructure into a clear, small set:

| File | Purpose |
|---|---|
| `README.md` | One-page entry point: what the app is, tech stack, link to everything else. This is what a teacher/evaluator opens first. |
| `SETUP.md` | Exactly what's currently in "How To Set It Up" — keep as-is, it's already clear and simple. |
| `USER_GUIDE.md` | Rewritten "Pages And What They Do" section, written for an end user (a student), not a developer. |
| `EVALUATOR_GUIDE.md` | New — a short doc made specifically for a grading teacher: what to click on, what to expect, known limitations, where the interesting code is. |
| `ARCHITECTURE.md` | The "How The App Works Inside" + "File Structure" sections, kept developer-facing. |
| `DATABASE.md` | The full table list + enums, kept as a single reference. |
| `API.md` | The full endpoint table, kept as a single reference. |
| `SECURITY.md` | Merge `SECURITY_AUDIT_REPORT.md` + `security-remediation-guide.md` + the "Security Notes" section into one current-state security doc. |
| `TROUBLESHOOTING.md` | The existing "Common Issues & Solutions" section — keep, it's good and student-friendly already. |

Retire/merge: `CLAUDE.md`, `CONTEXT.md`, `GETTING_STARTED.md`, `QUICK_REFERENCE.md` into the structure above so there is exactly one place to look for each kind of information. Keep writing in the same simple, plain style already used in `DOCUMENTATION.md` — that style is appropriate for this audience and shouldn't change.

---

## 14. Rebuild Option

**Option A — Improve current codebase (refactor in place)**
- Pros: lowest risk, keeps all working features, fastest path to a gradable, more secure app.
- Cons: some structural debt (overlapping gamification/learning tables, duplicate files) will take deliberate cleanup time.

**Option B — Partial rebuild**
- Rebuild only: the gamification system (merge quest/achievement/streak-milestone into one model — Section 7), the "external learning" cluster (merge 3 systems into 1 — Section 7), and the auth flow (Section 9 fixes). Keep planner, focus timer, collaboration, and social systems as-is since the docs show them as already well-designed.
- Pros: removes the messiest, most duplicated parts without touching the parts that already work well.
- Cons: still requires careful, scoped work; some short-term disruption while models are merged.

**Option C — Full rebuild**
- Not justified. Nothing in the documentation suggests the core architecture (3-layer pattern, service layer, Prisma/Postgres, Next.js) is broken — the problems found are *consistency and security* issues, not fundamental design failures. A full rebuild would throw away working features (weekly planner logic, collaboration workflow, streak calculator) that are described as solid.

**Recommended: Option B (Partial rebuild/refactor), starting with the Option A cleanup tasks (duplicate files, security fixes) as the very first step before any model merging.**

---

## 15. Step-by-Step Roadmap

### Phase 1: Stabilize and clean bugs
- **Goal:** remove known duplication and confirm nothing is silently broken.
- **Tasks:** resolve `rate-limit.ts`/`rateLimit.ts` duplication; resolve duplicate `GoalForm.tsx`; resolve duplicate `DailyAchievements.tsx`; confirm/fix the `/api/reset-streaks` GET/POST inconsistency; run a full manual pass of the core loop (login → goal → plan → focus → streak).
- **Files or areas likely affected:** `lib/rate-limit.ts`, `lib/rateLimit.ts`, `components/GoalForm.tsx`, `components/goals/GoalForm.tsx`, `components/DailyAchievements.tsx`, `app/api/reset-streaks/`.
- **Risk level:** Low — this is deletion/consolidation of duplicates, not new behavior.
- **Expected result:** one source of truth per concern; no silently-divergent components.
- **Acceptance criteria:** no two files export the same-named component/util in different locations; manual core-loop test passes with no regressions.

### Phase 2: Improve design and UX
- **Goal:** apply Section 5's consistent spacing/typography/color/empty-state system.
- **Tasks:** define and apply the 8px spacing scale; define the type scale; audit all 9+8 theme color presets for contrast; rebuild empty/loading/error states using the shared patterns; reorganize the dashboard per Section 4.
- **Files or areas likely affected:** `components/ui/`, `components/shared/LoadingStates.tsx`, `tailwind.config.ts`, dashboard components (`DashboardGrid.tsx`, `DashboardSections.tsx`).
- **Risk level:** Medium — touches many components, but is visual, not logic-changing.
- **Expected result:** consistent, premium-feeling UI across all pages.
- **Acceptance criteria:** visual audit checklist passes on every page; contrast checker passes WCAG AA on all theme presets.

### Phase 3: Refactor architecture
- **Goal:** reorganize services into domain folders and add the shared API handler wrapper.
- **Tasks:** create `domains/` structure; migrate one domain at a time per Section 6's migration plan; build `withApiHandler()`; add shared validation layer.
- **Files or areas likely affected:** `lib/services/*`, `app/api/*`.
- **Risk level:** Medium-High — touches the backbone of every feature; must be done incrementally with tests run after each domain move.
- **Expected result:** clearer code organization, less duplicated boilerplate per route.
- **Acceptance criteria:** all existing integration tests still pass after each domain migration; no route loses its auth/error handling during the move.

### Phase 4: Improve database and APIs
- **Goal:** merge overlapping models (Section 7), fix REST inconsistencies (Section 8).
- **Tasks:** merge gamification tables; merge external-learning tables; split `/api/reset-streaks` into two properly scoped admin routes; add missing indexes; switch notification polling to SSE or longer interval.
- **Files or areas likely affected:** `prisma/schema.prisma`, related services, `app/api/notifications/`, `app/api/reset-streaks/` (renamed/split).
- **Risk level:** High — schema changes are the riskiest type of change; requires a migration plan and a full data backup before running.
- **Expected result:** smaller, cleaner schema; fewer duplicated XP/progress code paths; lower notification load.
- **Acceptance criteria:** migration runs cleanly with no data loss on a staging copy; achievement/quest/streak behavior unchanged from a user's point of view after the merge.

### Phase 5: Improve security and auth
- **Goal:** close every Critical item from Section 3/9.
- **Tasks:** remove shared default PIN; implement/confirm refresh token flow; add CSRF protection; lock down admin-only routes with audit logging; confirm cascade-delete on account deletion.
- **Files or areas likely affected:** `lib/auth.ts`, `app/api/auth/*`, `middleware.ts`, `lib/audit.ts`, `app/api/users/delete/`.
- **Risk level:** High — auth changes can lock out real users if done carelessly; test on staging first.
- **Expected result:** no shared/default credentials; CSRF-safe state-changing requests; auditable admin actions.
- **Acceptance criteria:** security checklist (Section 9) fully passes; a fresh signup never receives a guessable default PIN; CSRF test suite passes.

### Phase 6: Add tests and quality checks
- **Goal:** implement the testing plan from Section 12.
- **Tasks:** add unit tests for pure logic files; add API auth/ownership tests for every route; add Playwright E2E tests for the 5 priority flows; add automated accessibility scanning to CI.
- **Files or areas likely affected:** new `tests/unit/`, `tests/api/`, `tests/e2e/` folders.
- **Risk level:** Low — tests don't change production behavior, only add safety net.
- **Expected result:** confidence that future changes won't silently break the core loop.
- **Acceptance criteria:** CI runs all test types on every push; the 5 priority flows are covered end-to-end.

### Phase 7: Polish documentation and deployment
- **Goal:** apply Section 13's documentation restructure; confirm deployment readiness.
- **Tasks:** consolidate the 8 doc files into the new structure; write the `EVALUATOR_GUIDE.md`; rotate `JWT_SECRET`/`ACCESS_PIN` before any public deploy; confirm HTTPS and production CORS settings.
- **Files or areas likely affected:** root-level `.md` files, Vercel environment variable settings.
- **Risk level:** Low.
- **Expected result:** one clear entry point per audience (developer, user, evaluator).
- **Acceptance criteria:** a new reader can find setup, usage, and architecture info in under 2 minutes from `README.md`.

### Phase 8: Final evaluation preparation
- **Goal:** make sure the app is ready to be seen and graded.
- **Tasks:** do a full walkthrough as if you were the teacher; prepare a short demo script covering the core loop + 1–2 standout features (focus timer persistence, weekly plan generation); double check there is no leftover default-PIN or test data visible; confirm mobile view looks correct.
- **Files or areas likely affected:** none (review pass).
- **Risk level:** Low.
- **Expected result:** a confident, clean demo with no visible bugs in the core loop.
- **Acceptance criteria:** a full run-through (signup → goal → plan → focus session → streak → analytics) completes with zero errors on both desktop and mobile.

---

## 16. Priority List

| Task | Priority | Difficulty | Risk | Impact | Reason |
|---|---|---|---|---|---|
| Remove shared default `ACCESS_PIN` for new users | P0 | Medium | High if delayed | High | Direct account-takeover risk |
| Add CSRF protection on cookie-auth routes | P0 | Medium | High if delayed | High | Cookie-based auth without CSRF is a known attack vector |
| Lock down/split the streak-reset-all route | P0 | Low | High if delayed | Medium | Could wipe all users' progress data if unprotected |
| Resolve duplicate rate-limit files | P0 | Low | Low | High | Inconsistent brute-force protection otherwise |
| Resolve duplicate component files (GoalForm, DailyAchievements) | P0 | Low | Low | Medium | Risk of editing the "wrong" file and shipping stale UI |
| Confirm/fix refresh-token flow | P1 | Medium | Medium | Medium | Unexplained session behavior otherwise |
| Confirm ownership (`userId`) filters on every query | P1 | Medium | High if missing | High | Cross-user data leak risk |
| Confirm cascade-delete on account deletion | P1 | Medium | Medium | Medium | Privacy/data hygiene gap |
| Add shared input validation (zod or similar) to all routes | P1 | Medium | Medium | High | Prevents malformed-data bugs and basic injection-style issues |
| Dashboard reorganization (Today → Progress → Social) | P1 | Medium | Low | High | Biggest single UX clarity win |
| Merge gamification tables (quest/achievement/streak-milestone) | P2 | High | Medium | Medium | Reduces schema/code complexity, not urgent |
| Merge external-learning tables (course/language/translation) | P2 | High | Medium | Medium | Same as above |
| Switch notification polling to SSE/longer interval | P2 | Medium | Low | Medium | Performance, not correctness |
| Apply consistent spacing/typography/color system | P2 | Medium | Low | High | Strong visual quality improvement |
| Add Playwright E2E tests for core loop | P2 | Medium | Low | High | Long-term safety net |
| Consolidate the 8 documentation files | P3 | Low | Low | Medium | Clarity for evaluator/contributors |
| Reduce/relocate niche features (prayer times) out of core nav | P3 | Low | Low | Low | Scope clarity, not a bug |
| Add automated accessibility scanning to CI | P3 | Medium | Low | Medium | Good practice, not urgent for grading |

---

## 17. Final Recommended Action

**Do first (this week):** Phase 1 cleanup (duplicate files) and the P0 security items — shared default PIN, CSRF protection, and locking down the streak-reset-all route. None of these require touching the database schema, so they are low-risk, high-value, and fast.

**Do not touch yet:** the schema merges (gamification tables, external-learning tables) and the full domain-folder architecture refactor. These are valuable but risky changes that should wait until the security and duplicate-file fixes are confirmed stable — don't mix a database migration with a security fix in the same work session.

**Delay:** niche feature trimming (prayer times, widget redesign) and documentation consolidation. These improve polish and clarity but have no correctness or security impact, so they can wait until after Phases 1, 5, and 6.

**Prepare for evaluation:** a clean, working demo of the core loop (signup → goal → weekly plan → focus session → streak → analytics) on both desktop and mobile, plus a short `EVALUATOR_GUIDE.md` that tells the teacher exactly what to click and what's interesting about the implementation (the timer persistence design and the static/dynamic plan generation are genuinely good talking points).

**Is it good enough to submit right now?** Not yet, specifically because of the P0 security items (default shared PIN especially — this is the kind of issue a technically-aware evaluator would notice and mark down hard, and the kind of issue that's actually unsafe if this is ever used by real classmates). The fix for the P0 list is small in code size (no schema rewrite needed) and should take a few focused days, not weeks. After Phase 1 and the P0 security fixes from Phase 5 are done, this is a strong, submission-ready project — the underlying architecture and feature set are already well above average for a graduation project; it just needs its sharpest edges fixed before anyone else logs in.
