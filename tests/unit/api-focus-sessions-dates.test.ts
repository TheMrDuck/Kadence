import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Phase 6 — Pillar 6A: GET /api/focus-sessions date-bounded query contract.
 * Covers:
 *  - from/to calendar-date validation (format, empty, impossible days, leap days)
 *  - Inclusive UTC window boundaries (start midnight, end 23:59:59.999)
 *  - Strict -1ms / +1ms boundary exclusion
 *  - Limit policy: explicit limit always respected; fully bounded window
 *    without a limit returns everything; open-ended bounds default to 20
 *  - Baseline regression: no dates → default limit 20, desc order, relations
 */

const requireAuthMock = vi.hoisted(() => vi.fn(async () => 'user-a'))
const findManyMock = vi.hoisted(() => vi.fn())

vi.mock('next/server', () => ({
    NextResponse: {
        json: (body: unknown, init: { status?: number } = {}) => ({
            status: init.status ?? 200,
            body,
        }),
    },
    NextRequest: class NextRequest {},
}))

vi.mock('@/lib/auth', () => ({ requireAuth: requireAuthMock }))

vi.mock('@/lib/rateLimit', () => ({
    checkRateLimit: vi.fn(async () => true),
    getClientIP: () => '127.0.0.1',
}))

vi.mock('@/lib/services/streaks', () => ({
    recordDailyCompletion: vi.fn(async () => undefined),
}))

vi.mock('@/lib/prisma', () => ({
    prisma: {
        focusSession: {
            findMany: findManyMock,
        },
    },
}))

import { GET } from '@/app/api/focus-sessions/route'

const BASE_URL = 'http://localhost/api/focus-sessions'

interface SessionRow {
    id: string
    userId: string
    createdAt: Date
    durationMinutes: number
    completed: boolean
    goal?: { id: string; name: string } | null
    todo?: { id: string; title: string } | null
}

const makeRequest = (query: string) =>
    ({
        url: query ? `${BASE_URL}?${query}` : BASE_URL,
        headers: new Headers(),
    }) as never

const makeSession = (id: string, iso: string, overrides: Partial<SessionRow> = {}): SessionRow => ({
    id,
    userId: 'user-a',
    createdAt: new Date(iso),
    durationMinutes: 25,
    completed: true,
    goal: { id: 'g1', name: 'Deep Work' },
    todo: { id: 't1', title: 'Write report' },
    ...overrides,
})

/** In-memory Prisma stand-in honoring userId / createdAt gte+lte / take. */
function querySessions(rows: SessionRow[], args: {
    where: {
        userId?: string
        goalId?: string
        createdAt?: { gte?: Date; lte?: Date }
    }
    orderBy?: { createdAt?: string }
    take?: number
}): SessionRow[] {
    let out = rows.filter((r) => {
        if (args.where.userId !== undefined && r.userId !== args.where.userId) return false
        if (args.where.goalId !== undefined && r.goalId !== args.where.goalId) return false
        const range = args.where.createdAt
        if (range?.gte && r.createdAt.getTime() < range.gte.getTime()) return false
        if (range?.lte && r.createdAt.getTime() > range.lte.getTime()) return false
        return true
    })
    if (args.orderBy?.createdAt === 'desc') {
        out = [...out].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    }
    if (typeof args.take === 'number' && !Number.isNaN(args.take)) {
        out = out.slice(0, args.take)
    }
    return out
}

// Window used across boundary tests: from=to=2026-10-05
const WINDOW_SESSIONS: SessionRow[] = [
    makeSession('s-before', '2026-09-30T00:00:00.000Z'),
    makeSession('s-minus1ms', '2026-10-04T23:59:59.999Z'),
    makeSession('s-start', '2026-10-05T00:00:00.000Z'),
    makeSession('s-mid', '2026-10-05T12:00:00.000Z'),
    makeSession('s-end', '2026-10-05T23:59:59.999Z'),
    makeSession('s-plus1ms', '2026-10-06T00:00:00.000Z'),
    makeSession('s-after', '2026-10-10T00:00:00.000Z'),
]

let sessionRows: SessionRow[] = []

const lastQuery = () =>
    findManyMock.mock.calls[0][0] as {
        where: { userId: string; createdAt?: { gte?: Date; lte?: Date } }
        orderBy: { createdAt: string }
        take?: number
        include: Record<string, unknown>
    }

