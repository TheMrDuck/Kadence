const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000';
const TEST_EMAIL = `qa_user_${Date.now()}@example.com`;
const TEST_PASSWORD = 'Password123!';
const TEST_NAME = 'QA Journal User';

const results = {
  passed: [],
  failed: [],
  warnings: [],
  details: {}
};

function record(category, testName, status, details = '') {
  const item = { category, testName, status, details };
  if (status === 'PASS') {
    results.passed.push(item);
    console.log(`\x1b[32m[PASS]\x1b[0m [${category}] ${testName}`);
  } else if (status === 'FAIL') {
    results.failed.push(item);
    console.log(`\x1b[31m[FAIL]\x1b[0m [${category}] ${testName}: ${details}`);
  } else {
    results.warnings.push(item);
    console.log(`\x1b[33m[WARN]\x1b[0m [${category}] ${testName}: ${details}`);
  }
}

async function runQA() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', err => {
    consoleErrors.push(err.message);
  });

  try {
    console.log('--- 1. Authentication Setup ---');
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    // Sign up new QA user
    await page.click('button:has-text("New User")');
    await page.fill('input[placeholder="John Doe"]', TEST_NAME);
    await page.fill('input[type="email"]', TEST_EMAIL);
    await page.locator('input[placeholder="••••••••"]').first().fill(TEST_PASSWORD);
    await page.locator('input[placeholder="••••••••"]').nth(1).fill(TEST_PASSWORD);
    await page.click('button[type="submit"]:has-text("Create Account")');
    await page.waitForURL(`${BASE_URL}/`, { timeout: 10000 }).catch(() => {});

    console.log('--- 2. Journal Landing Page (/journal) ---');
    await page.goto(`${BASE_URL}/journal`);
    await page.waitForLoadState('networkidle');

    // Check title / header
    const hasHeader = await page.locator('h1:has-text("Journal")').isVisible();
    record('Landing Page', 'Journal header exists', hasHeader ? 'PASS' : 'FAIL', hasHeader ? '' : 'Header missing');

    // Check New Page button
    const hasNewPageBtn = await page.locator('a[href="/journal/new"]:has-text("New Page"), a:has-text("Create your first page")').first().isVisible();
    record('Landing Page', 'New Page link visible', hasNewPageBtn ? 'PASS' : 'FAIL');

    // Create a new journal page
    await page.goto(`${BASE_URL}/journal/new`);
    await page.waitForLoadState('networkidle');
    await page.fill('input[placeholder="My thoughts..."]', 'QA Test Creative Journal');
    await page.click('button:has-text("Create Page")');
    await page.waitForURL(/\/journal\/[a-zA-Z0-9_-]+/, { timeout: 10000 });
    const journalUrl = page.url();
    const pageId = journalUrl.split('/journal/')[1];
    record('Page Creation', 'Create new page and redirect', pageId ? 'PASS' : 'FAIL', `pageId: ${pageId}`);

    console.log('--- 3. Canvas & Toolbar Initial State ---');
    const canvasExists = await page.locator('.journal-canvas').isVisible();
    record('Canvas', 'Journal canvas mounted', canvasExists ? 'PASS' : 'FAIL');

    const toolbarExists = await page.locator('button[title*="Pen"], button[aria-label="Pen"]').isVisible();
    record('Toolbar', 'Toolbar with Pen tool mounted', toolbarExists ? 'PASS' : 'FAIL');

    // Test Drawing on Canvas
    console.log('--- 4. Drawing / Pen Tool Test ---');
    await page.click('button[title*="Pen"], button[aria-label="Pen"]');
    
    // Attempt drawing stroke
    const canvasBox = await page.locator('.journal-canvas').boundingBox();
    if (canvasBox) {
      await page.mouse.move(canvasBox.x + 300, canvasBox.y + 300);
      await page.mouse.down();
      await page.mouse.move(canvasBox.x + 400, canvasBox.y + 350, { steps: 10 });
      await page.mouse.move(canvasBox.x + 450, canvasBox.y + 300, { steps: 10 });
      await page.mouse.up();
    }
    await page.waitForTimeout(500);

    // Check if drawing stroke or drawing element exists
    const drawingElements = await page.locator('svg path, .journal-canvas svg').count();
    record('Drawing', 'Stroke created on canvas', drawingElements > 0 ? 'PASS' : 'FAIL', `SVG paths found: ${drawingElements}`);

    // Test Undo / Redo
    const undoDisabled = await page.locator('button[aria-label="Undo"]').getAttribute('disabled');
    record('Drawing', 'Undo button enabled after stroke', undoDisabled === null ? 'PASS' : 'FAIL', `Undo disabled attribute: ${undoDisabled}`);

    console.log('--- 5. Text Element Creation & Editing ---');
    await page.click('button[title*="Text"], button[aria-label="Text"]');
    if (canvasBox) {
      await page.mouse.click(canvasBox.x + 200, canvasBox.y + 200);
    }
    await page.waitForTimeout(1000);

    let textElementsCount = await page.locator('[data-element-id], .journal-canvas textarea, .journal-canvas .whitespace-pre-wrap').count();
    record('Text Element', 'Text element appears immediately on canvas without refresh', textElementsCount > 0 ? 'PASS' : 'FAIL', `Text elements count: ${textElementsCount}`);

    // Refresh to check if element was saved
    await page.reload();
    await page.waitForLoadState('networkidle');
    textElementsCount = await page.locator('.journal-canvas textarea, .journal-canvas .whitespace-pre-wrap, div:has-text("")').count();
    console.log(`Text elements after reload: ${textElementsCount}`);

    console.log('--- 6. Sticky Note Creation & Editing ---');
    await page.click('button[title*="Note"], button[aria-label="Note"]');
    if (canvasBox) {
      await page.mouse.click(canvasBox.x + 500, canvasBox.y + 200);
    }
    await page.waitForTimeout(1000);

    let noteCount = await page.locator('.journal-canvas [class*="bg-[hsl"], .journal-canvas [class*="note"]').count();
    record('Sticky Note', 'Sticky note appears immediately on canvas without refresh', noteCount > 0 ? 'PASS' : 'FAIL', `Notes count: ${noteCount}`);

    console.log('--- 7. Dragging & Resizing Support ---');
    // Check if resize handles exist
    const resizeHandles = await page.locator('.resize-handle, [data-resize-handle], [class*="resize"]').count();
    record('Canvas Interaction', 'Resize handles exist for elements', resizeHandles > 0 ? 'PASS' : 'FAIL', `Resize handles count: ${resizeHandles}`);

    // Check if rotation handle exists
    const rotationHandles = await page.locator('.rotate-handle, [data-rotate-handle], [class*="rotate"]').count();
    record('Canvas Interaction', 'Rotation handle exists for elements', rotationHandles > 0 ? 'PASS' : 'FAIL', `Rotation handles count: ${rotationHandles}`);

    console.log('--- 8. Linked Kadence Content (Entity Picker) ---');
    await page.click('button[title*="Goal"], button[aria-label="Goal"]');
    if (canvasBox) {
      await page.mouse.click(canvasBox.x + 350, canvasBox.y + 200);
    }
    await page.waitForTimeout(500);
    const pickerVisible = await page.locator('h3:has-text("Select goal")').isVisible();
    record('Linked Content', 'Entity Picker opens for Goals', pickerVisible ? 'PASS' : 'FAIL');

    console.log('--- 9. Theme Verification ---');
    const canvasBg = await page.locator('.journal-canvas').evaluate(el => window.getComputedStyle(el).backgroundImage || window.getComputedStyle(el).backgroundColor);
    record('Theme', 'Canvas background style', 'INFO', `Background: ${canvasBg}`);

    // Toggle dark mode
    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
    });
    await page.waitForTimeout(300);
    const darkCanvasBg = await page.locator('.journal-canvas').evaluate(el => window.getComputedStyle(el).backgroundImage || window.getComputedStyle(el).backgroundColor);
    record('Theme', 'Dark canvas background adaptation', darkCanvasBg !== canvasBg ? 'PASS' : 'WARN', `Dark Background: ${darkCanvasBg}`);

    console.log('--- 10. Mobile Responsiveness (375x812) ---');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(500);

    const sidebarVisibleOnMobile = await page.locator('aside').isVisible();
    const sidebarWidth = await page.locator('aside').evaluate(el => el.getBoundingClientRect().width).catch(() => 0);
    record('Mobile', 'Sidebar behavior on mobile', sidebarWidth > 200 ? 'WARN' : 'PASS', `Sidebar width on 375px: ${sidebarWidth}px`);

    const toolbarOverflow = await page.locator('div.fixed.top-4').evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.width > window.innerWidth || rect.left < 0 || rect.right > window.innerWidth;
    }).catch(() => false);
    record('Mobile', 'Toolbar fits on 375px viewport', !toolbarOverflow ? 'PASS' : 'FAIL', `Toolbar overflowed 375px viewport: ${toolbarOverflow}`);

    console.log('--- 11. Console Error Audit ---');
    record('Console', 'No unexpected console errors', consoleErrors.length === 0 ? 'PASS' : 'FAIL', consoleErrors.join('; '));

  } catch (err) {
    console.error('Audit script error:', err);
    record('Audit', 'Script execution', 'FAIL', err.message);
  } finally {
    await browser.close();
    console.log('\n================ QA AUDIT SUMMARY ================');
    console.log(`Passed: ${results.passed.length}`);
    console.log(`Failed: ${results.failed.length}`);
    console.log(`Warnings: ${results.warnings.length}`);
    fs.writeFileSync('qa-audit-results.json', JSON.stringify(results, null, 2));
  }
}

runQA();
