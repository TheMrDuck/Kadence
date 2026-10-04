import { test, expect, Page, APIRequestContext } from '@playwright/test'

/**
 * Phase 3 — Focus Desk, Relational Spine & Journal Handoff.
 *
 * Contract coverage:
 *  1. Task row → Focus Desk navigation carries todoId end-to-end
 *     (URL param → preselected task → active session payload).
 *  2. Intention picker invariants: task-with-goal auto-binds and locks its
 *     goal (conflicting goal impossible), standalone task leaves the goal
 *     free (explicit goal allowed — no conflict).
 *  3. Reflection Checkpoint on natural completion: summary + note +
 *     unchecked "mark task completed" checkbox, note persisted, todo never
 *     auto-completed, break only via explicit [Start Break] (never auto),
 *     manual Stop & Save under 1 minute cancels without saving.
 *  4. Journal handoff: session carries task+note into the Entity Picker
 *     (duration, task title, note snippet), card renders details, and the
 *     full journey produces zero page/console errors.
 */

const ARTIFACT_DIR = 'tests/artifacts/phase-3'

const GOAL_TITLE = 'P3 Relational Goal'
const LINKED_TITLE = 'P3 linked task'
const SOLO_TITLE = 'P3 solo task'
const REFLECT_TITLE = 'P3 reflection task'
const NOTE_TEXT = 'Reviewed project architecture decisions'

let goalId = ''
let todoLinked = ''
let todoSolo = ''
let todoReflect = ''

async function deleteTodosByTitle(request: APIRequestContext, titles: string[]) {
    const res = await request.get('/api/todos?filter=all')
    const json = await res.json()
    const ids = (json.data || [])
        .filter((t: { title: string }) => titles.includes(t.title))
        .map((t: { id: string }) => t.id)
    for (const id of ids) {
        await request.delete(`/api/todos?todoId=${encodeURIComponent(id)}`)
    }
}

async function deleteGoalsByName(request: APIRequestContext, names: string[]) {
    const res = await request.get('/api/goals')
    const json = await res.json()
    const ids = (json.data || [])
        .filter((g: { name: string }) => names.includes(g.name))
        .map((g: { id: string }) => g.id)
    for (const id of ids) {
        await request.delete(`/api/goals?goalId=${encodeURIComponent(id)}`)
    }
}

async function waitForDashboard(page: Page) {
    await page.waitForSelector('[data-section-id="todo"]', { timeout: 60_000 })
    await page.waitForTimeout(800)
}

async function dismissBottomRightOverlays(page: Page) {
    const cookieDialog = page.locator('aside[aria-label="Cookie preferences"]')
    try {
        await cookieDialog.waitFor({ state: 'visible', timeout: 3000 })
    } catch {
        // consent already answered
    }
    const accept = cookieDialog.getByRole('button', { name: 'Accept' })
    if (await accept.isVisible().catch(() => false)) await accept.click()

    const toasts = page.locator('[data-sonner-toast]')
    try {
        await toasts.first().waitFor({ state: 'visible', timeout: 4000 })
    } catch {
        // no toast appeared
    }
    const close = toasts.first().locator('button[data-close]')
    if (await close.isVisible().catch(() => false)) await close.click()
    await toasts.first().waitFor({ state: 'detached', timeout: 6000 }).catch(() => {})
}

async function acceptCookieConsent(page: Page) {
    const cookieDialog = page.locator('aside[aria-label="Cookie preferences"]')
    try {
        await cookieDialog.waitFor({ state: 'visible', timeout: 3000 })
    } catch {
        return // consent already answered
    }
    const accept = cookieDialog.getByRole('button', { name: 'Accept' })
    if (await accept.isVisible().catch(() => false)) await accept.click()
    await cookieDialog.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {})
}

/**
 * The focus page loads goals/settings/todos in a Promise.all inside an
 * effect. With reactStrictMode the effect runs twice, and the second
 * load's settings application can land after any UI interaction — so wait
 * for network idle (all loads settled) before trusting the rendered state.
 */
async function waitForFocusDeskData(page: Page) {
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => {})
    await expect(
        page.locator('select[aria-label="Focus goal"] option')
    ).not.toHaveCount(1)
    await expect(page.getByRole('button', { name: 'Start Focus' })).toBeVisible()
}

async function getFocusSession(page: Page): Promise<Record<string, unknown> | null> {
    return page.evaluate(() => {
        const raw = localStorage.getItem('kadence_focus_session')
        return raw ? JSON.parse(raw) : null
    })
}

