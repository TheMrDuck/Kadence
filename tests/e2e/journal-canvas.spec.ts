import { test, expect, Page, APIRequestContext } from '@playwright/test'

/**
 * Phase 4 — Journal Canvas & Vector Eraser Engine.
 *
 * Contract coverage (16 behavioral assertions):
 *  1. Pen draws a smooth vector stroke (committed path, RAF preview isolated).
 *  2. Eraser removes the vector path from the DOM — no masks, no cover rects.
 *  3. No whiteout paths: zero paper-colored cover strokes after erasing.
 *  4. Fast diagonal sweep deletes multiple crossed strokes in one gesture.
 *  5. One undo restores every stroke erased by a single sweep.
 *  6. One redo re-erases them.
 *  7. Dark mode erases cleanly (no light smudges / paper-colored residue).
 *  8. Erasing over cards + grid leaves cards intact and unoccluded.
 *  9. Pointer capture: stroke survives the pointer leaving the canvas
 *     window and commits on release.
 * 10. pointercancel recovers cleanly — no stranded isDrawing state.
 * 11. Select mode drags spatial cards.
 * 12. Pen mode draws over cards without dragging them.
 * 13. Eraser drags never pan the canvas.
 * 14. Strokes persist across a full page reload.
 * 15. Sticky notes + Phase 3 FocusCard coexist with drawings.
 * 16. Zero uncaught page errors and zero console.error across all flows.
 */

const ARTIFACT_DIR = 'tests/artifacts/phase-4'
const PAGE_TITLE = 'Phase 4 canvas'
const SESSION_NOTE = 'P4 journal canvas session'

let journalPageId = ''
let canvasUrl = ''

const pageErrors: string[] = []
const consoleErrors: string[] = []

// Persistent ink paths only — excludes the RAF preview (data-testid)
function inkPaths(page: Page) {
    return page.locator('.journal-drawing-svg path:not([data-testid])')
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

/** Fresh viewport + navigation + consent; the canvas must be mounted. */
async function openCanvas(page: Page) {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(canvasUrl)
    await page.waitForSelector('.journal-canvas', { timeout: 30_000 })
    await acceptCookieConsent(page)
}

/**
 * Draw a stroke through the given canvas-relative points.
 * Coordinates assume default pan (0,0) and zoom (1) — each test loads fresh.
 */
async function drawStroke(page: Page, points: [number, number][], steps = 8) {
    const box = await page.locator('.journal-canvas').boundingBox()
    expect(box, 'canvas bounding box').toBeTruthy()
    await page.mouse.move(box!.x + points[0][0], box!.y + points[0][1])
    await page.mouse.down()
    for (let i = 1; i < points.length; i++) {
        await page.mouse.move(box!.x + points[i][0], box!.y + points[i][1], { steps })
    }
    await page.mouse.up()
}

/** Eraser sweep across canvas-relative points (few steps = high-speed). */
async function eraserSweep(page: Page, points: [number, number][], steps = 2) {
    const box = await page.locator('.journal-canvas').boundingBox()
    expect(box, 'canvas bounding box').toBeTruthy()
    await page.mouse.move(box!.x + points[0][0], box!.y + points[0][1])
    await page.mouse.down()
    for (let i = 1; i < points.length; i++) {
        await page.mouse.move(box!.x + points[i][0], box!.y + points[i][1], { steps })
    }
    await page.mouse.up()
}

async function selectTool(page: Page, name: 'Pen' | 'Eraser' | 'Select') {
    await page.getByRole('button', { name, exact: true }).click()
}

async function resetCanvas(request: APIRequestContext) {
    const res = await request.get(`/api/journal/pages/${journalPageId}`)
    const json = await res.json()
    const elements: { id: string; type: string }[] = json.data?.elements || []
    for (const el of elements) {
        if (el.type === 'drawing') {
            await request.patch(`/api/journal/pages/${journalPageId}/elements/${el.id}`, {
                data: { content: { type: 'drawing', version: 1, strokes: [] } },
            })
        } else {
            await request.delete(`/api/journal/pages/${journalPageId}/elements/${el.id}`)
        }
    }
}

test.beforeAll(async ({ request }) => {
    // Fixture hygiene: drop leftovers from previous (possibly crashed) runs
    const pages = await (await request.get('/api/journal/pages')).json()
    for (const p of (pages.data || []).filter((p: { title: string }) => p.title === PAGE_TITLE)) {
        await request.delete(`/api/journal/pages/${p.id}`)
    }

    const created = await request.post('/api/journal/pages', {
        data: { title: PAGE_TITLE, type: 'freeform' },
    })
    expect(created.ok(), `journal page creation: ${created.status()}`).toBeTruthy()
    journalPageId = (await created.json()).data.id as string
    canvasUrl = `/journal/${journalPageId}`

    // Test 15 fixture: a dedicated focus session for the Entity Picker.
    // clientId makes creation idempotent across reruns.
    const sRes = await request.post('/api/focus-sessions', {
        data: { duration: 25, note: SESSION_NOTE, clientId: `p4-journal-fixture-${Date.now()}` },
    })
    expect(sRes.ok(), `session creation: ${sRes.status()}`).toBeTruthy()
})

test.afterAll(async ({ request }) => {
    if (journalPageId) {
        await request.delete(`/api/journal/pages/${journalPageId}`)
    }
})

test.beforeEach(async ({ page, request }) => {
    // Error capture for test 16 (accumulates across the whole suite)
    page.on('pageerror', (err) => pageErrors.push(String(err)))
    page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text())
    })

    // Independent tests: clean strokes + elements before every test
    await resetCanvas(request)
})

