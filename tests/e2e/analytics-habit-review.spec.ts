import { test, expect, Page, APIRequestContext } from '@playwright/test'

/**
 * Phase 5 — Living Loop Closure: Analytics & Stats, Weekly Reviews, Habit
 * Streaks.
 *
 * Contract coverage:
 *  1. Analytics relational spine — a completed focus session created with a
 *     goal + todo renders its canonical goal name (not the legacy free-text
 *     tag, never the 'General Focus' fallback), its linked task title, and
 *     its reflection note in Recent Focus Sessions.
 *  2. Weekly Review calendar contract — the reflection modal opens against
 *     the plan, saves a YYYY-MM-DD keyed reflection, survives a reload with
 *     the persisted text, and never returns a 5xx (the CUID-as-weekStart
 *     regression from Phase 4).
 *  3. Optimistic habit creation — the canonical row returned by POST /api/habits
 *     is appended to the mounted tree without a page reload/refetch.
 *  4. Habit activity contribution — completing a habit logs exactly one
 *     HABIT_COMPLETED entry today (delta +1), today's heatmap cell flips out of
 *     level 0, and unchecking creates no phantom duplicate (count stable).
 */

const ARTIFACT_DIR = 'tests/artifacts/phase-5'

const GOAL_NAME = 'P5 Spine Goal'
const TODO_TITLE = 'P5 spine task'
const NOTE_TEXT = 'P5 spine note marker'
const HABIT_CREATE = 'P5 optimistic habit'
const HABIT_HEATMAP = 'P5 heatmap habit'

const WENT_WELL = 'Shipped the relational spine end to end'
const COULD_IMPROVE = 'Write the regression tests before the refactor'
const NEXT_FOCUS = 'Close the loop on Phase 6'

let goalId = ''
let todoId = ''
let habitHeatmapId = ''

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

async function deleteHabitsByTitle(request: APIRequestContext, titles: string[]) {
    const res = await request.get('/api/habits')
    const json = await res.json()
    const ids = (json.data || [])
        .filter((h: { title: string }) => titles.includes(h.title))
        .map((h: { id: string }) => h.id)
    for (const id of ids) {
        await request.delete(`/api/habits?habitId=${encodeURIComponent(id)}`)
    }
}

async function waitForDashboard(page: Page) {
    await page.waitForSelector('[data-onboarding="edit-mode"]', { timeout: 60_000 })
    await page.waitForSelector('[data-section-id]', { timeout: 60_000 })
    await page.waitForTimeout(1200)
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
    await toasts.first().waitFor({ state: 'visible', timeout: 4000 }).catch(() => {})
    const deadline = Date.now() + 8000
    while (Date.now() < deadline) {
        const count = await toasts.count()
        if (count === 0) return
        for (let i = 0; i < count; i++) {
            const close = toasts.nth(i).locator('button[data-close]')
            if (await close.isVisible().catch(() => false)) {
                await close.click().catch(() => {})
            }
        }
        await page.waitForTimeout(300)
    }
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

/** Local calendar date (YYYY-MM-DD) — matches the stats server's `format()` local-timezone keys. */
function localDateString(d: Date = new Date()): string {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
}

async function countTodayActivity(page: Page): Promise<number> {
    const res = await page.request.get('/api/stats?activity=true')
    const json = await res.json()
    const today = localDateString()
    const entry = (json.activityHistory || []).find(
        (h: { date: string }) => h.date === today
    )
    return entry ? entry.count : 0
}

test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
        try {
            localStorage.setItem('firstRunToastShown', 'true')
        } catch {
            // storage unavailable — dismiss helper still covers it
        }
    })
})

test.beforeAll(async ({ request }) => {
    // Fixture hygiene: remove leftovers from previous (possibly crashed) runs.
    // The goal is intentionally NEVER deleted — plan blocks cascade on goal
    // delete (schema onDelete: Cascade), which would corrupt the week plan.
    await deleteTodosByTitle(request, [TODO_TITLE])
    await deleteHabitsByTitle(request, [HABIT_CREATE, HABIT_HEATMAP])

    // Goal: find-or-create
    const goalsRes = await request.get('/api/goals')
    const goals = (await goalsRes.json()).data || []
    const existingGoal = goals.find((g: { name: string }) => g.name === GOAL_NAME)
    if (existingGoal) {
        goalId = existingGoal.id
    } else {
        const gRes = await request.post('/api/goals', {
            data: { name: GOAL_NAME, type: 'SATELLITE' },
        })
        expect(gRes.ok(), `goal creation: ${gRes.status()}`).toBeTruthy()
        goalId = (await gRes.json()).data.id
    }

    const todoRes = await request.post('/api/todos', {
        data: { title: TODO_TITLE, priority: 'medium', order: 1, goalId },
    })
    expect(todoRes.ok(), `todo creation: ${todoRes.status()}`).toBeTruthy()
    todoId = (await todoRes.json()).data.id

    // Weekly plan: upsert only when missing (POST regenerates the week)
    const planGet = await request.get('/api/weekly-plan')
    const planBody = await planGet.json()
    if (!planBody.data) {
        const planPost = await request.post('/api/weekly-plan', { data: {} })
        expect(planPost.ok(), `weekly plan generation: ${planPost.status()}`).toBeTruthy()
    }

    // Completed focus session carrying goal + todo + note (created fresh per
    // run — no clientId — so it always ranks as the newest recent session)
    const sRes = await request.post('/api/focus-sessions', {
        data: { duration: 45, goalId, todoId, note: NOTE_TEXT },
    })
    expect(sRes.ok(), `focus session creation: ${sRes.status()}`).toBeTruthy()

    // Heatmap habit: find-or-create, then normalize to incomplete so the
    // toggle test starts from a known state (unchecking never logs activity)
    const hRes = await request.get('/api/habits')
    const habits = (await hRes.json()).data || []
    const existingHabit = habits.find((h: { title: string }) => h.title === HABIT_HEATMAP)
    if (existingHabit) {
        habitHeatmapId = existingHabit.id
    } else {
        const created = await request.post('/api/habits', {
            data: { title: HABIT_HEATMAP },
        })
        expect(created.ok(), `habit creation: ${created.status()}`).toBeTruthy()
        habitHeatmapId = (await created.json()).data.id
    }
    await request.patch('/api/habits', {
        data: { id: habitHeatmapId, completed: false },
    })
}, { timeout: 60_000 })

