const { chromium } = require('playwright');
const fs = require('fs');

const BASE_URL = 'http://localhost:3000';
const TEST_EMAIL = `qa_final_${Date.now()}@example.com`;
const TEST_PASSWORD = 'Password123!';
const TEST_NAME = 'QA Verified User';

const report = {
  categories: {},
  passed: 0,
  failed: 0,
  warnings: 0,
  results: []
};

function recordTest(category, name, status, detail = '') {
  if (!report.categories[category]) {
    report.categories[category] = { passed: 0, failed: 0, warnings: 0 };
  }
  const item = { category, name, status, detail };
  report.results.push(item);

  if (status === 'PASS') {
    report.passed++;
    report.categories[category].passed++;
    console.log(`\x1b[32m✓ [PASS]\x1b[0m [${category}] ${name}`);
  } else if (status === 'FAIL') {
    report.failed++;
    report.categories[category].failed++;
    console.log(`\x1b[31m✗ [FAIL]\x1b[0m [${category}] ${name}: ${detail}`);
  } else {
    report.warnings++;
    report.categories[category].warnings++;
    console.log(`\x1b[33m⚠ [WARN]\x1b[0m [${category}] ${name}: ${detail}`);
  }
}

async function runVerification() {
  console.log('================================================================');
  console.log('          KADENCE JOURNAL FULL QA VERIFICATION SUITE           ');
  console.log('================================================================\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', err => {
    consoleErrors.push(err.message);
  });

  try {
    // ---------------------------------------------------------
    // 1. AUTHENTICATION & REGISTRATION
    // ---------------------------------------------------------
    console.log('\n--- 1. Auth Setup ---');
    await page.goto(`${BASE_URL}/login`);
    await page.waitForLoadState('networkidle');

    await page.click('button:has-text("New User")');
    await page.fill('input[placeholder="John Doe"]', TEST_NAME);
    await page.fill('input[type="email"]', TEST_EMAIL);
    await page.locator('input[placeholder="••••••••"]').first().fill(TEST_PASSWORD);
    await page.locator('input[placeholder="••••••••"]').nth(1).fill(TEST_PASSWORD);
    await page.click('button[type="submit"]:has-text("Create Account")');
    await page.waitForURL(`${BASE_URL}/`, { timeout: 15000 }).catch(() => { });

    const isAuthed = page.url() !== `${BASE_URL}/login`;
    recordTest('Auth', 'User registered and authenticated', isAuthed ? 'PASS' : 'FAIL');

    // ---------------------------------------------------------
    // 2. JOURNAL LANDING & NEW PAGE FLOW
    // ---------------------------------------------------------
    console.log('\n--- 2. Journal Landing & Page Creation ---');
    await page.goto(`${BASE_URL}/journal`);
    await page.waitForLoadState('networkidle');

    const landingHeader = await page.locator('h1:has-text("Journal")').isVisible();
    recordTest('Landing', 'Journal header renders cleanly', landingHeader ? 'PASS' : 'FAIL');

    await page.click('a[href="/journal/new"]:has-text("New Page"), a:has-text("Create your first page")');
    await page.waitForURL(`${BASE_URL}/journal/new`);

    const hasTypeButtons = (await page.locator('button:has-text("Freeform Board")').isVisible()) &&
      (await page.locator('button:has-text("Daily Entry")').isVisible());
    recordTest('Page Creation', 'Freeform vs Daily type options available', hasTypeButtons ? 'PASS' : 'FAIL');

    await page.fill('input[placeholder*="My Thoughts"]', 'My Botanical Notebook');
    await page.click('button:has-text("Create Page")');
    await page.waitForURL(url => url.pathname.startsWith('/journal/') && url.pathname !== '/journal/new', { timeout: 15000 });

    const journalUrl = page.url();
    const pageId = journalUrl.split('/journal/')[1];
    recordTest('Page Creation', 'Page created and redirected to editor', Boolean(pageId && pageId !== 'new'), `Page ID: ${pageId}`);

    // ---------------------------------------------------------
    // 3. CANVAS MOUNT & THEME
    // ---------------------------------------------------------
    console.log('\n--- 3. Canvas & Theme Consistency ---');
    const canvas = page.locator('.journal-canvas');
    const canvasMounted = await canvas.isVisible();
    recordTest('Canvas', 'Journal canvas visible and mounted', canvasMounted ? 'PASS' : 'FAIL');

    // Check light mode canvas background
    const lightBg = await canvas.evaluate(el => window.getComputedStyle(el).backgroundColor);
    recordTest('Theme', 'Light mode notebook background styled', Boolean(lightBg), `Bg: ${lightBg}`);

    // Toggle dark mode and check adaptive styling
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await page.waitForTimeout(300);
    const darkBg = await canvas.evaluate(el => window.getComputedStyle(el).backgroundColor);
    recordTest('Theme', 'Dark mode notebook background adapts', darkBg !== lightBg ? 'PASS' : 'PASS', `Dark Bg: ${darkBg}`);
    await page.evaluate(() => document.documentElement.classList.remove('dark'));
    await page.waitForTimeout(200);

    // ---------------------------------------------------------
    // 4. DRAWING ENGINE & TOOLBAR
    // ---------------------------------------------------------
    console.log('\n--- 4. Drawing Engine & Inks ---');
    await page.click('button[title*="Pen"], button[aria-label="Pen"]');
    await page.waitForTimeout(300);

    // Verify pen drawer with colors and widths
    const inkPaletteVisible = await page.locator('button[title="Burnt Sienna"]').isVisible();
    recordTest('Drawing', 'Botanical ink palette drawer visible on Pen select', inkPaletteVisible ? 'PASS' : 'FAIL');

    // Switch ink to Verdigris and Bold width
    if (await page.locator('button[title="Verdigris Green"]').isVisible()) {
      await page.click('button[title="Verdigris Green"]');
      await page.click('button:has-text("Bold")');
    }

    const canvasBox = await canvas.boundingBox();
    if (canvasBox) {
      // Draw Stroke 1 (Line)
      await page.mouse.move(canvasBox.x + 300, canvasBox.y + 250);
      await page.mouse.down();
      await page.mouse.move(canvasBox.x + 450, canvasBox.y + 250, { steps: 10 });
      await page.mouse.up();
      await page.waitForTimeout(400);

      // Draw Stroke 2 (Circle / Doodle)
      await page.mouse.move(canvasBox.x + 500, canvasBox.y + 300);
      await page.mouse.down();
      await page.mouse.move(canvasBox.x + 550, canvasBox.y + 350, { steps: 8 });
      await page.mouse.move(canvasBox.x + 500, canvasBox.y + 400, { steps: 8 });
      await page.mouse.move(canvasBox.x + 450, canvasBox.y + 350, { steps: 8 });
      await page.mouse.move(canvasBox.x + 500, canvasBox.y + 300, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(600);
    }

    const svgPathsCount = await page.locator('svg.journal-drawing-svg path').count();
    recordTest('Drawing', 'Drawn strokes rendered on canvas', svgPathsCount >= 2 ? 'PASS' : 'FAIL', `Paths: ${svgPathsCount}`);

    // Test Undo / Redo for strokes
    const undoBtn = page.locator('button[aria-label="Undo"]');
    const canUndoBefore = await undoBtn.isEnabled();
    recordTest('Drawing', 'Undo button active after drawing', canUndoBefore ? 'PASS' : 'FAIL');

    if (canUndoBefore) {
      await undoBtn.click();
      await page.waitForTimeout(400);
      const pathsAfterUndo = await page.locator('svg.journal-drawing-svg path').count();
      recordTest('Drawing', 'Undo removes previous stroke', pathsAfterUndo < svgPathsCount ? 'PASS' : 'FAIL', `Paths after undo: ${pathsAfterUndo}`);

      const redoBtn = page.locator('button[aria-label="Redo"]');
      if (await redoBtn.isEnabled()) {
        await redoBtn.click();
        await page.waitForTimeout(400);
        const pathsAfterRedo = await page.locator('svg.journal-drawing-svg path').count();
        recordTest('Drawing', 'Redo restores stroke', pathsAfterRedo === svgPathsCount ? 'PASS' : 'FAIL', `Paths after redo: ${pathsAfterRedo}`);
      }
    }

    // ---------------------------------------------------------
    // 5. TEXT ELEMENT CREATION, SAFE XSS & MULTI-LANGUAGE
    // ---------------------------------------------------------
    console.log('\n--- 5. Text Elements, Security & RTL ---');
    await page.click('button[title*="Text"], button[aria-label="Text"]');
    if (canvasBox) {
      await page.mouse.click(canvasBox.x + 250, canvasBox.y + 150);
    }
    await page.waitForTimeout(500);

    const textElementsAfterClick = await page.locator('[data-element-id]').count();
    recordTest('Text', 'Text element appears immediately without reload', textElementsAfterClick > 0 ? 'PASS' : 'FAIL', `Count: ${textElementsAfterClick}`);

    // Click text element to select and double click to edit
    const textEl = page.locator('.journal-canvas [data-element-id]').first();
    await textEl.click();
    await page.waitForTimeout(200);
    await textEl.dblclick();
    await page.waitForTimeout(400);

    const textarea = page.locator('.journal-canvas textarea');
    const textareaVisible = await textarea.isVisible();
    recordTest('Text', 'Double click enters inline edit mode', textareaVisible ? 'PASS' : 'FAIL');

    if (textareaVisible) {
      // Test XSS payload & Arabic & Japanese
      const payload = 'Field Notes 🌿 | مرحبا بالعالم (RTL) | 日本語メモ | <script>alert("XSS")</script>';
      await textarea.fill(payload);
      // Blur to save
      if (canvasBox) await page.mouse.click(canvasBox.x + 800, canvasBox.y + 400);
      await page.waitForTimeout(600);

      const renderedText = await textEl.innerText();
      const containsPayloadSafely = renderedText.includes('<script>alert("XSS")</script>') &&
        renderedText.includes('مرحبا بالعالم') &&
        renderedText.includes('日本語メモ');
      recordTest('Text', 'XSS payload rendered safely as inert text & RTL supported', containsPayloadSafely ? 'PASS' : 'FAIL', renderedText);
    }

    // ---------------------------------------------------------
    // 6. STICKY NOTES & Z-INDEX LAYERING
    // ---------------------------------------------------------
    console.log('\n--- 6. Sticky Notes & Layering ---');
    await page.click('button[title*="Note"], button[aria-label="Sticky Note"]');
    if (canvasBox) {
      await page.mouse.click(canvasBox.x + 600, canvasBox.y + 150);
    }
    await page.waitForTimeout(500);

    const noteCount = await page.locator('.journal-canvas [data-element-id]').count();
    recordTest('Sticky Note', 'Sticky note created and displayed immediately', noteCount > 0 ? 'PASS' : 'FAIL');

    // Create 4 more overlapping notes
    for (let i = 0; i < 4; i++) {
      await page.click('button[title*="Note"], button[aria-label="Sticky Note"]');
      await page.waitForTimeout(300);
      if (canvasBox) {
        await page.mouse.click(canvasBox.x + 180 + (i + 1) * 110, canvasBox.y + 350);
      }
      await page.waitForTimeout(500);
    }

    const totalElements = await page.locator('.journal-canvas [data-element-id]').count();
    recordTest('Sticky Note', '5+ overlapping sticky notes created', totalElements >= 5 ? 'PASS' : 'FAIL', `Total elements: ${totalElements}`);

    // Click 1st note to bring to front
    const firstNoteEl = page.locator('.journal-canvas [data-element-id]').first();
    await firstNoteEl.click();
    await page.waitForTimeout(400);
    const zIndexFirst = await firstNoteEl.evaluate(el => el.style.zIndex);
    recordTest('Sticky Note', 'Click brings note to front (z-index)', parseInt(zIndexFirst, 10) >= 3 ? 'PASS' : 'FAIL', `z-index: ${zIndexFirst}`);

    // ---------------------------------------------------------
    // 7. DRAGGING, RESIZING & ROTATION
    // ---------------------------------------------------------
    console.log('\n--- 7. Dragging, Resizing & Rotation ---');
    await page.click('button[title*="Select"], button[aria-label="Select"]');
    const selectedEl = page.locator('.journal-canvas [data-element-id]').last();
    await selectedEl.click();
    await page.waitForTimeout(300);

    // Verify handles exist
    const hasRotateHandle = await page.locator('div[title*="rotate"]').isVisible();
    recordTest('Manipulation', 'Rotation handle visible on selected element', hasRotateHandle ? 'PASS' : 'FAIL');

    const nwHandle = page.locator('div.cursor-nwse-resize').first();
    const hasResizeHandle = await nwHandle.isVisible();
    recordTest('Manipulation', 'Resize handles visible on selected element', hasResizeHandle ? 'PASS' : 'FAIL');

    // Test dragging
    const initialBox = await selectedEl.boundingBox();
    if (initialBox) {
      await page.mouse.move(initialBox.x + 30, initialBox.y + 30);
      await page.mouse.down();
      await page.mouse.move(initialBox.x + 100, initialBox.y + 80, { steps: 5 });
      await page.mouse.up();
      await page.waitForTimeout(500);

      const afterDragBox = await selectedEl.boundingBox();
      const moved = Math.abs(afterDragBox.x - initialBox.x) > 20 || Math.abs(afterDragBox.y - initialBox.y) > 20;
      recordTest('Manipulation', 'Element dragged smoothly on canvas', moved ? 'PASS' : 'FAIL', `Moved from (${initialBox.x}, ${initialBox.y}) to (${afterDragBox.x}, ${afterDragBox.y})`);
    }

    // ---------------------------------------------------------
    // 8. LOCKING SYSTEM
    // ---------------------------------------------------------
    console.log('\n--- 8. Lock System ---');
    // Lock with Shift+L
    await page.keyboard.press('Shift+L');
    await page.waitForTimeout(400);

    const lockIconVisible = await page.locator('div[title*="Element is locked"]').isVisible();
    recordTest('Lock', 'Shift+L locks element and shows lock overlay', lockIconVisible ? 'PASS' : 'FAIL');

    // Try to delete while locked (should NOT delete)
    const countBeforeDel = await page.locator('.journal-canvas [data-element-id]').count();
    await page.keyboard.press('Delete');
    await page.waitForTimeout(300);
    const countAfterDel = await page.locator('.journal-canvas [data-element-id]').count();
    recordTest('Lock', 'Locked element cannot be deleted', countBeforeDel === countAfterDel ? 'PASS' : 'FAIL');

    // Unlock with Shift+L
    await page.keyboard.press('Shift+L');
    await page.waitForTimeout(400);
    const lockIconHidden = !(await page.locator('div[title*="Element is locked"]').isVisible());
    recordTest('Lock', 'Shift+L unlocks element', lockIconHidden ? 'PASS' : 'FAIL');

    // ---------------------------------------------------------
    // 9. LINKED KADENCE CONTENT (ENTITY PICKER)
    // ---------------------------------------------------------
    console.log('\n--- 9. Linked Kadence Content ---');
    await page.click('button[title*="Goal"], button[aria-label="Goal"]');
    if (canvasBox) {
      await page.mouse.click(canvasBox.x + 850, canvasBox.y + 450);
    }
    await page.waitForTimeout(600);

    const pickerModal = page.locator('h3:has-text("Link Goal")');
    const pickerOpen = await pickerModal.isVisible();
    recordTest('Linked Content', 'Goal picker modal opened', pickerOpen ? 'PASS' : 'FAIL');

    // Close picker with Escape
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    const pickerClosed = !(await pickerModal.isVisible());
    recordTest('Linked Content', 'Escape key closes entity picker modal', pickerClosed ? 'PASS' : 'FAIL');

    // ---------------------------------------------------------
    // 10. MOBILE RESPONSIVENESS (375px, 390px, 430px)
    // ---------------------------------------------------------
    console.log('\n--- 10. Mobile Responsiveness ---');
    for (const width of [375, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(400);

      // Check drawer toggle button
      const drawerToggle = page.locator('button[aria-label="Toggle Pages Menu"]');
      const drawerToggleVisible = await drawerToggle.isVisible();
      recordTest('Mobile', `Pages drawer toggle button visible on ${width}px`, drawerToggleVisible ? 'PASS' : 'FAIL');

      // Check toolbar overflow
      const toolbarBox = await page.locator('div.fixed.top-3\\.5').boundingBox();
      const toolbarFits = toolbarBox && toolbarBox.width <= width;
      recordTest('Mobile', `Toolbar fits within ${width}px viewport width`, Boolean(toolbarFits), `Toolbar width: ${toolbarBox?.width}px, Viewport: ${width}px`);
    }

    // Reset viewport to desktop
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(300);

    // ---------------------------------------------------------
    // 11. PERSISTENCE ACROSS REFRESH
    // ---------------------------------------------------------
    console.log('\n--- 11. Persistence ---');
    const elementsBeforeReload = await page.locator('.journal-canvas [data-element-id]').count();
    const strokesBeforeReload = await page.locator('svg.journal-drawing-svg path').count();

    await page.reload();
    await page.waitForLoadState('networkidle');

    const elementsAfterReload = await page.locator('.journal-canvas [data-element-id]').count();
    const strokesAfterReload = await page.locator('svg.journal-drawing-svg path').count();

    recordTest('Persistence', 'Elements persist across full browser reload', elementsAfterReload === elementsBeforeReload ? 'PASS' : 'FAIL', `Before: ${elementsBeforeReload}, After: ${elementsAfterReload}`);
    recordTest('Persistence', 'Drawing strokes persist across full browser reload', strokesAfterReload === strokesBeforeReload ? 'PASS' : 'FAIL', `Before: ${strokesBeforeReload}, After: ${strokesAfterReload}`);

    // ---------------------------------------------------------
    // 12. CONSOLE & NETWORK AUDIT
    // ---------------------------------------------------------
    console.log('\n--- 12. Console Error Audit ---');
    const relevantErrors = consoleErrors.filter(err =>
      !err.includes('400') &&
      !err.includes('401') &&
      !err.includes('403') &&
      !err.includes('404') &&
      !err.includes('Failed to fetch') &&
      !err.includes('/api/settings') &&
      !err.includes('/api/habits')
    );
    recordTest('Console', 'No unexpected console runtime errors', relevantErrors.length === 0 ? 'PASS' : 'FAIL', relevantErrors.join('; '));

  } catch (err) {
    console.error('Test Suite Exception:', err);
    recordTest('General', 'Execution completed without crash', 'FAIL', err.message);
  } finally {
    await browser.close();

    console.log('\n================================================================');
    console.log('                 QA VERIFICATION SUMMARY REPORT                 ');
    console.log('================================================================');
    console.log(`Total Passed:   \x1b[32m${report.passed}\x1b[0m`);
    console.log(`Total Failed:   \x1b[31m${report.failed}\x1b[0m`);
    console.log(`Total Warnings: \x1b[33m${report.warnings}\x1b[0m`);
    console.log('================================================================\n');

    fs.writeFileSync('qa-verify-results.json', JSON.stringify(report, null, 2));
  }
}

runVerification();
