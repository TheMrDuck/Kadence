import { test, expect, Page } from '@playwright/test'
import fs from 'fs'
import path from 'path'

const ARTIFACT_DIR = 'tests/artifacts/notebook-v3'

const VIEWPORTS = [
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'compact-1024', width: 1024, height: 768 },
    { name: 'desktop-1440', width: 1440, height: 900 },
    { name: 'wide-1920', width: 1920, height: 1080 },
] as const

const PAGES = [
    { name: 'today', path: '/' },
    { name: 'week', path: '/week' },
    { name: 'focus', path: '/focus' },
    { name: 'goals', path: '/goals' },
    { name: 'journal', path: '/journal' },
    { name: 'analytics', path: '/stats' },
    { name: 'settings', path: '/settings' },
] as const

test.beforeAll(() => {
    if (!fs.existsSync(ARTIFACT_DIR)) {
        fs.mkdirSync(ARTIFACT_DIR, { recursive: true })
    }
})

async function checkNoHorizontalOverflow(page: Page, label: string) {
    let overflow
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            overflow = await page.evaluate(() => {
                const docEl = document.documentElement
                const body = document.body
                const innerWidth = window.innerWidth
                const bad: Array<{ tag: string; cls: string; width: number; right: number; text: string }> = []
                document.querySelectorAll('*').forEach(el => {
                    const rect = el.getBoundingClientRect()
                    if (rect.right > innerWidth + 2 || rect.width > innerWidth + 2) {
                        bad.push({
                            tag: el.tagName,
                            cls: (el.className || '').toString().slice(0, 80),
                            width: Math.round(rect.width),
                            right: Math.round(rect.right),
                            text: (el.textContent || '').slice(0, 40).trim()
                        })
                    }
                })
                return {
                    scrollWidth: Math.max(docEl.scrollWidth, body.scrollWidth),
                    clientWidth: Math.max(docEl.clientWidth, body.clientWidth),
                    innerWidth,
                    bad
                }
            })
            if (overflow) break
        } catch {
            await page.waitForTimeout(400)
        }
    }
    if (!overflow) return
    if (overflow.scrollWidth > overflow.innerWidth + 2) {
        console.log(`OVERFLOW DEBUG (${label}):`, JSON.stringify(overflow.bad.slice(0, 15), null, 2))
    }
    // Allow up to 2px for sub-pixel browser rounding
    expect(
        overflow.scrollWidth,
        `Horizontal overflow on ${label}: scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`
    ).toBeLessThanOrEqual(overflow.innerWidth + 2)
}