test.afterAll(async ({ request }) => {
    await deleteTodosByTitle(request, [TODO_TITLE])
    await deleteHabitsByTitle(request, [HABIT_CREATE, HABIT_HEATMAP])
    // Goal + plan + session + reflection rows intentionally persist (see above)
})

// ─────────────────────────────────────────────────────────────────────────────
// 1. Analytics relational spine: goal name, task title & note in Recent list
// ─────────────────────────────────────────────────────────────────────────────
test('analytics relational spine renders goal name, task title and note for a completed session', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/stats')
    await acceptCookieConsent(page)

    const card = page.locator('[data-testid="recent-session"]').filter({ hasText: TODO_TITLE })
    await expect(card, 'session card with the linked todo must render').toBeVisible({ timeout: 30_000 })

    // Canonical goal relation wins — never the legacy tag, never 'General'
    await expect(card.locator('[data-testid="recent-session-goal"]')).toHaveText(GOAL_NAME)
    await expect(card, 'must not fall back to the General bucket').not.toContainText('General Focus')

    // Relational todo + reflection note surfaces
    await expect(card.locator('[data-testid="recent-session-task"]')).toContainText(TODO_TITLE)
    await expect(card.locator('[data-testid="recent-session-note"]')).toContainText(NOTE_TEXT)

    await page.screenshot({ path: `${ARTIFACT_DIR}/stats-relational-spine.png`, fullPage: true })
})

// ─────────────────────────────────────────────────────────────────────────────
// 2. Weekly Review: save → reload → persisted reflection, zero 5xx
// ─────────────────────────────────────────────────────────────────────────────
test('weekly review reflection persists across reload without server errors', async ({ page }) => {
    const reflection500s: string[] = []
    page.on('response', (res) => {
        if (res.url().includes('/api/weekly-reflections') && res.status() >= 500) {
            reflection500s.push(`${res.status()} ${res.url()}`)
        }
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/week')
    await acceptCookieConsent(page)

    const reviewButton = page.getByRole('button', { name: 'Weekly Review' })
    await expect(reviewButton, 'plan fixture must surface the review trigger').toBeVisible({ timeout: 30_000 })

    // Wait for the reflection GET so a late DB response cannot clobber fills
    const reflectionLoaded = page.waitForResponse(
        (res) => res.url().includes('/api/weekly-reflections') && res.request().method() === 'GET'
    )
    await reviewButton.click()
    await reflectionLoaded

    const dialog = page.getByRole('dialog', { name: 'Weekly review' })
    await expect(dialog).toBeVisible()
    const wentBox = dialog.locator('#went-well')
    await expect(wentBox, 'stats + reflection load must finish without errors').toBeVisible({ timeout: 20_000 })

    await wentBox.fill(WENT_WELL)
    await dialog.locator('#could-improve').fill(COULD_IMPROVE)
    await dialog.locator('#next-week-focus').fill(NEXT_FOCUS)

    const saved = page.waitForResponse(
        (res) =>
            res.url().includes('/api/weekly-reflections') &&
            res.request().method() === 'POST' &&
            res.ok()
    )
    await dialog.getByRole('button', { name: 'Save Reflection' }).click()
    await saved
    await expect(dialog, 'modal closes only after a successful save').toHaveCount(0, { timeout: 15_000 })

    await page.reload()
    await expect(reviewButton).toBeVisible({ timeout: 30_000 })

    const reflectionLoadedAfterReload = page.waitForResponse(
        (res) => res.url().includes('/api/weekly-reflections') && res.request().method() === 'GET'
    )
    await reviewButton.click()
    await reflectionLoadedAfterReload
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('#went-well')).toHaveValue(WENT_WELL, { timeout: 15_000 })
    await expect(dialog.locator('#could-improve')).toHaveValue(COULD_IMPROVE, { timeout: 15_000 })
    await expect(dialog.locator('#next-week-focus')).toHaveValue(NEXT_FOCUS, { timeout: 15_000 })

    await page.screenshot({ path: `${ARTIFACT_DIR}/weekly-review-persistence.png` })
    expect(
        reflection500s,
        `reflection endpoints returned 5xx: ${reflection500s.join(' | ')}`
    ).toHaveLength(0)
})

// ─────────────────────────────────────────────────────────────────────────────
// 3. Habit creation: server row appended without a reload
// ─────────────────────────────────────────────────────────────────────────────
test('habit creation appends the server-returned row immediately without a reload', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await waitForDashboard(page)
    await dismissBottomRightOverlays(page)

    const section = page.locator('[data-section-id="habits"]')
    await expect(section).toBeVisible()

    // Reload canary — survives only if the page is never reloaded/navigated
    await page.evaluate(() => {
        ;(window as Window & { __p5Marker?: string }).__p5Marker = 'alive'
    })

    await section.getByRole('button', { name: '+ Add' }).click()
    const input = section.locator('input[aria-label="New habit name"]')
    await expect(input).toBeVisible()
    await input.fill(HABIT_CREATE)

    const created = page.waitForResponse(
        (res) =>
            res.url().includes('/api/habits') &&
            res.request().method() === 'POST' &&
            res.ok()
    )
    await section.getByRole('button', { name: 'Save' }).click()
    await created

    // Canonical row renders in the same mounted tree — no reload, no refetch
    await expect(section.getByText(HABIT_CREATE)).toBeVisible({ timeout: 10_000 })
    expect(new URL(page.url()).pathname).toBe('/')
    const marker = await page.evaluate(
        () => (window as Window & { __p5Marker?: string }).__p5Marker
    )
    expect(marker, 'page must not have reloaded after creation').toBe('alive')

    await page.screenshot({ path: `${ARTIFACT_DIR}/habit-optimistic-creation.png` })
})

