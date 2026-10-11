import { test, expect, Page } from '@playwright/test'

/**
 * Phase 2 — Today Page & Responsive CSS Grid verification.
 *
 * Contract requirements covered here:
 *  1. Mathematical zero-overlap invariant across the full viewport matrix
 *  2. Dynamic expansion push-down via the real todo creation UI
 *  3. No horizontal scroll at any viewport
 *  4. Edit-mode hide/reorder persistence after reload
 *  5. Today → Focus → Week → Today navigation stability (zero page/console errors)
 *  6. Full-page screenshot evidence at every viewport (tests/artifacts/phase-2/)
 *  +  Bundle fixes for the 5 specified UI defects, verified through the DOM
 *  +  Customization preservation (sticky variant, washi tape, pin, overflow)
 */

type Rect = { id: string; top: number; bottom: number; left: number; right: number }

const ARTIFACT_DIR = 'tests/artifacts/phase-2'
const TOLERANCE = 2 // px, per contract §7.1

const VIEWPORTS = [
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'tablet-820', width: 820, height: 1180 },
    { name: 'tablet-900', width: 900, height: 1200 },
    { name: 'tablet-1023', width: 1023, height: 1366 },
    { name: 'desktop-1440', width: 1440, height: 900 },
] as const

async function getSectionRects(page: Page): Promise<Rect[]> {
    return page.evaluate((sel) => {
        return Array.from(document.querySelectorAll<HTMLElement>(sel))
            .filter(el => {
                const s = getComputedStyle(el)
                if (s.display === 'none' || s.visibility === 'hidden') return false
                const r = el.getBoundingClientRect()
                return r.width > 0 && r.height > 0
            })
            .map(el => {
                const r = el.getBoundingClientRect()
                // Document coordinates: getBoundingClientRect is viewport-relative,
                // but fill/click auto-scroll the page between measurements.
                return {
                    id: el.dataset.sectionId || 'unknown',
                    top: r.top + window.scrollY,
                    bottom: r.bottom + window.scrollY,
                    left: r.left + window.scrollX,
                    right: r.right + window.scrollX,
                }
            })
    }, '[data-section-id]')
}

function findIntersections(rects: Rect[], tolerance = TOLERANCE): Array<[string, string]> {
    const bad: Array<[string, string]> = []
    for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i]
            const b = rects[j]
            // Contract formula: separated iff ANY of the four edge conditions holds
            const separated =
                a.bottom <= b.top + tolerance ||
                a.top >= b.bottom - tolerance ||
                a.right <= b.left + tolerance ||
                a.left >= b.right - tolerance
            if (!separated) bad.push([a.id, b.id])
        }
    }
    return bad
}

async function expectNoHorizontalOverflow(page: Page, label: string) {
    const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
    )
    expect(overflow, `horizontal overflow on ${label}: ${overflow}px`).toBeLessThanOrEqual(0)
}

async function waitForDashboard(page: Page) {
    await page.waitForSelector('[data-onboarding="edit-mode"]', { timeout: 60_000 })
    await page.waitForSelector('[data-section-id]', { timeout: 60_000 })
    // Let entrance animations, dynamic imports, and hydration settle so
    // bounding rectangles are stable before measurement.
    await page.waitForTimeout(1200)
}

/**
 * Bottom-right overlays sit on top of the fixed Edit Layout FAB and
 * intercept its clicks: the first-run welcome toast (bottom-right, 8s)
 * and the cookie-consent dialog (persistent until answered).
 */
async function dismissBottomRightOverlays(page: Page) {
    const cookieDialog = page.locator('aside[aria-label="Cookie preferences"]')
    try {
        await cookieDialog.waitFor({ state: 'visible', timeout: 3000 })
    } catch {
        // consent already answered
    }
    const accept = cookieDialog.getByRole('button', { name: 'Accept' })
    if (await accept.isVisible().catch(() => false)) await accept.click()

    // The welcome toast fires 2s after mount; under full-suite load it can
    // land (or land a second time) after a single dismiss pass. Loop until
    // the bottom-right corner is provably clear before any FAB click.
    const toasts = page.locator('[data-sonner-toast]')
    // Give a not-yet-fired toast time to appear, then close until none remain.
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

/**
 * Suppress the first-run welcome toast at the source: it renders
 * bottom-right for 8s and overlaps the fixed Edit Layout FAB. Seeding the
 * completion flag before any script runs makes the overlay deterministic
 * (no timer, no race with dismissBottomRightOverlays).
 */
test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
        try {
            localStorage.setItem('firstRunToastShown', 'true')
        } catch {
            // storage unavailable — dismiss helper still covers it
        }
    })
})

