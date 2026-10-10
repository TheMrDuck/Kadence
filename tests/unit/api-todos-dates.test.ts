import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Phase 6 — Pillar 6A: GET /api/todos date-bounded query contract.
 * Covers:
 *  - from/to calendar-date validation (format, empty, impossible days, leap days)
 *  - Inclusive UTC window on completedAt (start midnight, end 23:59:59.999)
 *  - Strict -1ms / +1ms boundary exclusion
 *  - Null semantics: incomplete todos (completedAt === null) NEVER match
 *    completed date filters
 *  - Baseline regression: no dates → exact filter behavior, ordering, shape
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

vi.mock('@/lib/prisma', () => ({
    prisma: {
        todoItem: {
            findMany: findManyMock,
        },
    },
}))

import { GET } from '@/app/api/todos/route'

const BASE_URL = 'http://localhost/api/todos'

interface TodoRow {
    id: string
    userId: string
    isCompleted: boolean
    completedAt: Date | null
    createdAt: Date
    title: string
}

const makeRequest = (query: string) =>
    ({
        url: query ? `${BASE_URL}?${query}` : BASE_URL,
        nextUrl: new URL(query ? `${BASE_URL}?${query}` : BASE_URL),
        headers: new Headers(),
    }) as never

const makeTodo = (
    id: string,
    completedAtIso: string | null,
    overrides: Partial<TodoRow> = {}
): TodoRow => ({
    id,
    userId: 'user-a',
    isCompleted: completedAtIso !== null,
    completedAt: completedAtIso === null ? null : new Date(completedAtIso),
    createdAt: new Date('2026-09-01T00:00:00.000Z'),
    title: id,
    ...overrides,
})

/** In-memory Prisma stand-in: userId / isCompleted / completedAt gte+lte (null fails range). */
function queryTodos(rows: TodoRow[], args: {
    where: {
        userId?: string
        isCompleted?: boolean
        completedAt?: { gte?: Date; lte?: Date }
    }
}): TodoRow[] {
    return rows.filter((r) => {
        if (args.where.userId !== undefined && r.userId !== args.where.userId) return false
        if (args.where.isCompleted !== undefined && r.isCompleted !== args.where.isCompleted) return false
        const range = args.where.completedAt
        if (range) {
            // Mirrors SQL: NULL never satisfies a range comparison
            if (r.completedAt === null) return false
            if (range.gte && r.completedAt.getTime() < range.gte.getTime()) return false
            if (range.lte && r.completedAt.getTime() > range.lte.getTime()) return false
        }
        return true
    })
}

// Window used across boundary tests: from=to=2026-10-05
const WINDOW_TODOS: TodoRow[] = [
    makeTodo('t-incomplete', null),
    makeTodo('t-before', '2026-09-30T00:00:00.000Z'),
    makeTodo('t-minus1ms', '2026-10-04T23:59:59.999Z'),
    makeTodo('t-start', '2026-10-05T00:00:00.000Z'),
    makeTodo('t-mid', '2026-10-05T12:00:00.000Z'),
    makeTodo('t-end', '2026-10-05T23:59:59.999Z'),
    makeTodo('t-plus1ms', '2026-10-06T00:00:00.000Z'),
    makeTodo('t-after', '2026-10-10T00:00:00.000Z'),
]

let todoRows: TodoRow[] = []

const lastQuery = () =>
    findManyMock.mock.calls[0][0] as {
        where: {
            userId: string
            isCompleted?: boolean
            completedAt?: { gte?: Date; lte?: Date }
        }
        include: Record<string, unknown>
        orderBy: Array<Record<string, string>>
    }

interface TodosBody {
    success: boolean
    data: Array<{ id: string }>
}

const bodyOf = (res: unknown) => (res as unknown as { body: TodosBody }).body

const ids = (res: unknown) => bodyOf(res).data.map((t) => t.id)

beforeEach(() => {
    requireAuthMock.mockReset()
    requireAuthMock.mockResolvedValue('user-a')
    findManyMock.mockReset()
    todoRows = [...WINDOW_TODOS]
    findManyMock.mockImplementation(async (args: Parameters<typeof queryTodos>[1]) =>
        queryTodos(todoRows, args)
    )
})

