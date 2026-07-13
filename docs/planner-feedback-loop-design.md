# Planner Feedback Loop — Phase 1: Data Collection

**Date:** 2026-07-13  
**Status:** Approved  
**Scope:** Phase 1 only (data collection, no auto-adjustment yet)

---

## Problem

The weekly planner generates blocks with `plannedMinutes`, but has no feedback loop from actual user behavior. It doesn't know if a user finished early, struggled, skipped, or studied longer than planned. Without this data, future plans are educated guesses, not learned adaptations.

## Goal

Build the data collection layer so the planner can learn from real behavior. Phase 1 focuses on tracking actual time, skip reasons, and linking focus sessions to specific blocks. No auto-rescheduling — that's Phase 2/3.

---

## Schema Changes

### DailyBlock — add skip tracking

```prisma
model DailyBlock {
  // ... existing fields ...
  isSkipped   Boolean  @default(false)
  skipReason  String?  // "too_hard", "boring", "tired", "lost_motivation"
}
```

### FocusSession — link to blocks

```prisma
model FocusSession {
  // ... existing fields ...
  dailyBlockId String?
  dailyBlock   DailyBlock? @relation(fields: [dailyBlockId], references: [id], onDelete: SetNull)
}
```

Migration: `prisma migrate dev --name add_feedback_loop_phase1`

---

## Feature 1: Focus Timer → Block Linking

### Flow

1. User taps a block in Today's Focus or Weekly Planner
2. Focus timer opens with that block pre-selected
3. `focusTimerBlockId` and `focusTimerGoalId` saved to localStorage
4. When session ends (Stop & Save or auto-complete):
   - `POST /api/focus-sessions` sends `dailyBlockId`
   - API creates FocusSession linked to the block
   - API sets `actualMinutes` on the block from session duration
   - Block is marked as completed

### localStorage Keys

| Key | Purpose |
|---|---|
| `focusTimerBlockId` | Links session to a DailyBlock |
| `focusTimerGoalId` | Goal ID (already exists) |
| `focusTimerGoalName` | Goal name for display (already exists) |

### API: POST /api/focus-sessions

Add optional `dailyBlockId` to request body:

```json
{
  "duration": 45,
  "goalId": "abc123",
  "goalName": "IBM Full Stack",
  "dailyBlockId": "block_xyz",
  "completed": true
}
```

On success:
1. Create FocusSession with `dailyBlockId`
2. Update DailyBlock: `actualMinutes = duration`, `isCompleted = true`, `completedAt = now()`
3. Recalculate WeeklyPlan `actualHours`

### Generic Sessions

If user starts a focus session without selecting a block (via header button or /focus page directly), `dailyBlockId` is null. No block is updated. Works as before.

---

## Feature 2: Manual Completion with Time Prompt

### Flow

1. User taps the checkmark on a block (not via focus timer)
2. Inline modal appears: "How long did you spend on [Goal Name]?"
3. Shows planned time as default (e.g. "50 min")
4. Quick options: `25 min` / `50 min` / `75 min` / `Custom`
5. If Custom: small number input (1-480 range)
6. Tap "Done" → sends `{ blockId, isCompleted: true, actualMinutes: X }` to `PATCH /api/blocks`
7. Modal closes, block shows completed

### UX Details

- Modal is a small overlay centered on the block, not a full-screen dialog
- Planned time is pre-filled as the default
- One tap to confirm planned time, or one tap to edit then confirm
- No friction for the common case (user just taps "Done")

### API: PATCH /api/blocks

Already supports `actualMinutes` in request body. No changes needed:

```json
{
  "blockId": "block_xyz",
  "isCompleted": true,
  "actualMinutes": 35
}
```

---

## Feature 3: Skip Reason Picker

### Flow

1. User taps "Skip" on a block
2. Inline picker expands below the block (not a modal)
3. 4 pill buttons: `Too hard` / `Boring` / `Tired` / `Lost motivation`
4. Tap one → instant action:
   - Block marked as `isSkipped: true`, `skipReason: "too_hard"`
   - `completedAt` set to now
   - Picker collapses

### UX Details

- No save button — single tap is the action
- Pills use muted colors, not alarming
- After skipping, block shows a subtle indicator (e.g. grayed out with reason text)

### API: PATCH /api/blocks

Add skip support:

```json
{
  "blockId": "block_xyz",
  "isSkipped": true,
  "skipReason": "too_hard"
}
```

Backend: set `isSkipped: true`, `skipReason`, `completedAt: new Date()`. Do NOT set `isCompleted`.

---

## Feature 4: Onboarding Tour Update

### New Tour Step

Add before the final "You're ready!" slide:

- **Target:** Today's Focus section or any block card
- **Title:** "Track Your Progress"
- **Content:** "Tap a block to start the Focus Timer — it learns your pace and adapts your plan. Skip a block? Tell us why and we'll adjust. The more you use the timer, the smarter your schedule gets."
- **Visual:** Block with timer icon highlighted

---

## Data Flow Summary

```
User taps block → Focus Timer starts
                      ↓
              Timer counts down
                      ↓
         User stops → POST /api/focus-sessions
                      ↓
         FocusSession created (linked to block)
                      ↓
         DailyBlock.actualMinutes updated
                      ↓
         WeeklyPlan.actualHours recalculated
                      ↓
         Data available for Phase 2/3 algorithms
```

```
User taps checkmark → Time prompt modal
                      ↓
              User confirms time
                      ↓
         PATCH /api/blocks (actualMinutes)
                      ↓
         DailyBlock.actualMinutes updated
                      ↓
         WeeklyPlan.actualHours recalculated
```

```
User taps skip → Reason picker
                      ↓
         User selects reason
                      ↓
         PATCH /api/blocks (isSkipped, skipReason)
                      ↓
         DailyBlock marked as skipped with reason
```

---

## Files to Modify

| File | Change |
|---|---|
| `prisma/schema.prisma` | Add `isSkipped`, `skipReason` to DailyBlock; add `dailyBlockId` to FocusSession |
| `app/api/focus-sessions/route.ts` | Accept `dailyBlockId`, update linked block |
| `app/api/blocks/route.ts` | Handle `isSkipped`, `skipReason` in PATCH |
| `components/FocusTimer.tsx` | Store `focusTimerBlockId`, pass to API on save |
| `components/UniversalFocusTimer.tsx` | Store/clean `focusTimerBlockId` |
| `components/planner/WeeklyPlanner.tsx` | Add time prompt modal on complete, add skip picker |
| `components/DailyCheckIn.tsx` | (no changes expected) |
| `components/OnboardingFlow.tsx` | Add new tour step |
| `app/focus/page.tsx` | Pass blockId from URL params to FocusTimer |

---

## What Phase 1 Does NOT Do

- No auto-rescheduling based on velocity
- No mood-based adjustments
- No "learning velocity" calculation
- No trend detection or pattern analysis
- No changes to the adaptive planner algorithm

All of that is Phase 2 and 3, after we have enough data from Phase 1.