interface FocusSessionsBody {
    success: boolean
    data: Array<{ id: string }>
    stats: {
        totalSessions: number
        totalMinutes: number
        completedSessions: number
        averageMinutes: number
    }
}

const bodyOf = (res: unknown) => (res as unknown as { body: FocusSessionsBody }).body

const ids = (res: unknown) => bodyOf(res).data.map((s) => s.id)

beforeEach(() => {
    requireAuthMock.mockReset()
    requireAuthMock.mockResolvedValue('user-a')
    findManyMock.mockReset()
    sessionRows = [...WINDOW_SESSIONS]
    findManyMock.mockImplementation(async (args: Parameters<typeof querySessions>[1]) =>
        querySessions(sessionRows, args)
    )
})

describe('GET /api/focus-sessions — date-bound validation (400 contract)', () => {
    it.each([
        ['2026-10-5', 'non-padded day'],
        ['10/05/2026', 'slash format'],
        ['2026-10-05T12:00:00Z', 'ISO timestamp'],
        ['invalid', 'free text'],
        ['2026-10', 'partial date'],
    ])('rejects from=%s (%s) with HTTP 400', async (bad) => {
        const res = await GET(makeRequest(`from=${encodeURIComponent(bad)}`))
        expect(res.status).toBe(400)
        expect(findManyMock).not.toHaveBeenCalled()
    })

    it.each([
        ['2026-02-30', 'impossible February day'],
        ['2026-04-31', 'impossible April day'],
        ['2026-13-01', 'impossible month'],
    ])('rejects impossible calendar day to=%s (%s) with HTTP 400', async (bad) => {
        const res = await GET(makeRequest(`to=${bad}`))
        expect(res.status).toBe(400)
        expect(findManyMock).not.toHaveBeenCalled()
    })

    it('rejects an empty from parameter (?from=) with HTTP 400', async () => {
        const res = await GET(makeRequest('from='))
        expect(res.status).toBe(400)
        expect(findManyMock).not.toHaveBeenCalled()
    })

    it('rejects an empty to parameter (?to=) with HTTP 400', async () => {
        const res = await GET(makeRequest('to='))
        expect(res.status).toBe(400)
        expect(findManyMock).not.toHaveBeenCalled()
    })

    it('rejects a reversed range (from > to) with HTTP 400', async () => {
        const res = await GET(makeRequest('from=2026-10-10&to=2026-10-05'))
        expect(res.status).toBe(400)
        expect(findManyMock).not.toHaveBeenCalled()
    })

    it('accepts leap day 2024-02-29 with HTTP 200', async () => {
        const res = await GET(makeRequest('from=2024-02-29&to=2024-02-29'))
        expect(res.status).toBe(200)
        expect(findManyMock).toHaveBeenCalledTimes(1)
    })

    it('rejects non-leap day 2026-02-29 with HTTP 400', async () => {
        const res = await GET(makeRequest('from=2026-02-29&to=2026-02-29'))
        expect(res.status).toBe(400)
        expect(findManyMock).not.toHaveBeenCalled()
    })

    it('returns the 400 body as { success: false, error }', async () => {
        const res = await GET(makeRequest('from=2026-2-3'))
        expect(res.status).toBe(400)
        const body = (res as unknown as { body: { success: boolean; error: string } }).body
        expect(body.success).toBe(false)
        expect(typeof body.error).toBe('string')
    })
})