test.beforeAll(async ({ request }) => {
    // Fixture hygiene: remove leftovers from previous (possibly crashed) runs
    await deleteTodosByTitle(request, [LINKED_TITLE, SOLO_TITLE, REFLECT_TITLE])
    await deleteGoalsByName(request, [GOAL_TITLE])

    const gRes = await request.post('/api/goals', {
        data: { name: GOAL_TITLE, type: 'SATELLITE' },
    })
    expect(gRes.ok(), `goal creation: ${gRes.status()}`).toBeTruthy()
    goalId = (await gRes.json()).data.id as string

    const linkedRes = await request.post('/api/todos', {
        data: { title: LINKED_TITLE, priority: 'medium', order: 1, goalId },
    })
    expect(linkedRes.ok(), `linked todo creation: ${linkedRes.status()}`).toBeTruthy()
    todoLinked = (await linkedRes.json()).data.id as string

    const soloRes = await request.post('/api/todos', {
        data: { title: SOLO_TITLE, priority: 'medium', order: 2 },
    })
    expect(soloRes.ok(), `solo todo creation: ${soloRes.status()}`).toBeTruthy()
    todoSolo = (await soloRes.json()).data.id as string

    const reflectRes = await request.post('/api/todos', {
        data: { title: REFLECT_TITLE, priority: 'medium', order: 3 },
    })
    expect(reflectRes.ok(), `reflection todo creation: ${reflectRes.status()}`).toBeTruthy()
    todoReflect = (await reflectRes.json()).data.id as string
})

test.afterAll(async ({ request }) => {
    await deleteTodosByTitle(request, [LINKED_TITLE, SOLO_TITLE, REFLECT_TITLE])
    await deleteGoalsByName(request, [GOAL_TITLE])
})

// ─────────────────────────────────────────────────────────────────────────────
// 1. Task row → Focus Desk: todoId carried URL → session payload
// ─────────────────────────────────────────────────────────────────────────────
test('task row focus action opens the desk with the task preselected and carried into the session', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await waitForDashboard(page)
    await dismissBottomRightOverlays(page)

    const rowLink = page.locator(`[aria-label="Focus on task: ${SOLO_TITLE}"]`)
    await expect(rowLink).toBeVisible()
    await rowLink.click()

    await page.waitForURL(
        (url) => url.pathname === '/focus' && url.searchParams.get('todoId') === todoSolo
    )
    await waitForFocusDeskData(page)

    // Task select preselected from the URL param
    await expect(page.locator('select[aria-label="Focus task"]')).toHaveValue(todoSolo)

    // Starting the session carries todoId into the active session payload
    await page.getByRole('button', { name: 'Start Focus' }).click()
    const stored = await getFocusSession(page)
    expect(stored, 'active session must exist after Start Focus').toBeTruthy()
    expect(stored!.todoId).toBe(todoSolo)
    expect(stored!.goalId).toBeNull()
    expect(stored!.isBreak).toBe(false)

    await page.screenshot({ path: `${ARTIFACT_DIR}/focus-desk-preselected.png`, fullPage: true })

    // Reset discards the session without any API write
    await page.getByRole('button', { name: 'Reset' }).click()
    expect(await getFocusSession(page)).toBeNull()
})

// ─────────────────────────────────────────────────────────────────────────────
// 2. Intention picker invariants (§2A)
// ─────────────────────────────────────────────────────────────────────────────
test('intention picker: linked task auto-binds and locks its goal; standalone task leaves goal free', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`/focus?todoId=${todoLinked}&goalId=${goalId}`)
    await waitForFocusDeskData(page)

    const taskSelect = page.locator('select[aria-label="Focus task"]')
    const goalSelect = page.locator('select[aria-label="Focus goal"]')

    // Task-with-goal: preselected, goal auto-bound and locked (conflict impossible)
    await expect(taskSelect).toHaveValue(todoLinked)
    await expect(goalSelect).toHaveValue(goalId)
    await expect(goalSelect, 'goal must be locked for a linked task').toBeDisabled()

    // Standalone task: goal unlocked and unselected
    await taskSelect.selectOption(todoSolo)
    await expect(taskSelect).toHaveValue(todoSolo)
    await expect(goalSelect).toBeEnabled()
    await expect(goalSelect, 'standalone task starts with no goal').toHaveValue('')

    // Explicit goal for a standalone task is allowed (direct execution context)
    await goalSelect.selectOption(goalId)
    await expect(goalSelect).toHaveValue(goalId)
    await expect(taskSelect).toHaveValue(todoSolo)

    await page.screenshot({ path: `${ARTIFACT_DIR}/intention-picker-standalone.png`, fullPage: true })

    // Session payload reflects the chosen intention
    await page.getByRole('button', { name: 'Start Focus' }).click()
    const stored = await getFocusSession(page)
    expect(stored!.todoId).toBe(todoSolo)
    expect(stored!.goalId).toBe(goalId)
    await page.getByRole('button', { name: 'Reset' }).click()
    expect(await getFocusSession(page)).toBeNull()
})

