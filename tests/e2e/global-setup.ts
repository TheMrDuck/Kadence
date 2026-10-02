import { request } from '@playwright/test'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'
import { existsSync, readFileSync } from 'fs'

const BASE_URL = 'http://localhost:3000'
const EMAIL = 'phase2-e2e@example.com'
const PASSWORD = 'Phase2E2E!123'
const STATE_PATH = 'tests/artifacts/phase-2/.auth/state.json'

/**
 * Ensures a dedicated E2E user exists with a known password, then obtains
 * authenticated browser state for every test with a SINGLE API login.
 *
 * Reuses a previously saved state while its cookie still authenticates —
 * the login rate limit is 5 / 15 min per email+IP, and a fresh login on
 * every `playwright test` invocation would exhaust it during local reruns.
 */
export default async function globalSetup() {
    const prisma = new PrismaClient()
    try {
        const hash = await bcrypt.hash(PASSWORD, 10)
        await prisma.user.upsert({
            where: { email: EMAIL },
            update: { password: hash },
            create: { email: EMAIL, name: 'Phase 2 E2E', password: hash },
        })
    } finally {
        await prisma.$disconnect()
    }

    // Reuse saved state if its cookie still passes an authenticated request
    if (existsSync(STATE_PATH)) {
        try {
            const state = JSON.parse(readFileSync(STATE_PATH, 'utf-8')) as {
                cookies?: Array<{ name: string; value: string }>
            }
            const cookieHeader = (state.cookies || [])
                .filter(c => c.name && c.value)
                .map(c => `${c.name}=${c.value}`)
                .join('; ')
            if (cookieHeader) {
                const ctx = await request.newContext({ baseURL: BASE_URL })
                try {
                    const probe = await ctx.get('/api/todos?filter=all', {
                        headers: { Cookie: cookieHeader },
                    })
                    if (probe.ok()) return
                } finally {
                    await ctx.dispose()
                }
            }
        } catch {
            // fall through to a fresh login
        }
    }

    const ctx = await request.newContext({ baseURL: BASE_URL })
    try {
        const res = await ctx.post('/api/auth/login', {
            data: { email: EMAIL, password: PASSWORD },
        })
        if (!res.ok()) {
            throw new Error(`E2E authentication failed: ${res.status()} ${await res.text()}`)
        }
        await ctx.storageState({ path: STATE_PATH })
    } finally {
        await ctx.dispose()
    }
}