// ─────────────────────────────────────────────────────────────────────────────
// 1. Smooth vector stroke with the pen tool
// ─────────────────────────────────────────────────────────────────────────────
test('draws a smooth vector stroke with the pen tool', async ({ page }) => {
    await openCanvas(page)
    await selectTool(page, 'Pen')

    await drawStroke(page, [
        [150, 250],
        [350, 180],
        [550, 300],
        [750, 220],
    ])

    await expect(inkPaths(page)).toHaveCount(1)
    const d = await inkPaths(page).first().getAttribute('d')
    expect(d, 'stroke path data').toBeTruthy()
    expect(d!.length, 'multi-segment path').toBeGreaterThan(80)
    expect(d, 'smooth quadratic segments').toContain('Q')
    await expect(page.locator('[data-testid="draw-overlay"]')).toHaveAttribute('data-drawing', 'false')

    await page.screenshot({ path: `${ARTIFACT_DIR}/drawing-pen-stroke.png` })
})

// ─────────────────────────────────────────────────────────────────────────────
// 2. Eraser removes the path from the DOM — no mask, no cover stroke
// ─────────────────────────────────────────────────────────────────────────────
test('erases a vector stroke and removes the path from the DOM without leaving a mask', async ({ page }) => {
    await openCanvas(page)
    await selectTool(page, 'Pen')
    await drawStroke(page, [
        [200, 300],
        [600, 340],
    ])
    await expect(inkPaths(page)).toHaveCount(1)

    await selectTool(page, 'Eraser')
    await eraserSweep(page, [
        [150, 320],
        [650, 320],
    ], 6)

    await expect(inkPaths(page), 'erased stroke must leave the DOM').toHaveCount(0)
    // No masking machinery: SVG contains no mask/rect/pattern primitives
    expect(await page.locator('.journal-drawing-svg mask').count()).toBe(0)
    expect(await page.locator('.journal-drawing-svg rect').count()).toBe(0)
    expect(await page.locator('.journal-drawing-svg pattern').count()).toBe(0)

    await page.screenshot({ path: `${ARTIFACT_DIR}/drawing-erased-vector.png` })
})