// ─────────────────────────────────────────────────────────────────────────────
// 3. Reflection Checkpoint lifecycle (natural completion via mocked clock)
// ─────────────────────────────────────────────────────────────────────────────
test('reflection checkpoint: note saved, no auto-completion, no auto-break, sub-minute stop cancels', async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.clock.install()
    await page.goto(`/focus?todoId=${todoReflect}`)
    await waitForFocusDeskData(page)
    await acceptCookieConsent(page)

    // Work duration comes from settings — read the real applied value
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    const targetMin = Number(await page.locator('#work-duration').inputValue())
    expect(targetMin).toBeGreaterThanOrEqual(1)
    await page.locator('select[aria-label="Focus task"]').selectOption(todoReflect)
    await page.getByRole('button', { name: 'Start Focus' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()

    // Natural completion: jump past the work target
    await page.clock.fastForward(targetMin * 60_000 + 1_000)

    const dialog = page.getByRole('dialog', { name: 'Session Reflection' })
    await expect(dialog, 'reflection checkpoint must open on completion').toBeVisible({ timeout: 15_000 })
    const dialogText = (await dialog.textContent()) || ''
    expect(dialogText, 'summary must state the duration').toMatch(/\d+ min/)
    expect(dialogText).toContain(REFLECT_TITLE)

    // No auto-break: the desk is still offering a fresh focus start
    await expect(page.getByRole('button', { name: 'Start Focus' })).toBeVisible()

    // Checkbox present, labelled with the task, and UNCHECKED by default
    const checkbox = dialog.getByRole('checkbox')
    await expect(checkbox).not.toBeChecked()
    await expect(dialog).toContainText(`Mark “${REFLECT_TITLE}” as completed`)

    await page.screenshot({ path: `${ARTIFACT_DIR}/reflection-checkpoint.png` })

    // Save reflection with a note, without ticking the checkbox
    await dialog.getByLabel('Reflection note').fill('Deep work on chapter 3.')
    await dialog.getByRole('button', { name: 'Save Reflection' }).click()

    // Explicit choices phase — break starts ONLY when asked
    await expect(dialog.getByRole('button', { name: 'Start Break' })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Done / Return to Desk' })).toBeVisible()

    // Server state: note persisted on the session, todo NOT completed
    const sessions = await (await page.request.get('/api/focus-sessions?limit=20')).json()
    const saved = (sessions.data || []).find((s: { todoId: string | null }) => s.todoId === todoReflect)
    expect(saved, 'session must carry todoId').toBeTruthy()
    expect(saved.note, 'reflection note must persist').toBe('Deep work on chapter 3.')
    expect(saved.completed).toBe(true)
    expect(saved.durationMinutes).toBeGreaterThanOrEqual(1)
    const todos = await (await page.request.get('/api/todos?filter=all')).json()
    const reflectTodo = (todos.data || []).find((t: { id: string }) => t.id === todoReflect)
    expect(reflectTodo.isCompleted, 'unchecked checkbox must not complete the task').toBe(false)

    // Explicit break start from the checkpoint
    await dialog.getByRole('button', { name: 'Start Break' }).click()
    await expect(page.getByRole('button', { name: 'Pause Break' })).toBeVisible()
    await page.getByRole('button', { name: 'End Break' }).click()
    await expect(page.getByRole('button', { name: 'Start Focus' })).toBeVisible()
    await expect(dialog).toHaveCount(0)

    // Manual Stop & Save under 1 minute → cancel, no save, no reflection
    await expect(page.locator('select[aria-label="Focus task"]')).toHaveValue(todoReflect)
    await page.getByRole('button', { name: 'Start Focus' }).click()
    await page.clock.fastForward(10_000)
    // Display reflects the 10s of elapsed work (mm:ss with :50 seconds)
    await expect(page.locator('.type-display')).toHaveText(/^\d{2}:50$/)
    await page.getByRole('button', { name: 'Stop & Save' }).click()
    await expect(page.getByText('Focus session too short (less than 1 minute). Not saved.')).toBeVisible()
    await expect(dialog).toHaveCount(0)
    expect(await getFocusSession(page)).toBeNull()

    const after = await (await page.request.get('/api/focus-sessions?limit=20')).json()
    const savedForTask = (after.data || []).filter((s: { todoId: string | null }) => s.todoId === todoReflect)
    expect(savedForTask, 'sub-minute cancel must not persist a second session').toHaveLength(1)
})

// ─────────────────────────────────────────────────────────────────────────────
// 4. Journal handoff — Entity Picker + FocusCard (zero errors end-to-end)
// ─────────────────────────────────────────────────────────────────────────────
test('journal handoff: entity picker shows duration, task title and note; journey is error-free', async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })

    const pageErrors: string[] = []
    const consoleErrors: string[] = []
    page.on('pageerror', err => pageErrors.push(String(err)))
    page.on('console', msg => {
        if (msg.type() === 'error') consoleErrors.push(msg.text())
    })

    // Prior runs may have completed this fixture — reactivate it
    await page.request.patch('/api/todos', {
        data: { todoId: todoSolo, isCompleted: false },
    })

    // ── Complete a full session on the solo task with a note ──
    await page.clock.install()
    await page.goto(`/focus?todoId=${todoSolo}&goalId=${goalId}`)
    await waitForFocusDeskData(page)
    await acceptCookieConsent(page)
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    const targetMin = Number(await page.locator('#work-duration').inputValue())
    expect(targetMin).toBeGreaterThanOrEqual(1)
    await expect(page.locator('select[aria-label="Focus task"]')).toHaveValue(todoSolo)
    await page.getByRole('button', { name: 'Start Focus' }).click()
    await page.clock.fastForward(targetMin * 60_000 + 1_000)

    const dialog = page.getByRole('dialog', { name: 'Session Reflection' })
    await expect(dialog).toBeVisible({ timeout: 15_000 })
    await dialog.getByLabel('Reflection note').fill(NOTE_TEXT)
    await dialog.getByRole('checkbox').check()
    await expect(dialog.getByRole('checkbox')).toBeChecked()
    await dialog.getByRole('button', { name: 'Save Reflection' }).click()
    await expect(dialog.getByRole('button', { name: 'Done / Return to Desk' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Done / Return to Desk' }).click()
    await expect(dialog).toHaveCount(0)

    // No auto-break after returning to the desk
    await expect(page.getByRole('button', { name: 'Start Focus' })).toBeVisible()

    // Session carries task + note end-to-end
    const sessions = await (await page.request.get('/api/focus-sessions?limit=20')).json()
    const saved = (sessions.data || []).find((s: { todoId: string | null }) => s.todoId === todoSolo)
    expect(saved, 'session must carry todoId').toBeTruthy()
    expect(saved.note).toBe(NOTE_TEXT)
    const todos = await (await page.request.get('/api/todos?filter=all')).json()
    const solo = (todos.data || []).find((t: { id: string }) => t.id === todoSolo)
    expect(solo.isCompleted, 'ticked checkbox must complete the task').toBe(true)

    // NOTE: Playwright 1.62 has no clock.uninstall — the installed clock
    // freezes JS timers/Date only; the journal journey below is driven by
    // real network + DOM events and is unaffected.

    // ── Journal journey ──
    await page.goto('/journal')
    await page.getByRole('link', { name: 'New Page' }).click()
    await page.waitForURL('**/journal/new')
    await page.fill('#entry-title', 'Phase 3 handoff')
    await page.getByRole('button', { name: 'Create Page' }).click()
    await page.waitForURL(/\/journal\/[^/]+$/)
    await page.waitForSelector('.journal-canvas', { timeout: 30_000 })

    // Open the Entity Picker via the Focus tool + canvas click
    await page.getByRole('button', { name: 'Focus', exact: true }).click()
    await page.locator('.journal-canvas').click({ position: { x: 400, y: 650 } })

    const pickerHeading = page.getByRole('heading', { name: 'Link Focus Session' })
    await expect(pickerHeading).toBeVisible({ timeout: 15_000 })

    // Row shows task title, duration, and note snippet
    const row = page.getByRole('button', { name: SOLO_TITLE })
    await expect(row).toBeVisible()
    await expect(row).toContainText(`${targetMin}m`)
    await expect(row).toContainText(NOTE_TEXT)
    await page.screenshot({ path: `${ARTIFACT_DIR}/entity-picker-focus.png` })

    // Place the card — FocusCard fetches task/note details
    await row.click()
    const card = page.locator('[data-element-id]').last()
    await expect(card).toContainText('Focus Session', { timeout: 15_000 })
    await expect(card).toContainText(`${targetMin} min deep work`)
    await expect(card).toContainText(SOLO_TITLE)
    await expect(card).toContainText(NOTE_TEXT)
    await page.screenshot({ path: `${ARTIFACT_DIR}/focus-card-placed.png` })

    // Zero uncaught page errors
    expect(pageErrors, `page errors: ${pageErrors.join(' | ')}`).toHaveLength(0)

    // Zero console errors (favicon/source-map noise excluded)
    const critical = consoleErrors.filter(e =>
        !e.includes('favicon') &&
        !e.includes('manifest') &&
        !e.includes('source map') &&
        !e.includes('Download the React DevTools')
    )
    expect(critical, `console errors: ${critical.join(' | ')}`).toHaveLength(0)

    // Cleanup the journal page created by this test
    const journalId = new URL(page.url()).pathname.split('/journal/')[1]
    if (journalId) {
        await page.request.delete(`/api/journal/pages/${journalId}`)
    }
})
