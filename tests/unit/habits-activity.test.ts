import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Phase 5 — Pillar 3: Habit loop & streak engine integration.
 * Covers:
 *  - POST returns the complete created habit row (enables state append)
 *  - Atomic false → true transition logs HABIT_COMPLETED exactly once
 *  - true → false logs nothing; repeat true → true logs nothing
 *  - Concurrent duplicate completions: at most 1 ActivityLog entry
 *  - Ownership enforcement before any transition
 */

const requireAuthMock = vi.hoisted(() => vi.fn(async () => 'user-a'))
const habitFindUnique = vi.hoisted(() => vi.fn())
const habitFindMany = vi.hoisted(() => vi.fn())
const habitCreate = vi.hoisted(() => vi.fn())
const habitUpdateMany = vi.hoisted(() => vi.fn())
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
        habit: {
            findUnique: habitFindUnique,
            findMany: habitFindMany,
            create: habitCreate,
            updateMany: habitUpdateMany,
        },
        activityLog: { create: activityCreate },
    },
}))

vi.mock('@/lib/rateLimit', () => ({
    checkRateLimit: vi.fn(async () => true),
    getClientIP: () => 'test-ip',
}))

import { POST, PATCH } from '@/app/api/habits/route'

const makeRequest = (body: unknown) =>
    ({
        url: 'http://localhost/api/habits',
        headers: new Headers(),
        json: async () => body,
    }) as never

const incompleteHabit = {
    id: 'h1',
    userId: 'user-a',
    title: 'Drink water',
    category: null,
    completed: false,
    lastCompletedAt: null,
}

const completedHabit = {
    ...incompleteHabit,
    completed: true,
    lastCompletedAt: new Date('2026-10-06T00:00:00.000'),
}

beforeEach(() => {
    requireAuthMock.mockReset()
    requireAuthMock.mockResolvedValue('user-a')
    habitFindUnique.mockReset()
    habitFindMany.mockReset()
    habitCreate.mockReset()
    habitUpdateMany.mockReset()
    activityCreate.mockReset()

    habitFindMany.mockResolvedValue([])
    activityCreate.mockResolvedValue({ id: 'a1' })
})

describe('POST /api/habits — creation contract', () => {
    it('returns the complete created habit object for immediate state append', async () => {
        const createdRow = {
            id: 'h9',
            userId: 'user-a',
            title: 'Stretch for 5 minutes',
            category: 'Health',
            completed: false,
            lastCompletedAt: null,
            createdAt: new Date('2026-10-06T08:00:00.000'),
            updatedAt: new Date('2026-10-06T08:00:00.000'),
        }
        habitCreate.mockResolvedValue(createdRow)

        const res = await POST(
            makeRequest({ title: 'Stretch for 5 minutes', category: 'Health' })
        )

        expect(res.status).toBe(200)
        const body = (res as unknown as { body: { success: boolean; data: typeof createdRow } }).body
        expect(body.success).toBe(true)
        expect(body.data).toEqual(createdRow)
        expect(body.data).toHaveProperty('id', 'h9')
        expect(body.data).toHaveProperty('completed', false)
        expect(body.data).toHaveProperty('lastCompletedAt', null)
    })

    it('rejects an empty title with 400 and creates nothing', async () => {
        const res = await POST(makeRequest({ title: '   ' }))
        expect(res.status).toBe(400)
        expect(habitCreate).not.toHaveBeenCalled()
    })
})