describe('GET /api/todos — date-bound validation (400 contract)', () => {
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
        const res = await GET(makeRequest('filter=completed&from=2024-02-29&to=2024-02-29'))
        expect(res.status).toBe(200)
        expect(findManyMock).toHaveBeenCalledTimes(1)
    })

    it('rejects non-leap day 2026-02-29 with HTTP 400', async () => {
        const res = await GET(makeRequest('filter=completed&from=2026-02-29&to=2026-02-29'))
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

describe('GET /api/todos — boundary normalization & inclusion', () => {
    it('normalizes from to UTC midnight (gte = 00:00:00.000Z)', async () => {
        await GET(makeRequest('filter=completed&from=2026-10-05'))
        expect(lastQuery().where.completedAt?.gte?.toISOString()).toBe('2026-10-05T00:00:00.000Z')
    })

    it('normalizes to to end-of-day (lte = 23:59:59.999Z)', async () => {
        await GET(makeRequest('filter=completed&to=2026-10-05'))
        expect(lastQuery().where.completedAt?.lte?.toISOString()).toBe('2026-10-05T23:59:59.999Z')
    })

    it('includes a record exactly at fromT00:00:00.000Z (inclusive start)', async () => {
        const res = await GET(makeRequest('filter=completed&from=2026-10-05&to=2026-10-05'))
        expect(res.status).toBe(200)
        expect(ids(res)).toContain('t-start')
    })

    it('includes a record exactly at toT23:59:59.999Z (inclusive end)', async () => {
        const res = await GET(makeRequest('filter=completed&from=2026-10-05&to=2026-10-05'))
        expect(res.status).toBe(200)
        expect(ids(res)).toContain('t-end')
    })

    it('strictly excludes a record at completedAt = from - 1ms', async () => {
        const res = await GET(makeRequest('filter=completed&from=2026-10-05&to=2026-10-05'))
        expect(ids(res)).not.toContain('t-minus1ms')
    })

    it('strictly excludes a record at completedAt = to + 1ms', async () => {
        const res = await GET(makeRequest('filter=completed&from=2026-10-05&to=2026-10-05'))
        expect(ids(res)).not.toContain('t-plus1ms')
    })

    it('from-only filters out completions before the lower bound', async () => {
        const res = await GET(makeRequest('filter=completed&from=2026-10-05'))
        const got = ids(res)
        expect(got).not.toContain('t-before')
        expect(got).not.toContain('t-minus1ms')
        expect(got).toContain('t-start')
        expect(got).toContain('t-plus1ms')
        expect(got).toContain('t-after')
    })

    it('to-only filters out completions after the upper bound', async () => {
        const res = await GET(makeRequest('filter=completed&to=2026-10-05'))
        const got = ids(res)
        expect(got).toContain('t-before')
        expect(got).toContain('t-minus1ms')
        expect(got).toContain('t-end')
        expect(got).not.toContain('t-plus1ms')
        expect(got).not.toContain('t-after')
    })
})

describe('GET /api/todos — null semantics (incomplete todos never match)', () => {
    it('excludes completedAt=null rows for filter=completed with date bounds', async () => {
        const res = await GET(makeRequest('filter=completed&from=2026-10-05&to=2026-10-05'))
        expect(lastQuery().where.isCompleted).toBe(true)
        expect(ids(res)).not.toContain('t-incomplete')
    })

    it('excludes completedAt=null rows for filter=all with date bounds', async () => {
        const res = await GET(makeRequest('from=2026-10-05&to=2026-10-05'))
        expect(lastQuery().where.isCompleted).toBeUndefined()
        expect(lastQuery().where.completedAt).toBeDefined()
        expect(ids(res)).not.toContain('t-incomplete')
    })

    it('yields an empty result for filter=active with completed date bounds', async () => {
        const res = await GET(makeRequest('filter=active&from=2026-10-05&to=2026-10-05'))
        expect(lastQuery().where.isCompleted).toBe(false)
        expect(bodyOf(res).data).toHaveLength(0)
    })
})

describe('GET /api/todos — no-date baseline regression', () => {
    it('filter=all without dates preserves baseline where, ordering, include, and shape', async () => {
        const res = await GET(makeRequest('filter=all'))

        expect(res.status).toBe(200)
        const q = lastQuery()
        expect(q.where).toEqual({ userId: 'user-a' })
        expect(q.where.completedAt).toBeUndefined()
        expect(q.include).toEqual({
            goal: { select: { id: true, name: true, category: true } },
        })
        expect(q.orderBy).toEqual([
            { isCompleted: 'asc' },
            { createdAt: 'desc' },
        ])

        expect(bodyOf(res).success).toBe(true)
        // Baseline returns everything for the user, incomplete included
        expect(bodyOf(res).data).toHaveLength(WINDOW_TODOS.length)
        expect(ids(res)).toContain('t-incomplete')
    })

    it('filter=active without dates returns active tasks with no date filter', async () => {
        await GET(makeRequest('filter=active'))
        expect(lastQuery().where.isCompleted).toBe(false)
        expect(lastQuery().where.completedAt).toBeUndefined()
    })

    it('filter=completed without dates returns completed tasks with no date filter', async () => {
        await GET(makeRequest('filter=completed'))
        expect(lastQuery().where.isCompleted).toBe(true)
        expect(lastQuery().where.completedAt).toBeUndefined()
        expect(ids(await GET(makeRequest('filter=completed')))).not.toContain('t-incomplete')
    })

    it('bounded windows return the complete match set without a take ceiling', async () => {
        const res = await GET(makeRequest('filter=completed&from=2026-10-05&to=2026-10-05'))
        const args = findManyMock.mock.calls[0][0] as { take?: number }
        expect(args.take).toBeUndefined()
        expect(ids(res).sort()).toEqual(['t-end', 't-mid', 't-start'])
    })
})