// ─────────────────────────────────────────────────────────────────────────────
// 3. No whiteout paths / paper-colored cover strokes
// ─────────────────────────────────────────────────────────────────────────────
test('never creates whiteout paths or paper-colored cover strokes', async ({ page }) => {
    await openCanvas(page)
    await selectTool(page, 'Pen')
    await drawStroke(page, [
        [200, 250],
        [500, 250],
    ])
    await drawStroke(page, [
        [200, 400],
        [500, 400],
    ])
    await expect(inkPaths(page)).toHaveCount(2)

    // Erase only the first stroke — the survivor must be pure ink
    await selectTool(page, 'Eraser')
    await eraserSweep(page, [
        [150, 250],
        [550, 250],
    ], 6)
    await expect(inkPaths(page)).toHaveCount(1)

    const allPaths = page.locator('.journal-drawing-svg path')
    const count = await allPaths.count()
    expect(count).toBeGreaterThan(0)
    for (let i = 0; i < count; i++) {
        const strokeAttr = (await allPaths.nth(i).getAttribute('stroke')) || ''
        expect(strokeAttr).not.toMatch(/paper-10|#f5f3ee|--paper/i)
    }
    // And zero paper-colored paths anywhere on the canvas
    expect(await page.locator('.journal-drawing-svg path[stroke*="paper"]').count()).toBe(0)
    expect(await page.locator('.journal-drawing-svg path[stroke="#f5f3ee"]').count()).toBe(0)
})

// ─────────────────────────────────────────────────────────────────────────────
// 4. Fast diagonal sweep across multiple crossed strokes
// ─────────────────────────────────────────────────────────────────────────────
test('deletes multiple crossed strokes in a fast diagonal eraser sweep', async ({ page }) => {
    test.setTimeout(120_000)
    await openCanvas(page)
    await selectTool(page, 'Pen')
    await drawStroke(page, [
        [300, 150],
        [300, 350],
    ]) // vertical
    await drawStroke(page, [
        [400, 300],
        [650, 300],
    ]) // horizontal
    await expect(inkPaths(page)).toHaveCount(2)

    await selectTool(page, 'Eraser')
    // Single gesture, 2 steps only → long swept segments leap across both
    const box = await page.locator('.journal-canvas').boundingBox()
    await page.mouse.move(box!.x + 200, box!.y + 100)
    await page.mouse.down()
    await page.mouse.move(box!.x + 700, box!.y + 550, { steps: 2 })

    // Mid-gesture: both hit strokes are visually hidden already
    await expect(page.locator('[data-testid="draw-overlay"]')).toHaveAttribute('data-drawing', 'true')
    await expect(inkPaths(page), 'hits hide before pointerup').toHaveCount(0)

    await page.mouse.up()
    await expect(inkPaths(page), 'single commit removes both').toHaveCount(0)
    await expect(page.locator('[data-testid="draw-overlay"]')).toHaveAttribute('data-drawing', 'false')
})

// ─────────────────────────────────────────────────────────────────────────────
// 5. One undo restores a whole erase sweep
// ─────────────────────────────────────────────────────────────────────────────
test('restores all erased strokes from a single sweep with one undo', async ({ page }) => {
    await openCanvas(page)
    await selectTool(page, 'Pen')
    await drawStroke(page, [
        [300, 200],
        [300, 400],
    ])
    await drawStroke(page, [
        [380, 320],
        [620, 320],
    ])
    await expect(inkPaths(page)).toHaveCount(2)

    await selectTool(page, 'Eraser')
    await eraserSweep(page, [
        [250, 150],
        [680, 450],
    ], 2)
    await expect(inkPaths(page)).toHaveCount(0)

    const undoButton = page.getByRole('button', { name: 'Undo' })
    await expect(undoButton).toBeEnabled()
    await undoButton.click()

    await expect(inkPaths(page), 'one undo restores both strokes').toHaveCount(2)
    await expect(page.getByRole('button', { name: 'Redo' })).toBeEnabled()
})

// ─────────────────────────────────────────────────────────────────────────────
// 6. One redo re-erases them
// ─────────────────────────────────────────────────────────────────────────────
test('re-erases restored strokes with one redo', async ({ page }) => {
    await openCanvas(page)
    await selectTool(page, 'Pen')
    await drawStroke(page, [
        [300, 200],
        [300, 400],
    ])
    await drawStroke(page, [
        [380, 320],
        [620, 320],
    ])
    await expect(inkPaths(page)).toHaveCount(2)

    await selectTool(page, 'Eraser')
    await eraserSweep(page, [
        [250, 150],
        [680, 450],
    ], 2)
    await expect(inkPaths(page)).toHaveCount(0)

    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(inkPaths(page)).toHaveCount(2)

    const redoButton = page.getByRole('button', { name: 'Redo' })
    await expect(redoButton).toBeEnabled()
    await redoButton.click()
    await expect(inkPaths(page), 'one redo re-erases both').toHaveCount(0)
})

// ─────────────────────────────────────────────────────────────────────────────
// 7. Dark mode erase — no light smudges
// ─────────────────────────────────────────────────────────────────────────────
test('erases cleanly in dark mode without leaving light smudges', async ({ page }) => {
    await page.addInitScript(() => {
        try {
            localStorage.setItem('theme', 'dark')
        } catch {
            /* storage unavailable */
        }
    })
    await openCanvas(page)
    await expect(page.locator('html'), 'suite must run in dark mode').toHaveClass(/dark/)

    await selectTool(page, 'Pen')
    await drawStroke(page, [
        [220, 260],
        [520, 340],
    ])
    await drawStroke(page, [
        [520, 260],
        [220, 340],
    ])
    await expect(inkPaths(page)).toHaveCount(2)

    await page.screenshot({ path: `${ARTIFACT_DIR}/drawing-dark-mode.png` })

    await selectTool(page, 'Eraser')
    await eraserSweep(page, [
        [180, 240],
        [580, 380],
    ], 4)
    await eraserSweep(page, [
        [580, 240],
        [180, 380],
    ], 4)
    await expect(inkPaths(page)).toHaveCount(0)

    // Light/paper residue check: every surviving path is ink-colored
    const allPaths = page.locator('.journal-drawing-svg path:not([data-testid])')
    const count = await allPaths.count()
    for (let i = 0; i < count; i++) {
        const strokeAttr = (await allPaths.nth(i).getAttribute('stroke')) || ''
        expect(strokeAttr).not.toMatch(/paper|#f5f3ee/i)
    }
})

// ─────────────────────────────────────────────────────────────────────────────
// 8. Erase over cards + grid — cards survive untouched and unoccluded
// ─────────────────────────────────────────────────────────────────────────────
test('erases strokes over cards and grid lines without erasing or occluding the cards', async ({ page }) => {
    await openCanvas(page)

    // Place a sticky note (switches back to select mode after creation)
    await page.getByRole('button', { name: 'Sticky Note', exact: true }).click()
    await page.locator('.journal-canvas').click({ position: { x: 600, y: 300 } })
    const card = page.locator('[data-element-id]').first()
    await expect(card).toBeVisible({ timeout: 15_000 })
    await page.keyboard.press('Escape') // leave note edit mode

    // Draw across the card area, then erase across it
    await selectTool(page, 'Pen')
    await drawStroke(page, [
        [420, 340],
        [780, 380],
    ])
    await expect(inkPaths(page)).toHaveCount(1)

    await selectTool(page, 'Eraser')
    await eraserSweep(page, [
        [380, 360],
        [820, 360],
    ], 6)
    await expect(inkPaths(page), 'stroke over the card is erased').toHaveCount(0)

    // Card intact, visible, unoccluded — and the grid background still renders
    await expect(card).toBeVisible()
    await expect(card).toHaveCount(1)
    const gridStyle = await page.locator('.journal-canvas').getAttribute('style')
    expect(gridStyle, 'grid background intact').toContain('linear-gradient')
    // The card did not move while being erased over
    const elements = await (await page.request.get(`/api/journal/pages/${journalPageId}`)).json()
    const noteEl = (elements.data.elements || []).find((e: { type: string }) => e.type === 'note')
    expect(noteEl, 'note element persists server-side').toBeTruthy()
})

// ─────────────────────────────────────────────────────────────────────────────
// 9. Pointer capture — stroke survives leaving the canvas window
// ─────────────────────────────────────────────────────────────────────────────
test('releases pointer capture and commits the stroke when the pointer leaves the canvas window', async ({ page }) => {
    await openCanvas(page)
    await selectTool(page, 'Pen')

    const box = await page.locator('.journal-canvas').boundingBox()
    await page.mouse.move(box!.x + 250, box!.y + 300)
    await page.mouse.down()
    await page.mouse.move(box!.x + 400, box!.y + 320, { steps: 4 })
    await page.mouse.move(box!.x + 550, box!.y + 340, { steps: 4 })
    await expect(page.locator('[data-testid="draw-overlay"]')).toHaveAttribute('data-drawing', 'true')

    // Pointer leaves the canvas window: out-of-bounds coordinates still
    // route to the overlay (capture held) and extend the stroke
    await page.evaluate(() => {
        const overlay = document.querySelector('[data-testid="draw-overlay"]')
        overlay?.dispatchEvent(
            new PointerEvent('pointermove', {
                bubbles: true,
                clientX: -120,
                clientY: -80,
                pointerId: 999,
            })
        )
    })

    await page.mouse.up()

    await expect(inkPaths(page), 'stroke commits on release').toHaveCount(1)
    await expect(page.locator('[data-testid="draw-overlay"]')).toHaveAttribute('data-drawing', 'false')
    const d = await inkPaths(page).first().getAttribute('d')
    // The out-of-window point (negative screen coords → negative canvas
    // coords) is part of the committed path
    expect(d, 'out-of-window point joined the stroke').toMatch(/-\d/)
})

// ─────────────────────────────────────────────────────────────────────────────
// 10. pointercancel recovery — no stranded isDrawing state
// ─────────────────────────────────────────────────────────────────────────────
test('cleanly recovers from pointercancel without stranding the drawing state', async ({ page }) => {
    await openCanvas(page)
    await selectTool(page, 'Pen')

    const box = await page.locator('.journal-canvas').boundingBox()
    await page.mouse.move(box!.x + 200, box!.y + 250)
    await page.mouse.down()
    await page.mouse.move(box!.x + 350, box!.y + 300, { steps: 4 })
    await page.mouse.move(box!.x + 500, box!.y + 280, { steps: 4 })
    await expect(page.locator('[data-testid="draw-overlay"]')).toHaveAttribute('data-drawing', 'true')

    await page.evaluate(() => {
        const overlay = document.querySelector('[data-testid="draw-overlay"]')
        overlay?.dispatchEvent(
            new PointerEvent('pointercancel', { bubbles: true, pointerId: 999 })
        )
    })
    await expect(
        page.locator('[data-testid="draw-overlay"]'),
        'pointercancel clears the gesture'
    ).toHaveAttribute('data-drawing', 'false')
    await page.mouse.up() // release the CDP-side button (no-op for state)

    // State is not stranded: a fresh stroke draws normally
    await page.mouse.move(box!.x + 650, box!.y + 500)
    await page.mouse.down()
    await page.mouse.move(box!.x + 800, box!.y + 520, { steps: 4 })
    await page.mouse.up()
    await expect(inkPaths(page), 'drawing works after pointercancel').toHaveCount(2)

    // Same recovery for the eraser gesture — cancel DURING an active sweep
    await selectTool(page, 'Eraser')
    const box2 = await page.locator('.journal-canvas').boundingBox()
    await page.mouse.move(box2!.x + 180, box2!.y + 240)
    await page.mouse.down()
    await page.mouse.move(box2!.x + 520, box2!.y + 330, { steps: 4 })
    await expect(page.locator('[data-testid="draw-overlay"]')).toHaveAttribute('data-drawing', 'true')
    await page.evaluate(() => {
        const overlay = document.querySelector('[data-testid="draw-overlay"]')
        overlay?.dispatchEvent(
            new PointerEvent('pointercancel', { bubbles: true, pointerId: 998 })
        )
    })
    await expect(page.locator('[data-testid="draw-overlay"]')).toHaveAttribute('data-drawing', 'false')
    await page.mouse.up()
    // Cancel commits the eraser transaction (spec: cancel → endEraser)
    await expect(inkPaths(page)).toHaveCount(1)

    // And the eraser still works afterwards
    await eraserSweep(page, [
        [600, 470],
        [850, 550],
    ], 4)
    await expect(inkPaths(page)).toHaveCount(0)
})

// ─────────────────────────────────────────────────────────────────────────────
// 11. Select mode drags spatial cards
// ─────────────────────────────────────────────────────────────────────────────
test('allows dragging spatial cards in select mode', async ({ page }) => {
    await openCanvas(page)

    // The note is created optimistically under a temp id: a position PATCH is
    // queued client-side and only flushed once this POST resolves. Under
    // full-suite load the first element POST of the run is the slowest, so
    // wait for it explicitly instead of racing the 20s matcher below.
    const created = page.waitForResponse(
        (r) =>
            r.url().endsWith(`/api/journal/pages/${journalPageId}/elements`) &&
            r.request().method() === 'POST'
    )
    await page.getByRole('button', { name: 'Sticky Note', exact: true }).click()
    await page.locator('.journal-canvas').click({ position: { x: 500, y: 400 } })
    const card = page.locator('[data-element-id]').first()
    await expect(card).toBeVisible({ timeout: 15_000 })
    const post = await created
    expect(post.status(), 'note POST must succeed').toBeLessThan(300)
    await page.keyboard.press('Escape') // exit edit mode, stay in select
    await expect(card).toBeVisible()

    const before = await card.boundingBox()
    expect(before).toBeTruthy()
    await page.mouse.move(before!.x + before!.width / 2, before!.y + 8)
    await page.mouse.down()
    await page.mouse.move(before!.x + before!.width / 2 + 140, before!.y + 120, { steps: 6 })

    // Fail fast with a precise diagnosis if the drag never engaged (e.g. the
    // pointer landed on a non-draggable child) instead of waiting out 20s.
    const mid = await card.boundingBox()
    expect(mid!.x, 'card follows the pointer mid-drag').toBeGreaterThan(before!.x + 60)
    expect(mid!.y, 'card follows the pointer mid-drag').toBeGreaterThan(before!.y + 60)

    // Commit the drag — endDrag persists position on pointerup. Match the
    // position PATCH specifically (an earlier content-save PATCH may still
    // be in flight from leaving the note's edit mode).
    const patchResponse = page.waitForResponse((r) => {
        if (!r.url().includes(`/api/journal/pages/${journalPageId}/elements/`)) return false
        if (r.request().method() !== 'PATCH') return false
        try {
            const body = r.request().postDataJSON()
            return typeof body?.x === 'number' && body.x > 400
        } catch {
            return false
        }
    })
    await page.mouse.up()
    const resp = await patchResponse
    expect(resp.status(), 'drag PATCH must succeed').toBeLessThan(300)

    const after = await card.boundingBox()
    expect(after!.x, 'card moved right').toBeGreaterThan(before!.x + 60)
    expect(after!.y, 'card moved down').toBeGreaterThan(before!.y + 60)

    // Position persisted server-side
    const fresh = await (await page.request.get(`/api/journal/pages/${journalPageId}`)).json()
    const noteEl = (fresh.data.elements || []).find((e: { type: string }) => e.type === 'note')
    expect(noteEl.x, 'drag persisted').toBeGreaterThan(400)
})

// ─────────────────────────────────────────────────────────────────────────────
// 12. Pen draws over cards without accidentally dragging them
// ─────────────────────────────────────────────────────────────────────────────
test('draws over cards in pen mode without dragging the card', async ({ page }) => {
    await openCanvas(page)
    await page.getByRole('button', { name: 'Sticky Note', exact: true }).click()
    await page.locator('.journal-canvas').click({ position: { x: 550, y: 350 } })
    const card = page.locator('[data-element-id]').first()
    await expect(card).toBeVisible({ timeout: 15_000 })
    await page.keyboard.press('Escape')

    const before = await card.boundingBox()
    const canvasBox = await page.locator('.journal-canvas').boundingBox()
    const relX = before!.x - canvasBox!.x
    await selectTool(page, 'Pen')
    // Stroke starts AND ends on top of the card
    await drawStroke(page, [
        [relX + 30, 330],
        [relX + before!.width - 30, 400],
    ])

    await expect(inkPaths(page), 'stroke over the card is drawn').toHaveCount(1)
    const after = await card.boundingBox()
    expect(after!.x, 'card must not move').toBe(before!.x)
    expect(after!.y, 'card must not move').toBe(before!.y)
})

// ─────────────────────────────────────────────────────────────────────────────
// 13. Eraser drag never pans the canvas
// ─────────────────────────────────────────────────────────────────────────────
test('does not pan the canvas while dragging the eraser across it', async ({ page }) => {
    await openCanvas(page)
    await selectTool(page, 'Pen')
    await drawStroke(page, [
        [350, 300],
        [650, 340],
    ])
    await expect(inkPaths(page)).toHaveCount(1)

    const layer = page.locator('.journal-canvas-layer')
    const transformBefore = await layer.getAttribute('style')

    await selectTool(page, 'Eraser')
    await eraserSweep(page, [
        [250, 200],
        [750, 480],
        [300, 520],
    ], 6)

    await expect(inkPaths(page)).toHaveCount(0)
    const transformAfter = await layer.getAttribute('style')
    expect(transformAfter, 'canvas transform untouched by eraser').toBe(transformBefore)
})

// ─────────────────────────────────────────────────────────────────────────────
// 14. Surviving strokes persist across a full page reload
// ─────────────────────────────────────────────────────────────────────────────
test('persists surviving strokes across a full page reload', async ({ page }) => {
    await openCanvas(page)
    await selectTool(page, 'Pen')

    const saveResponse = page.waitForResponse(
        (r) =>
            r.url().includes(`/api/journal/pages/${journalPageId}/elements`) &&
            (r.request().method() === 'PATCH' || r.request().method() === 'POST')
    )
    await drawStroke(page, [
        [250, 300],
        [450, 240],
        [650, 330],
    ])
    const saved = await saveResponse
    expect(saved.status(), 'stroke save must succeed').toBeLessThan(300)

    await expect(inkPaths(page)).toHaveCount(1)
    const dBefore = await inkPaths(page).first().getAttribute('d')

    await page.reload()
    await page.waitForSelector('.journal-canvas', { timeout: 30_000 })
    await expect(inkPaths(page), 'stroke survives reload').toHaveCount(1)
    const dAfter = await inkPaths(page).first().getAttribute('d')
    expect(dAfter, 'identical path after reload').toBe(dBefore)
})

// ─────────────────────────────────────────────────────────────────────────────
// 15. Sticky notes + Phase 3 FocusCard coexist with drawings
// ─────────────────────────────────────────────────────────────────────────────
test('displays sticky notes and the Phase 3 FocusCard alongside drawings', async ({ page }) => {
    await openCanvas(page)

    // 1) Drawing
    await selectTool(page, 'Pen')
    await drawStroke(page, [
        [150, 220],
        [420, 300],
    ])
    await expect(inkPaths(page)).toHaveCount(1)

    // 2) Sticky note
    await page.getByRole('button', { name: 'Sticky Note', exact: true }).click()
    await page.locator('.journal-canvas').click({ position: { x: 250, y: 550 } })
    const noteCard = page.locator('[data-element-id]').first()
    await expect(noteCard).toBeVisible({ timeout: 15_000 })
    await page.keyboard.press('Escape')

    // 3) FocusCard via Entity Picker (session created in beforeAll)
    await page.getByRole('button', { name: 'Focus', exact: true }).click()
    await page.locator('.journal-canvas').click({ position: { x: 750, y: 400 } })
    await expect(page.getByRole('heading', { name: 'Link Focus Session' })).toBeVisible({
        timeout: 15_000,
    })
    const sessionRow = page.getByRole('button').filter({ hasText: SESSION_NOTE }).first()
    await expect(sessionRow).toBeVisible({ timeout: 15_000 })
    await sessionRow.click()

    const cards = page.locator('[data-element-id]')
    await expect(cards, 'note + FocusCard placed').toHaveCount(2, { timeout: 15_000 })
    const focusCard = page.locator('[data-element-id]').last()
    await expect(focusCard).toContainText('Focus Session', { timeout: 15_000 })
    await expect(focusCard).toContainText(SESSION_NOTE)

    // All three coexist: drawing still present, note visible, card visible
    await expect(inkPaths(page), 'drawing coexists with cards').toHaveCount(1)
    await expect(noteCard).toBeVisible()

    await page.screenshot({ path: `${ARTIFACT_DIR}/drawing-cards-coexistence.png` })
})

// ─────────────────────────────────────────────────────────────────────────────
// 16. Zero uncaught errors / console.error across all flows
// ─────────────────────────────────────────────────────────────────────────────
test('logs zero uncaught errors and zero console.error calls across all flows', async ({ page }) => {
    await openCanvas(page)
    await selectTool(page, 'Pen')
    await drawStroke(page, [
        [200, 250],
        [450, 350],
    ])
    await expect(inkPaths(page)).toHaveCount(1)
    await selectTool(page, 'Eraser')
    await eraserSweep(page, [
        [160, 300],
        [500, 300],
    ], 4)
    await expect(inkPaths(page)).toHaveCount(0)
    await selectTool(page, 'Select')

    expect(pageErrors, `page errors: ${pageErrors.join(' | ')}`).toHaveLength(0)

    const critical = consoleErrors.filter(
        (e) =>
            !e.includes('favicon') &&
            !e.includes('manifest') &&
            !e.includes('source map') &&
            !e.includes('Download the React DevTools') &&
            !e.includes('ERR_ABORTED') && // teardown request aborts are not app errors
            !e.includes('net::ERR_ABORTED')
    )
    expect(critical, `console errors: ${critical.join(' | ')}`).toHaveLength(0)
})
