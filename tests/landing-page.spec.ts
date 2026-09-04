import { test, expect } from '@playwright/test'

test.describe('Landing Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' })
    // Wait for client-side hydration — the page is a client component
    // that shows a skeleton until mounted=true in useEffect
    await page.waitForSelector('h1', { timeout: 15000 })
  })

  test('Desktop 1280x720: landing page loads without auth', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    
    // Check for main landing page elements
    await expect(page.locator('.type-overline:has-text("THE LIVING JOURNAL")').first()).toBeVisible()
    await expect(page.locator('h1:has-text("Your life, organized")')).toBeVisible()
    await expect(page.locator('h1:has-text("like a journal")')).toBeVisible()
    
    // Check CTAs — use .first() since "Try Kadence" appears in hero + demo section + footer
    await expect(page.locator('text=Try Kadence').first()).toBeVisible()
    await expect(page.locator('a[href*="github.com"] span:has-text("View on GitHub")').first()).toBeVisible()
    
    // Check demo notice (relocated below hero as one-line banner)
    await expect(page.locator('text=public demo').first()).toBeVisible()
  })

  test('Desktop 1440x900: landing page layout', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    
    // Hero section
    await expect(page.locator('.type-overline:has-text("THE LIVING JOURNAL")').first()).toBeVisible()
    await expect(page.locator('h1')).toContainText('Your life, organized')
    
    // Check section headlines exist (distilled from 10 → 5 sections)
    await expect(page.locator('h2:has-text("Your workspace")').first()).toBeVisible()
    await expect(page.locator('h2:has-text("Goals, habits")').first()).toBeVisible()
    await expect(page.locator('h2:has-text("Productivity doesn")').first()).toBeVisible()
    await expect(page.locator('h2:has-text("Built in the open")').first()).toBeVisible()
    await expect(page.locator('h2:has-text("Ready to start")').first()).toBeVisible()
  })

  test('Mobile 375x812: responsive layout', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    
    // Check hero fits
    await expect(page.locator('.type-overline:has-text("THE LIVING JOURNAL")').first()).toBeVisible()
    
    // Check no horizontal overflow
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    expect(bodyWidth).toBeLessThanOrEqual(375)
    
    // Check CTAs are accessible — use .first() since "Try Kadence" appears multiple times
    await expect(page.locator('text=Try Kadence').first()).toBeVisible()
  })

  test('Mobile 390x844: responsive layout', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    
    // Check no horizontal overflow
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    expect(bodyWidth).toBeLessThanOrEqual(390)
  })

  test('Dark theme: visual consistency', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    
    // Toggle dark mode
    const themeToggle = page.locator('button[aria-label*="dark"], button[aria-label*="light"]').first()
    if (await themeToggle.isVisible()) {
      await themeToggle.click()
      await page.waitForTimeout(300)
      
      // Check dark mode applied
      const htmlClass = await page.evaluate(() => document.documentElement.className)
      expect(htmlClass).toContain('dark')
    }
  })

  test('Light theme: visual consistency', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    
    // Ensure light mode
    const themeToggle = page.locator('button[aria-label*="dark"], button[aria-label*="light"]').first()
    if (await themeToggle.isVisible()) {
      const htmlClass = await page.evaluate(() => document.documentElement.className)
      if (htmlClass.includes('dark')) {
        await themeToggle.click()
        await page.waitForTimeout(300)
      }
    }
    
    // Check light mode
    const htmlClass = await page.evaluate(() => document.documentElement.className)
    expect(htmlClass).not.toContain('dark')
  })

  test('Navigation: CTA links work', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    
    // Click "Try Kadence" - should go to login
    await page.click('text=Try Kadence')
    await page.waitForURL('**/login')
    await expect(page.locator('text=Kadence')).toBeVisible()
    
    // Go back and check GitHub link
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' })
    await page.waitForSelector('h1', { timeout: 15000 })
    
    // GitHub link in Open Source section
    const githubLink = page.locator('a[href*="github.com"]').first()
    await expect(githubLink).toBeVisible()
    const href = await githubLink.getAttribute('href')
    expect(href).toContain('github.com')
  })

  test('Favicon loads', async ({ page }) => {
    const favicon = page.locator('link[rel="icon"], link[rel="shortcut icon"]').first()
    const href = await favicon.getAttribute('href')
    expect(href).toBeTruthy()
  })

  test('No console errors', async ({ page }) => {
    const errors: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'error' && !msg.text().includes('favicon') && !msg.text().includes('manifest')) {
        errors.push(msg.text())
      }
    })
    
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' })
    await page.waitForSelector('h1', { timeout: 15000 })
    await page.waitForTimeout(1000)
    
    // Filter out known non-critical errors (like 500 for external resources)
    const criticalErrors = errors.filter(e => 
      !e.includes('favicon') && 
      !e.includes('manifest') &&
      !e.includes('500 (Internal Server Error)')
    )
    expect(criticalErrors).toHaveLength(0)
  })

  test('Reduced motion: no layout break', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    
    // Enable reduced motion
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForSelector('h1', { timeout: 15000 })
    
    // Page should still render - use specific selector
    await expect(page.locator('.type-overline:has-text("THE LIVING JOURNAL")').first()).toBeVisible()
    
    // Check no horizontal overflow
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    expect(bodyWidth).toBeLessThanOrEqual(1280)
  })
})