describe('PATCH /api/habits — atomic transition & idempotent activity', () => {
    it('false → true logs HABIT_COMPLETED and updates lastCompletedAt', async () => {
        habitFindUnique
            .mockResolvedValueOnce(incompleteHabit) // ownership pre-check
            .mockResolvedValueOnce(completedHabit) // post-transition read
        habitUpdateMany.mockResolvedValue({ count: 1 })

        const res = await PATCH(makeRequest({ id: 'h1', completed: true }))

        expect(res.status).toBe(200)
        expect(habitUpdateMany).toHaveBeenCalledTimes(1)
        const updateArgs = habitUpdateMany.mock.calls[0][0] as {
            where: Record<string, unknown>
            data: Record<string, unknown>
        }
        expect(updateArgs.where).toEqual({ id: 'h1', userId: 'user-a', completed: false })
        expect(updateArgs.data.completed).toBe(true)
        expect(updateArgs.data.lastCompletedAt).toBeInstanceOf(Date)

        expect(activityCreate).toHaveBeenCalledTimes(1)
        expect(activityCreate).toHaveBeenCalledWith({
            data: expect.objectContaining({
                userId: 'user-a',
                action: 'HABIT_COMPLETED',
                entityId: 'h1',
            }),
        })

        const body = (res as unknown as { body: { data: { completed: boolean } } }).body
        expect(body.data.completed).toBe(true)
    })

    it('true → false does not create an ActivityLog entry', async () => {
        habitFindUnique
            .mockResolvedValueOnce(completedHabit)
            .mockResolvedValueOnce(incompleteHabit)
        habitUpdateMany.mockResolvedValue({ count: 1 })

        const res = await PATCH(makeRequest({ id: 'h1', completed: false }))

        expect(res.status).toBe(200)
        expect(habitUpdateMany).toHaveBeenCalledWith({
            where: { id: 'h1', userId: 'user-a', completed: true },
            data: { completed: false },
        })
        expect(activityCreate).not.toHaveBeenCalled()
    })

    it('repeated true → true does not log redundant activity', async () => {
        habitFindUnique
            .mockResolvedValueOnce(completedHabit)
            .mockResolvedValueOnce(completedHabit)
        habitUpdateMany.mockResolvedValue({ count: 0 }) // conditional update no-ops

        const res = await PATCH(makeRequest({ id: 'h1', completed: true }))

        expect(res.status).toBe(200)
        expect(habitUpdateMany).toHaveBeenCalledWith({
            where: { id: 'h1', userId: 'user-a', completed: false },
            data: { completed: true, lastCompletedAt: expect.any(Date) },
        })
        expect(activityCreate).not.toHaveBeenCalled()

        const body = (res as unknown as { body: { data: { completed: boolean } } }).body
        expect(body.data.completed).toBe(true)
    })

    it('concurrent duplicate completions create at most 1 ActivityLog entry', async () => {
        // Both requests read the habit as incomplete (the race), but the
        // atomic conditional update lets exactly one request win the flip.
        habitFindUnique.mockResolvedValue(incompleteHabit)
        habitUpdateMany
            .mockResolvedValueOnce({ count: 1 }) // winner
            .mockResolvedValueOnce({ count: 0 }) // loser

        const first = await PATCH(makeRequest({ id: 'h1', completed: true }))
        const second = await PATCH(makeRequest({ id: 'h1', completed: true }))

        expect(first.status).toBe(200)
        expect(second.status).toBe(200)
        expect(habitUpdateMany).toHaveBeenCalledTimes(2)
        expect(activityCreate).toHaveBeenCalledTimes(1)
    })

    it('toggle mode (no explicit completed) still follows the false → true rule', async () => {
        habitFindUnique
            .mockResolvedValueOnce(incompleteHabit)
            .mockResolvedValueOnce(completedHabit)
        habitUpdateMany.mockResolvedValue({ count: 1 })

        const res = await PATCH(makeRequest({ id: 'h1' }))

        expect(res.status).toBe(200)
        expect(habitUpdateMany.mock.calls[0][0]).toMatchObject({
            where: { id: 'h1', userId: 'user-a', completed: false },
        })
        expect(activityCreate).toHaveBeenCalledTimes(1)
    })

    it('rejects a cross-user habit with 403 before any transition', async () => {
        habitFindUnique.mockResolvedValue({ ...incompleteHabit, userId: 'user-b' })

        const res = await PATCH(makeRequest({ id: 'h1', completed: true }))

        expect(res.status).toBe(403)
        expect(habitUpdateMany).not.toHaveBeenCalled()
        expect(activityCreate).not.toHaveBeenCalled()
    })

    it('rejects a missing habit with 404', async () => {
        habitFindUnique.mockResolvedValue(null)

        const res = await PATCH(makeRequest({ id: 'ghost', completed: true }))

        expect(res.status).toBe(404)
        expect(habitUpdateMany).not.toHaveBeenCalled()
    })
})