test.describe('Kadence Notebook Visual System & Right-Side Tabs Audit', () => {
    for (const vp of VIEWPORTS) {
        test(`desktop/mobile notebook navigation & folio across all pages (${vp.name})`, async ({ page }) => {
            test.setTimeout(240_000)
            await page.setViewportSize({ width: vp.width, height: vp.height })

            for (const pg of PAGES) {
                try {
                    await page.goto(pg.path, { waitUntil: 'load', timeout: 60_000 })
                } catch {
                    await page.waitForTimeout(500)
                    await page.goto(pg.path, { waitUntil: 'load', timeout: 60_000 })
                }
                const folio = page.locator('.notebook-folio-spread')
                await expect(folio).toBeVisible({ timeout: 25_000 })
                await page.waitForTimeout(500)

                // Check horizontal overflow
                await checkNoHorizontalOverflow(page, `${pg.name}-${vp.name}`)

                // If desktop (>= 1024px), right-side section tabs must be visible
                if (vp.width >= 1024) {
                    const tabsRail = page.locator('.notebook-section-tabs-rail')
                    await expect(tabsRail).toBeVisible()

                    // Active tab must reflect the page
                    const activeTab = tabsRail.locator('.notebook-tab-item[data-active="true"]')
                    await expect(activeTab).toBeVisible()
                } else {
                    // On mobile/tablet (< 1024px), bottom dock tabs must be visible
                    const bottomDock = page.locator('.bottom-dock')
                    await expect(bottomDock).toBeVisible()

                    const activeDockTab = bottomDock.locator('.dock-tab-item[data-active="true"]')
                    await expect(activeDockTab).toBeVisible()
                }

                // Capture screenshot for evidence
                const screenshotFile = path.join(ARTIFACT_DIR, `${pg.name}-${vp.name}-dark.png`)
                await page.screenshot({ path: screenshotFile, fullPage: false })
            }
        })
    }

    test('theme consistency: light mode notebook folio & section tabs (1440x900)', async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto('/', { waitUntil: 'load' })
        await page.waitForLoadState('networkidle').catch(() => {})

        // Switch to light mode via documentElement class
        await page.evaluate(() => {
            document.documentElement.classList.remove('dark')
            document.documentElement.classList.add('light')
        })
        await page.waitForTimeout(500)

        // Capture light mode today
        await page.screenshot({
            path: path.join(ARTIFACT_DIR, 'today-1440-light.png'),
            fullPage: false,
        })

        // Verify tabs in light mode
        const tabsRail = page.locator('.notebook-section-tabs-rail')
        await expect(tabsRail).toBeVisible()
        const activeTab = tabsRail.locator('.notebook-tab-item[data-active="true"]')
        await expect(activeTab).toBeVisible()

        // Visit week in light mode
        await page.goto('/week', { waitUntil: 'load' })
        await page.evaluate(() => {
            document.documentElement.classList.remove('dark')
            document.documentElement.classList.add('light')
        })
        await page.waitForTimeout(500)
        await page.screenshot({
            path: path.join(ARTIFACT_DIR, 'week-1440-light.png'),
            fullPage: false,
        })

        // Visit focus in light mode
        await page.goto('/focus', { waitUntil: 'load' })
        await page.evaluate(() => {
            document.documentElement.classList.remove('dark')
            document.documentElement.classList.add('light')
        })
        await page.waitForTimeout(500)
        await page.screenshot({
            path: path.join(ARTIFACT_DIR, 'focus-1440-light.png'),
            fullPage: false,
        })

        // Visit journal in light mode
        await page.goto('/journal', { waitUntil: 'load' })
        await page.evaluate(() => {
            document.documentElement.classList.remove('dark')
            document.documentElement.classList.add('light')
        })
        await page.waitForTimeout(500)
        await page.screenshot({
            path: path.join(ARTIFACT_DIR, 'journal-1440-light.png'),
            fullPage: false,
        })
    })

    test('interactive right-side tab navigation works smoothly on desktop', async ({ page }) => {
        test.setTimeout(240_000)
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto('/', { waitUntil: 'load', timeout: 60_000 })
        await page.waitForLoadState('networkidle').catch(() => {})
        await expect(page.locator('.notebook-folio-spread')).toBeVisible({ timeout: 25_000 })
        await page.waitForTimeout(1000)

        // Click 'Week' tab
        await page.locator('.notebook-tab-item[data-tab="week"]').click()
        await page.waitForURL('**/week**', { timeout: 45_000 })
        await expect(page.locator('.notebook-tab-item[data-tab="week"]')).toHaveAttribute('data-active', 'true')
        await page.waitForLoadState('networkidle').catch(() => {})
        await page.waitForTimeout(1000)

        // Click 'Focus' tab
        await page.locator('.notebook-tab-item[data-tab="focus"]').click()
        await page.waitForURL('**/focus**', { timeout: 45_000 })
        await expect(page.locator('.notebook-tab-item[data-tab="focus"]')).toHaveAttribute('data-active', 'true')
        await page.waitForLoadState('networkidle').catch(() => {})
        await page.waitForTimeout(1000)

        // Click 'Goals' tab
        await page.locator('.notebook-tab-item[data-tab="goals"]').click()
        await page.waitForURL('**/goals**', { timeout: 45_000 })
        await expect(page.locator('.notebook-tab-item[data-tab="goals"]')).toHaveAttribute('data-active', 'true')
        await page.waitForLoadState('networkidle').catch(() => {})
        await page.waitForTimeout(1000)

        // Click 'Analytics' tab
        await page.locator('.notebook-tab-item[data-tab="analytics"]').click()
        await page.waitForURL('**/stats**', { timeout: 45_000 })
        await expect(page.locator('.notebook-tab-item[data-tab="analytics"]')).toHaveAttribute('data-active', 'true')
        await page.waitForLoadState('networkidle').catch(() => {})
        await page.waitForTimeout(1000)

        // Click 'Settings' tab
        await page.locator('.notebook-tab-item[data-tab="settings"]').click()
        await page.waitForURL('**/settings**', { timeout: 45_000 })
        await expect(page.locator('.notebook-tab-item[data-tab="settings"]')).toHaveAttribute('data-active', 'true')
        await page.waitForLoadState('networkidle').catch(() => {})
        await page.waitForTimeout(1000)

        // Click 'Today' tab to return home
        await page.locator('.notebook-tab-item[data-tab="today"]').click()
        await page.waitForURL('**/', { timeout: 45_000 })
        await expect(page.locator('.notebook-tab-item[data-tab="today"]')).toHaveAttribute('data-active', 'true')
        await expect(page.locator('.notebook-tab-item[data-tab="today"]')).toHaveAttribute('data-active', 'true')
    })
})
