import { defineConfig, devices } from '@playwright/test'

/**
 * Phase 2 E2E configuration — Today page responsive grid verification.
 *
 * Scope: `tests/e2e/` only. Legacy debug specs in `tests/` root
 * (landing-page, debug-landing*, screenshot-landing) predate this config
 * and are intentionally left untouched outside the runner.
 */
export default defineConfig({
    testDir: 'tests/e2e',
    globalSetup: './tests/e2e/global-setup.ts',

    timeout: 120_000,
    expect: { timeout: 10_000 },
    fullyParallel: false,
    workers: 1,
    retries: 0,

    reporter: [
        ['list'],
        ['html', { outputFolder: 'tests/artifacts/phase-2/html-report', open: 'never' }],
    ],
    outputDir: 'tests/artifacts/phase-2/test-results',

    use: {
        baseURL: 'http://localhost:3000',
        // Authenticated state created by global-setup (one API login, zero
        // rate-limit pressure; localStorage starts clean per test context).
        storageState: 'tests/artifacts/phase-2/.auth/state.json',
        navigationTimeout: 60_000,
        actionTimeout: 20_000,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'off',
    },

    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
        },
    ],

    webServer: {
        command: 'npm run dev',
        url: 'http://localhost:3000',
        reuseExistingServer: true,
        timeout: 180_000,
    },
})
