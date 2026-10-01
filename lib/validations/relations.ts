/**
 * Relational consistency invariant (Phase 1 — Domain Spine).
 *
 * If a TodoItem already belongs to Goal A, then a FocusSession or DailyBlock
 * referencing that Todo must either provide Goal A or omit goalId entirely
 * (inheriting the Todo's goal context). Referencing a different Goal is invalid.
 *
 *   Todo → Goal A + record(todo, goal: A)     VALID
 *   Todo → Goal A + record(todo, goal: null)  VALID
 *   Todo → Goal A + record(todo, goal: B)     INVALID  → HTTP 400
 *   Todo → null   + record(todo, goal: B)     VALID (direct execution context)
 *
 * A supplied Goal must never silently mutate the Todo's own goal.
 */
export function isConflictingGoalTodo(
  todoGoalId: string | null | undefined,
  suppliedGoalId: string | null | undefined
): boolean {
  return Boolean(todoGoalId && suppliedGoalId && suppliedGoalId !== todoGoalId);
}
