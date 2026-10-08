import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Phase 5 — Pillar 2: Weekly Review & Reflection calendar contract.
 * Covers:
 *  - Strict YYYY-MM-DD validation (CUIDs / malformed / impossible dates → 400)
 *  - UTC midnight normalization (no local-timezone day drift)
 *  - Clean upsert against the userId_weekStart unique key
 *  - At most one WEEKLY_REFLECTION activity event per week
 */

const requireAuthMock = vi.hoisted(() => vi.fn(async () => 'user-a'))
const reflectionFindUnique = vi.hoisted(() => vi.fn())
const reflectionUpsert = vi.hoisted(() => vi.fn())
const activityFindFirst = vi.hoisted(() => vi.fn())
const activityCreate = vi.hoisted(() => vi.fn())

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

vi.mock('@/lib/prisma', () => ({
    prisma: {
        weeklyReflection: {
            findUnique: reflectionFindUnique,
            upsert: reflectionUpsert,
        },
        activityLog: {
            findFirst: activityFindFirst,
            create: activityCreate,
        },
    },
}))

import { GET, POST } from '@/app/api/weekly-reflections/route'

const BASE_URL = 'http://localhost/api/weekly-reflections'

const makeGetRequest = (week: string | null) =>
    ({
        url: week === null ? BASE_URL : `${BASE_URL}?week=${encodeURIComponent(week)}`,
        headers: new Headers(),
        json: async () => ({}),
    }) as never

const makePostRequest = (body: unknown) =>
    ({
        url: BASE_URL,
        headers: new Headers(),
        json: async () => body,
    }) as never

const reflectionRow = {
    id: 'r1',
    userId: 'user-a',
    weekStart: new Date('2026-09-14T00:00:00.000Z'),
    wentWell: 'Shipped the spec',
    improve: 'Less scope creep',
    focusNext: 'Close the loop',
}

beforeEach(() => {
    requireAuthMock.mockReset()
    requireAuthMock.mockResolvedValue('user-a')
    reflectionFindUnique.mockReset()
    reflectionUpsert.mockReset()
    activityFindFirst.mockReset()
    activityCreate.mockReset()

    reflectionFindUnique.mockResolvedValue(null)
    reflectionUpsert.mockImplementation(async (args: { create: { weekStart: Date } }) => ({
        ...reflectionRow,
        weekStart: args.create.weekStart,
    }))
    activityFindFirst.mockResolvedValue(null)
    activityCreate.mockResolvedValue({ id: 'a1' })
})

describe('GET /api/weekly-reflections — strict calendar-date contract', () => {
    it('rejects a missing week parameter with 400', async () => {
        const res = await GET(makeGetRequest(null))
        expect(res.status).toBe(400)
        expect(reflectionFindUnique).not.toHaveBeenCalled()
    })

    it.each([
        ['clx7z9a1000xyzabc12345', 'a CUID'],
        ['2026-1-5', 'a non-padded month'],
        ['2026-01-5', 'a non-padded day'],
        ['invalid-date', 'free text'],
        ['2026-02-30', 'an impossible calendar date'],
        ['06-10-2026', 'the wrong field order'],
    ])('rejects %s (%s) with 400', async (badWeek) => {
        const res = await GET(makeGetRequest(badWeek))
        expect(res.status).toBe(400)
        expect(reflectionFindUnique).not.toHaveBeenCalled()
    })

    it('accepts a valid YYYY-MM-DD and queries UTC midnight without day drift', async () => {
        reflectionFindUnique.mockResolvedValue(null)

        const res = await GET(makeGetRequest('2026-09-14'))

        expect(res.status).toBe(200)
        expect(reflectionFindUnique).toHaveBeenCalledTimes(1)
        const where = reflectionFindUnique.mock.calls[0][0] as {
            where: { userId_weekStart: { userId: string; weekStart: Date } }
        }
        const queried = where.where.userId_weekStart
        expect(queried.userId).toBe('user-a')
        expect(queried.weekStart).toBeInstanceOf(Date)
        expect(queried.weekStart.toISOString()).toBe('2026-09-14T00:00:00.000Z')
        expect(queried.weekStart.getUTCHours()).toBe(0)
    })

    it('returns the stored reflection for the week', async () => {
        reflectionFindUnique.mockResolvedValue(reflectionRow)

        const res = await GET(makeGetRequest('2026-09-14'))

        expect(res.status).toBe(200)
        const body = (res as unknown as { body: { data: typeof reflectionRow } }).body
        expect(body.data.wentWell).toBe('Shipped the spec')
    })
})

describe('POST /api/weekly-reflections — date contract & idempotent activity', () => {
    it('rejects a missing weekStart with 400', async () => {
        const res = await POST(makePostRequest({ wentWell: 'x' }))
        expect(res.status).toBe(400)
        expect(reflectionUpsert).not.toHaveBeenCalled()
    })

    it.each([
        ['clx7z9a1000xyzabc12345'],
        ['2026-1-5'],
        ['invalid-date'],
        ['2026-02-30'],
    ])('rejects malformed weekStart %s with 400 and logs nothing', async (badWeek) => {
        const res = await POST(
            makePostRequest({ weekStart: badWeek, wentWell: 'x' })
        )
        expect(res.status).toBe(400)
        expect(reflectionUpsert).not.toHaveBeenCalled()
        expect(activityCreate).not.toHaveBeenCalled()
    })

    it('upserts against UTC midnight and logs a WEEKLY_REFLECTION event', async () => {
        const res = await POST(
            makePostRequest({
                weekStart: '2026-10-05',
                wentWell: 'Shipped Phase 5',
                improve: 'Write tests earlier',
                focusNext: 'Phase 6',
            })
        )

        expect(res.status).toBe(200)
        expect(reflectionUpsert).toHaveBeenCalledTimes(1)
        const args = reflectionUpsert.mock.calls[0][0] as {
            where: { userId_weekStart: { userId: string; weekStart: Date } }
            create: { userId: string; weekStart: Date }
        }
        expect(args.where.userId_weekStart.weekStart.toISOString()).toBe(
            '2026-10-05T00:00:00.000Z'
        )
        expect(args.create.weekStart.toISOString()).toBe('2026-10-05T00:00:00.000Z')
        expect(args.create.userId).toBe('user-a')

        expect(activityFindFirst).toHaveBeenCalledWith({
            where: {
                userId: 'user-a',
                action: 'WEEKLY_REFLECTION',
                entityId: '2026-10-05',
            },
        })
        expect(activityCreate).toHaveBeenCalledTimes(1)
        expect(activityCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({
                userId: 'user-a',
                action: 'WEEKLY_REFLECTION',
                entityId: '2026-10-05',
            }),
        })
    })

    it('creates at most one WEEKLY_REFLECTION activity across 3 consecutive saves', async () => {
        activityFindFirst
            .mockResolvedValueOnce(null) // first save: no event yet
            .mockResolvedValue({ id: 'existing-event' }) // second + third saves

        for (let save = 0; save < 3; save++) {
            const res = await POST(
                makePostRequest({
                    weekStart: '2026-10-05',
                    wentWell: `Take ${save + 1}`,
                    improve: 'x',
                    focusNext: 'y',
                })
            )
            expect(res.status).toBe(200)
        }

        expect(reflectionUpsert).toHaveBeenCalledTimes(3)
        expect(activityCreate).toHaveBeenCalledTimes(1)
    })
})