describe('GET /api/focus-sessions — boundary normalization & inclusion', () => {
    it('normalizes from to UTC midnight (gte = 00:00:00.000Z)', async () => {
        await GET(makeRequest('from=2026-10-05'))
        const q = lastQuery()
        expect(q.where.createdAt?.gte?.toISOString()).toBe('2026-10-05T00:00:00.000Z')
    })

    it('normalizes to to end-of-day (lte = 23:59:59.999Z)', async () => {
        await GET(makeRequest('to=2026-10-05'))
        const q = lastQuery()
        expect(q.where.createdAt?.lte?.toISOString()).toBe('2026-10-05T23:59:59.999Z')
    })

    it('includes a record exactly at fromT00:00:00.000Z (inclusive start)', async () => {
        const res = await GET(makeRequest('from=2026-10-05&to=2026-10-05'))
        expect(res.status).toBe(200)
        expect(ids(res)).toContain('s-start')
    })

    it('includes a record exactly at toT23:59:59.999Z (inclusive end)', async () => {
        const res = await GET(makeRequest('from=2026-10-05&to=2026-10-05'))
        expect(res.status).toBe(200)
        expect(ids(res)).toContain('s-end')
    })

    it('strictly excludes a record at from - 1ms', async () => {
        const res = await GET(makeRequest('from=2026-10-05&to=2026-10-05'))
        expect(ids(res)).not.toContain('s-minus1ms')
    })

    it('strictly excludes a record at to + 1ms', async () => {
        const res = await GET(makeRequest('from=2026-10-05&to=2026-10-05'))
        expect(ids(res)).not.toContain('s-plus1ms')
    })

    it('from-only filters out everything before the lower bound', async () => {
        const res = await GET(makeRequest('from=2026-10-05'))
        const got = ids(res)
        expect(got).not.toContain('s-before')
        expect(got).not.toContain('s-minus1ms')
        expect(got).toContain('s-start')
        expect(got).toContain('s-plus1ms')
        expect(got).toContain('s-after')
    })

    it('to-only filters out everything after the upper bound', async () => {
        const res = await GET(makeRequest('to=2026-10-05'))
        const got = ids(res)
        expect(got).toContain('s-before')
        expect(got).toContain('s-minus1ms')
        expect(got).toContain('s-end')
        expect(got).not.toContain('s-plus1ms')
        expect(got).not.toContain('s-after')
    })
})

describe('GET /api/focus-sessions — limit & pagination policy', () => {
    it('applies the safe default limit of 20 for open-ended from-only queries', async () => {
        await GET(makeRequest('from=2026-10-05'))
        expect(lastQuery().take).toBe(20)
    })

    it('applies the safe default limit of 20 for open-ended to-only queries', async () => {
        await GET(makeRequest('to=2026-10-05'))
        expect(lastQuery().take).toBe(20)
    })

    it('respects an explicit limit inside a bounded window (take: 5, never bypassed)', async () => {
        sessionRows = Array.from({ length: 10 }, (_, i) =>
            makeSession(`bulk-${i}`, `2026-10-05T10:00:${String(i).padStart(2, '0')}.000Z`)
        )
        const res = await GET(makeRequest('from=2026-10-05&to=2026-10-05&limit=5'))
        expect(lastQuery().take).toBe(5)
        expect(bodyOf(res).data).toHaveLength(5)
    })

    it('returns the COMPLETE bounded window when no limit is supplied (no 20 or 500 ceiling)', async () => {
        sessionRows = Array.from({ length: 30 }, (_, i) =>
            makeSession(`bulk-${String(i).padStart(2, '0')}`, `2026-10-05T08:00:${String(i % 60).padStart(2, '0')}.${String(i).padStart(3, '0')}Z`)
        )
        const res = await GET(makeRequest('from=2026-10-05&to=2026-10-05'))
        expect(lastQuery().take).toBeUndefined()
        expect(bodyOf(res).data).toHaveLength(30)
    })
})

describe('GET /api/focus-sessions — no-date baseline regression', () => {
    it('preserves default limit 20, desc ordering, relation includes, and response shape', async () => {
        sessionRows = Array.from({ length: 25 }, (_, i) =>
            makeSession(`base-${String(i).padStart(2, '0')}`, new Date(Date.UTC(2026, 9, 1, 0, 0, i)).toISOString())
        )
        const res = await GET(makeRequest(''))

        expect(res.status).toBe(200)
        const q = lastQuery()
        expect(q.where).toEqual({ userId: 'user-a' })
        expect(q.where.createdAt).toBeUndefined()
        expect(q.orderBy).toEqual({ createdAt: 'desc' })
        expect(q.take).toBe(20)
        expect(q.include).toEqual({
            goal: { select: { id: true, name: true } },
            todo: { select: { id: true, title: true } },
        })

        expect(bodyOf(res).data).toHaveLength(20)
        expect(bodyOf(res).data[0].id).toBe('base-24') // newest first
        expect(bodyOf(res)).toMatchObject({
            success: true,
            stats: {
                totalSessions: 20,
                totalMinutes: 20 * 25,
                completedSessions: 20,
                averageMinutes: 25,
            },
        })
    })
})
