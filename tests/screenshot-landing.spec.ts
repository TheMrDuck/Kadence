import { test, expect } from '@playwright/test'

test.describe('Landing Page Visual Audit', () => {
  test('Full page screenshots at multiple viewports', async ({ page }) => {
    await page.goto('http://localhost:3000')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)

    // Desktop 1440x900
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'tests/screenshots/landing-desktop-1440.png', fullPage: true })
    
    // Desktop 1280x720
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'tests/screenshots/landing-desktop-1280.png', fullPage: true })

    // Mobile 375x812
    await page.setViewportSize({ width: 375, height: 812 })
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'tests/screenshots/landing-mobile-375.png', fullPage: true })

    // Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'tests/screenshots/landing-mobile-390.png', fullPage: true })

    // Dark mode desktop
    await page.setViewportSize({ width: 1280, height: 720 })
    const themeToggle = page.locator('button[aria-label*="dark"], button[aria-label*="light"]').first()
    if (await themeToggle.isVisible()) {
      await themeToggle.click()
      await page.waitForTimeout(500)
      await page.screenshot({ path: 'tests/screenshots/landing-dark-desktop.png', fullPage: true })
    }

    // Check for console errors
    const errors: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text())
      }
    })
    
    await page.goto('http://localhost:3000')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)
    
    console.log('Console errors:', errors)
    console.log('Error count:', errors.length)
  })
})