// ─────────────────────────────────────────────────────────────────────────────
// 4. Habit completion → activity log → heatmap; uncheck creates no phantom
// ─────────────────────────────────────────────────────────────────────────────
test('habit completion registers one heatmap activity; unchecking creates no phantom duplicates', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const today = localDateString()

    const before = await countTodayActivity(page)

    await page.goto('/')
    await waitForDashboard(page)
    await dismissBottomRightOverlays(page)

    const section = page.locator('[data-section-id="habits"]')
    const chip = section.locator('.habit-chip').filter({ hasText: HABIT_HEATMAP })
    await expect(chip).toBeVisible()

    const patched = page.waitForResponse(
        (res) =>
            res.url().includes('/api/habits') &&
            res.request().method() === 'PATCH' &&
            res.ok()
    )
    await chip.getByRole('button', { name: 'Mark complete' }).click()
    await patched
    // No immediate optimistic-state assert here: dev-server Fast Refresh can
    // drop in-flight updates. Completion is proven by the activity delta, the
    // heatmap, and the checked chip on the next fresh page load (step below).

    const after = await countTodayActivity(page)
    expect(after, 'completing the habit must log exactly one activity event').toBe(before + 1)

    // The activity must land on today's heatmap cell (level ≥ 1)
    await page.goto('/stats')
    await acceptCookieConsent(page)
    const cell = page.locator(`rect[data-date="${today}"]`)
    await expect(cell, 'today cell must exist once activity is logged').toBeVisible({ timeout: 30_000 })
    await expect(cell).toHaveAttribute('data-level', /^[1-4]$/)
    await page.screenshot({ path: `${ARTIFACT_DIR}/stats-habit-heatmap.png`, fullPage: true })

    // Uncheck: state flips back, activity count is stable (no duplicate, no removal)
    await page.goto('/')
    await waitForDashboard(page)
    await dismissBottomRightOverlays(page)

    const chipAgain = section.locator('.habit-chip').filter({ hasText: HABIT_HEATMAP })
    // Fresh load proves the earlier completion persisted server-side
    await expect(chipAgain).toHaveAttribute('data-completed', 'true', { timeout: 15_000 })
    const unpatched = page.waitForResponse(
        (res) =>
            res.url().includes('/api/habits') &&
            res.request().method() === 'PATCH' &&
            res.ok()
    )
    await chipAgain.getByRole('button', { name: 'Mark incomplete' }).click()
    await unpatched

    const final = await countTodayActivity(page)
    expect(final, 'unchecking must not create or remove activity events').toBe(after)

    // Verify the unchecked UI from fresh server truth: the dev server's
    // Fast Refresh can drop an in-flight optimistic update mid-click, so a
    // reload makes this assertion deterministic (server row is completed=false).
    await page.reload()
    await page.waitForSelector('[data-section-id]', { timeout: 60_000 })
    await dismissBottomRightOverlays(page)
    const chipFinal = section.locator('.habit-chip').filter({ hasText: HABIT_HEATMAP })
    await expect(chipFinal).toHaveAttribute('data-completed', 'false', { timeout: 15_000 })
})