async function getGridColumnCount(page: Page): Promise<number> {
    return page.evaluate(() => {
        const canvas = document.querySelector('.journal-canvas')
        if (!canvas) return -1
        const template = getComputedStyle(canvas).gridTemplateColumns
        return template.trim().split(/\s+/).filter(Boolean).length
    })
}

async function getRenderedOrder(page: Page): Promise<string[]> {
    return page.$$eval('[data-section-id]', els =>
        els.map(el => (el as HTMLElement).dataset.sectionId || 'unknown')
    )
}

async function deleteTodosByTitle(page: Page, titles: string[]) {
    const ids: string[] = await page.evaluate(async (ts) => {
        const res = await fetch('/api/todos?filter=all')
        const json = await res.json()
        const data = json.data || []
        return data
            .filter((t: any) => ts.includes(t.title))
            .map((t: any) => t.id)
    }, titles)
    for (const id of ids) {
        await page.request.delete(`/api/todos?todoId=${encodeURIComponent(id)}`)
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// 1–6. Viewport matrix: zero overlap, zero horizontal scroll, grid structure,
//      full-page screenshots
// ─────────────────────────────────────────────────────────────────────────────
for (const vp of VIEWPORTS) {
    test(`zero-overlap responsive grid @ ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height })
        await page.goto('/')
        await waitForDashboard(page)

        // Invariant 3: no horizontal scroll
        await expectNoHorizontalOverflow(page, vp.name)

        // Structure: container is a CSS grid with the expected track count
        const cols = await getGridColumnCount(page)
        if (vp.width < 768) {
            expect(cols, 'mobile must be single column').toBe(1)
        } else if (vp.width < 1024) {
            expect(cols, 'tablet must be two columns').toBe(2)
        } else {
            expect(cols, 'desktop must be 12 columns').toBe(12)
        }

        // Invariant 1: zero card intersections
        const rects = await getSectionRects(page)
        expect(rects.length, 'expected rendered dashboard sections').toBeGreaterThanOrEqual(2)
        const intersections = findIntersections(rects)
        expect(
            intersections,
            `intersections: ${JSON.stringify(intersections)}`
        ).toHaveLength(0)

        // Evidence screenshot
        await page.screenshot({
            path: `${ARTIFACT_DIR}/today-${vp.name}.png`,
            fullPage: true,
        })
    })
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Dynamic expansion push-down — through the real todo creation UI
// ─────────────────────────────────────────────────────────────────────────────
async function runExpansionScenario(page: Page, width: number, height: number) {
    const titles = Array.from({ length: 5 }, (_, i) => `Phase 2 expansion ${i + 1}`)
    const starters = ['Phase 2 expansion starter A', 'Phase 2 expansion starter B']

    // Fixture hygiene: remove leftovers from previous (possibly crashed) runs,
    // then seed two starter rows. Seeding matters: the empty-state block is
    // nearly as tall as five todo rows (626px vs 667px observed), so an
    // empty→5 comparison only grows ~41px while the streak card above the
    // Tasks section varies 140↔231px between loads — both made the bottom-delta
    // assertion flaky. With 2 seeded rows, +5 UI adds grow the card ~350px.
    await page.goto('/')
    await waitForDashboard(page)
    await deleteTodosByTitle(page, [...starters, ...titles])
    for (let i = 0; i < starters.length; i++) {
        const res = await page.request.post('/api/todos', {
            data: { title: starters[i], priority: 'medium', order: i + 1 },
        })
        expect(res.ok(), `starter todo creation: ${res.status()}`).toBeTruthy()
    }
    await page.reload()
    await waitForDashboard(page)

    const before = await getSectionRects(page)
    const todoBefore = before.find(r => r.id === 'todo')
    expect(todoBefore, 'Tasks section must be present').toBeTruthy()

    // Sections geometrically below the Tasks card before expansion
    const belowBefore = before.filter(r => r.top >= todoBefore!.bottom)
    expect(belowBefore.length, 'expected sections below Tasks').toBeGreaterThan(0)

    // Add 5 todos through the application's own form
    for (const title of titles) {
        await page.fill('input[aria-label="New task title"]', title)
        await page.click('form button[type="submit"]')
        await expect(
            page.getByText(title, { exact: false }).first(),
            `todo "${title}" should render after add`
        ).toBeVisible({ timeout: 15_000 })
    }
    await page.waitForTimeout(600)

    const after = await getSectionRects(page)
    const todoAfter = after.find(r => r.id === 'todo')
    expect(todoAfter, 'Tasks section must still exist').toBeTruthy()
    expect(
        todoAfter!.bottom,
        'Tasks card must grow vertically with its content'
    ).toBeGreaterThan(todoBefore!.bottom + 50)

    // Every section that was below Tasks must have been pushed down
    for (const b of belowBefore) {
        const a = after.find(r => r.id === b.id)
        expect(a, `section ${b.id} must still render after expansion`).toBeTruthy()
        expect(
            a!.top,
            `section ${b.id} must shift downward when Tasks expands`
        ).toBeGreaterThan(b.top)
    }

    // Zero overlap was created by the expansion
    const intersections = findIntersections(after)
    expect(intersections, `post-expansion intersections: ${JSON.stringify(intersections)}`).toHaveLength(0)
    await expectNoHorizontalOverflow(page, `expansion @${width}px`)

    await page.screenshot({
        path: `${ARTIFACT_DIR}/today-expanded-${width}.png`,
        fullPage: true,
    })

    // Cleanup — keep the E2E user's list deterministic across runs
    await deleteTodosByTitle(page, [...starters, ...titles])
}

test('dynamic expansion: adding 5 todos pushes sections down, zero overlap @ mobile 390', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await runExpansionScenario(page, 390, 844)
})

test('dynamic expansion: adding 5 todos pushes sections down, zero overlap @ desktop 1440', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await runExpansionScenario(page, 1440, 900)
})

// ─────────────────────────────────────────────────────────────────────────────
// 4. Edit mode: hide + discrete reorder + persistence after reload
// ─────────────────────────────────────────────────────────────────────────────
test('edit mode hide + reorder persists after reload', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await waitForDashboard(page)
    await dismissBottomRightOverlays(page)

    const initialOrder = await getRenderedOrder(page)
    expect(initialOrder.length).toBeGreaterThanOrEqual(3)

    // Enter edit mode
    await page.click('[data-onboarding="edit-mode"]')
    await expect(page.locator('.editing-toolbar')).toBeVisible()

    // Prayer starts hidden by default → show it first…
    await page.locator('div[aria-label="Show Prayer Times"]').first().click()
    await expect(page.locator('[data-section-id="prayer"]')).toBeVisible()

    // …then hide it via the visibility toggle (contract step)
    await page.locator('button[aria-label="Hide Prayer Times"]').click()
    await expect(page.locator('[data-section-id="prayer"]')).toHaveCount(0)

    // Discrete reorder: move the first section down one slot
    // Phase 7: section header renamed "Today's Tasks" → "Today's Focus" (spec 4.6)
    await page.locator('button[aria-label="Move Today\'s Focus down"]').click()
    const afterMove = await getRenderedOrder(page)
    expect(afterMove, 'order must change after Move Down').not.toEqual(initialOrder)

    // Exit edit mode
    await page.click('button[aria-label="Lock layout and exit editing"]')
    await expect(page.locator('.editing-toolbar')).toHaveCount(0)

    // View mode: prayer hidden, new order live
    await expect(page.locator('[data-section-id="prayer"]')).toHaveCount(0)
    const viewOrder = await getRenderedOrder(page)
    expect(viewOrder).toEqual(afterMove)

    // Reload — both must survive
    await page.reload()
    await waitForDashboard(page)
    await expect(page.locator('[data-section-id="prayer"]')).toHaveCount(0)
    const reloadedOrder = await getRenderedOrder(page)
    expect(reloadedOrder, 'order must persist across reload').toEqual(afterMove)

    // localStorage is the source of truth for both keys
    const stored = await page.evaluate(() => ({
        order: JSON.parse(localStorage.getItem('dashboard_section_order') || 'null'),
        hidden: JSON.parse(localStorage.getItem('dashboard_hidden_sections') || 'null'),
    }))
    expect(Array.isArray(stored.order), 'dashboard_section_order must exist').toBe(true)
    expect(stored.hidden, 'prayer must be persisted in dashboard_hidden_sections').toContain('prayer')
    const storedRendered = (stored.order as string[]).filter(id => afterMove.includes(id))
    expect(storedRendered, 'persisted order must match rendered order').toEqual(afterMove)

    // Zero overlap still holds after the persisted layout
    expect(findIntersections(await getSectionRects(page))).toHaveLength(0)
})

// ─────────────────────────────────────────────────────────────────────────────
// 5. Cross-page navigation: Today → Focus → Week → Today
// ─────────────────────────────────────────────────────────────────────────────
test('navigation Today → Focus → Week → Today is clean (no page/console errors, no overflow)', async ({ page }) => {
    test.setTimeout(180_000)

    const pageErrors: string[] = []
    const consoleErrors: string[] = []
    page.on('pageerror', err => pageErrors.push(String(err)))
    page.on('console', msg => {
        if (msg.type() === 'error') consoleErrors.push(msg.text())
    })

    const visit = async (path: string) => {
        const resp = await page.goto(path, { waitUntil: 'load', timeout: 60_000 })
        expect(resp?.status(), `HTTP status for ${path}`).toBeLessThan(400)
        await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {})
        await expectNoHorizontalOverflow(page, path)
    }

    // Today (start)
    await visit('/')
    await waitForDashboard(page)
    await expect(page.locator('[data-section-id="todays-focus"]')).toBeVisible()
    await expect(page.locator('[data-section-id="todo"]')).toBeVisible()
    expect(findIntersections(await getSectionRects(page))).toHaveLength(0)

    // Focus
    await visit('/focus')
    await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 20_000 })
    expect(page.url()).toContain('/focus')

    // Week
    await visit('/week')
    await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 20_000 })
    expect(page.url()).toContain('/week')

    // Back to Today — layout must stabilize cleanly
    await visit('/')
    await waitForDashboard(page)
    await expect(page.locator('[data-section-id="todays-focus"]')).toBeVisible()
    await expect(page.locator('[data-section-id="schedule"]')).toBeVisible()
    expect(findIntersections(await getSectionRects(page))).toHaveLength(0)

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
})

// ─────────────────────────────────────────────────────────────────────────────
// Customization preservation: sticky variant, washi tape, pin, overflow
// ─────────────────────────────────────────────────────────────────────────────
test('preserves sticky variant, washi tape, pin decorations, and attachment overflow', async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('dashboard_section_appearances', JSON.stringify({
            'mood-checkin': { variant: 'sticky', color: 'sage' },
        }))
        localStorage.setItem('dashboard_section_attachments', JSON.stringify({
            'todays-focus': { type: 'washi', washiColor: 'rose' },
            'schedule': { type: 'pin', pinColor: 'red' },
        }))
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await waitForDashboard(page)

    // Sticky variant class applied
    const mood = page.locator('[data-section-id="mood-checkin"]')
    await expect(mood).toHaveClass(/note-card/)
    await expect(mood).toHaveClass(/note-sage/)

    // Washi tape renders and the card must NOT clip it
    const focus = page.locator('[data-section-id="todays-focus"]')
    await expect(focus).toHaveAttribute('data-attachment', 'washi')
    await expect(focus.locator('.section-attachment-washi')).toBeVisible()
    expect(await focus.evaluate(el => getComputedStyle(el).overflow)).toBe('visible')

    // Push pin renders with overflow visible too
    const schedule = page.locator('[data-section-id="schedule"]')
    await expect(schedule).toHaveAttribute('data-attachment', 'pin')
    await expect(schedule.locator('.section-attachment-pin')).toBeVisible()
    expect(await schedule.evaluate(el => getComputedStyle(el).overflow)).toBe('visible')

    // Cards without attachments keep clipping (unchanged behavior)
    const todo = page.locator('[data-section-id="todo"]')
    expect(await todo.evaluate(el => getComputedStyle(el).overflow)).toBe('hidden')

    expect(findIntersections(await getSectionRects(page))).toHaveLength(0)
    await page.screenshot({ path: `${ARTIFACT_DIR}/today-attachments-1440.png`, fullPage: true })
})

// ─────────────────────────────────────────────────────────────────────────────
// Bundled UI defect fixes — verified through the live DOM
// ─────────────────────────────────────────────────────────────────────────────

test('defect 1: WeekNavigation Today button standardized to btn btn-secondary btn-sm', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    // A past week makes the Today button render (hidden on the current week)
    await page.goto('/week?week=2026-08-10')
    await page.waitForLoadState('networkidle', { timeout: 30_000 })

    const todayBtn = page.locator('button[title="Go to current week"]')
    await expect(todayBtn).toBeVisible()
    await expect(todayBtn).toHaveText('Today')
    const cls = (await todayBtn.getAttribute('class')) || ''
    expect(cls, 'must use the shared button tokens').toContain('btn ')
    expect(cls).toContain('btn-secondary')
    expect(cls).toContain('btn-sm')
    expect(cls, 'inline min-height styling must be gone').not.toContain('min-h-[44px]')

    await todayBtn.screenshot({ path: `${ARTIFACT_DIR}/defect1-weeknav-today.png` })
})

test('defect 2: datepicker icon no longer collides with the native picker zone', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await waitForDashboard(page)

    await page.click('button:has-text("More options")')
    const dateInput = page.locator('input[type="date"][aria-label="Due date"]')
    await expect(dateInput).toBeVisible()

    // Input group now reserves icon space (pl-9) instead of pl-8
    const inputCls = (await dateInput.getAttribute('class')) || ''
    expect(inputCls, 'date input must reserve icon padding').toContain('pl-9')

    // Icon sits at left-3 and cannot intercept clicks on the input
    const wrapper = dateInput.locator('..')
    const icon = wrapper.locator('svg').first()
    await expect(icon).toHaveClass(/left-3/)
    await expect(icon).toHaveClass(/pointer-events-none/)

    await wrapper.screenshot({ path: `${ARTIFACT_DIR}/defect2-datepicker.png` })
})

test('defect 3: EmptyState action button uses btn btn-primary btn-sm', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await waitForDashboard(page)

    // Ensure an empty list so the EmptyState renders (fixture via API)
    const ids: string[] = await page.evaluate(async () => {
        const res = await fetch('/api/todos?filter=all')
        const json = await res.json()
        return (json.data || []).map((t: any) => t.id)
    })
    for (const id of ids) {
        await page.request.delete(`/api/todos?todoId=${encodeURIComponent(id)}`)
    }
    await page.reload()
    await waitForDashboard(page)

    const emptyAction = page.getByRole('button', { name: 'Add Task' })
    await expect(emptyAction).toBeVisible()
    const cls = (await emptyAction.getAttribute('class')) || ''
    expect(cls).toContain('btn ')
    expect(cls).toContain('btn-primary')
    expect(cls).toContain('btn-sm')
    expect(cls, 'washed-out inline styling must be gone').not.toContain('bg-primary/10')

    await emptyAction.screenshot({ path: `${ARTIFACT_DIR}/defect3-emptystate.png` })
})

test('defect 4: shortcuts modal renders without duplicate React keys', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const allMessages: string[] = []
    page.on('console', msg => allMessages.push(`${msg.type()}: ${msg.text()}`))

    await page.goto('/')
    await waitForDashboard(page)

    // Open the help modal with '?'
    await page.keyboard.press('?')
    // Scope by accessible name: a cookie-preferences dialog may also be present
    const dialog = page.getByRole('dialog', { name: 'Keyboard Shortcuts' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('Command palette')
    // Rows rendered (shortcuts list populated)
    const rowCount = await dialog.locator('kbd').count()
    expect(rowCount, 'shortcut rows with kbd labels expected').toBeGreaterThan(5)
    await page.keyboard.press('Escape')

    const duplicateKeyWarnings = allMessages.filter(m =>
        /Encountered two children with the same key|unique "key"|duplicate key/i.test(m)
    )
    expect(duplicateKeyWarnings, duplicateKeyWarnings.join(' | ')).toHaveLength(0)
})

test('defect 5: CommandPalette key handler tolerates events with undefined key', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const pageErrors: string[] = []
    page.on('pageerror', err => pageErrors.push(String(err)))

    await page.goto('/')
    await waitForDashboard(page)

    // Synthesize a keydown whose `key` is undefined (IME/synthetic edge case)
    const crashed = await page.evaluate(() => {
        const target = (document.querySelector('[data-onboarding="edit-mode"]') || document.body) as Element
        const ev = new KeyboardEvent('keydown', { code: 'KeyK', bubbles: true, cancelable: true })
        Object.defineProperty(ev, 'key', { value: undefined, configurable: true })
        target.dispatchEvent(ev)
        return false
    })
    expect(crashed).toBe(false)
    await page.waitForTimeout(500)

    expect(pageErrors, `undefined-key keydown crashed: ${pageErrors.join(' | ')}`).toHaveLength(0)
    // Page still interactive after the synthetic event
    await expect(page.locator('[data-onboarding="edit-mode"]')).toBeVisible()
})
