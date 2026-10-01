import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
    migrateFocusSessionTags,
    formatSummary,
} from '../../scripts/migrate-focus-session-tags'

/**
 * Phase 1 — Legacy migration: FocusSession.tag -> FocusSession.goalId.
 * Exercises the core migration logic against an in-memory Prisma stand-in.
 */

interface Session {
    id: string
    userId: string
    tag: string | null
    goalId: string | null
}

interface Goal {
    id: string
    userId: string
}

function makeFakePrisma(sessions: Session[], goals: Goal[]) {
    const store = sessions.map((s) => ({ ...s }))
    return {
        _store: store,
        focusSession: {
            findMany: vi.fn(async () => store.filter((s) => s.tag !== null).map((s) => ({ ...s }))),
            updateMany: vi.fn(
                async ({ where, data }: { where: { id: string; goalId: null }; data: { goalId: string } }) => {
                    const targets = store.filter((s) => s.id === where.id && s.goalId === where.goalId)
                    targets.forEach((s) => {
                        s.goalId = data.goalId
                    })
                    return { count: targets.length }
                }
            ),
        },
        goal: {
            findMany: vi.fn(async ({ where }: { where: { id: { in: string[] } } }) =>
                goals.filter((g) => where.id.in.includes(g.id)).map((g) => ({ ...g }))
            ),
        },
    }
}

beforeEach(() => {
    vi.restoreAllMocks()
})

afterEach(() => {
    vi.restoreAllMocks()
})

describe('migrateFocusSessionTags', () => {
    it('populates goalId from a valid same-user Goal tag', async () => {
        const prisma = makeFakePrisma(
            [{ id: 's1', userId: 'user-a', tag: 'goal-a', goalId: null }],
            [{ id: 'goal-a', userId: 'user-a' }]
        )

        const summary = await migrateFocusSessionTags(prisma as never)

        expect(summary.migrated).toBe(1)
        expect(summary.preserved).toBe(0)
        expect(summary.errors).toBe(0)
        expect(prisma._store[0].goalId).toBe('goal-a')
        expect(prisma._store[0].tag).toBe('goal-a') // tag preserved unchanged
    })

    it('leaves an invalid / custom tag untouched (goalId stays NULL)', async () => {
        const prisma = makeFakePrisma(
            [{ id: 's1', userId: 'user-a', tag: 'Deep Work', goalId: null }],
            [{ id: 'goal-a', userId: 'user-a' }]
        )

        const summary = await migrateFocusSessionTags(prisma as never)

        expect(summary.migrated).toBe(0)
        expect(summary.preserved).toBe(1)
        expect(prisma._store[0].goalId).toBeNull()
        expect(prisma._store[0].tag).toBe('Deep Work')
        expect(prisma.focusSession.updateMany).not.toHaveBeenCalled()
    })

    it('leaves an unknown Goal id untouched', async () => {
        const prisma = makeFakePrisma(
            [{ id: 's1', userId: 'user-a', tag: 'goal-ghost', goalId: null }],
            [{ id: 'goal-a', userId: 'user-a' }]
        )

        const summary = await migrateFocusSessionTags(prisma as never)

        expect(summary.migrated).toBe(0)
        expect(summary.preserved).toBe(1)
        expect(prisma._store[0].goalId).toBeNull()
    })

    it('never overwrites an existing canonical goalId', async () => {
        const prisma = makeFakePrisma(
            [
                { id: 's1', userId: 'user-a', tag: 'goal-old', goalId: 'goal-canonical' },
                { id: 's2', userId: 'user-a', tag: 'goal-a', goalId: null },
            ],
            [
                { id: 'goal-old', userId: 'user-a' },
                { id: 'goal-a', userId: 'user-a' },
                { id: 'goal-canonical', userId: 'user-a' },
            ]
        )

        const summary = await migrateFocusSessionTags(prisma as never)

        expect(summary.alreadyCanonical).toBe(1)
        expect(summary.migrated).toBe(1)
        expect(prisma._store[0].goalId).toBe('goal-canonical') // untouched
        expect(prisma._store[1].goalId).toBe('goal-a')
    })

    it('never links a Goal belonging to another user', async () => {
        const prisma = makeFakePrisma(
            [{ id: 's1', userId: 'user-a', tag: 'goal-b', goalId: null }],
            [{ id: 'goal-b', userId: 'user-b' }]
        )

        const summary = await migrateFocusSessionTags(prisma as never)

        expect(summary.migrated).toBe(0)
        expect(summary.preserved).toBe(1)
        expect(summary.errors).toBe(0)
        expect(prisma._store[0].goalId).toBeNull()
        expect(prisma.focusSession.updateMany).not.toHaveBeenCalled()
    })

    it('is safe to run twice (idempotent)', async () => {
        const sessions: Session[] = [
            { id: 's1', userId: 'user-a', tag: 'goal-a', goalId: null },
            { id: 's2', userId: 'user-a', tag: 'Custom label', goalId: null },
        ]
        const prisma = makeFakePrisma(sessions, [{ id: 'goal-a', userId: 'user-a' }])

        const first = await migrateFocusSessionTags(prisma as never)
        expect(first.migrated).toBe(1)
        expect(first.preserved).toBe(1)

        const second = await migrateFocusSessionTags(prisma as never)
        expect(second.migrated).toBe(0)
        expect(second.alreadyCanonical).toBe(1) // skipped, never overwritten
        expect(second.preserved).toBe(1)
        expect(second.errors).toBe(0)
        expect(prisma._store.find((s) => s.id === 's1')?.goalId).toBe('goal-a')
        expect(prisma._store.find((s) => s.id === 's2')?.goalId).toBeNull()
    })

    it('produces an auditable telemetry summary', async () => {
        const prisma = makeFakePrisma(
            [
                { id: 's1', userId: 'user-a', tag: 'goal-a', goalId: null },
                { id: 's2', userId: 'user-a', tag: 'goal-b', goalId: null },
                { id: 's3', userId: 'user-a', tag: 'Custom', goalId: null },
                { id: 's4', userId: 'user-a', tag: 'goal-x', goalId: 'goal-canonical' },
            ],
            [{ id: 'goal-a', userId: 'user-a' }] // goal-b unknown, goal-x foreign
        )

        const summary = await migrateFocusSessionTags(prisma as never)

        expect(summary).toEqual({
            inspected: 4,
            alreadyCanonical: 1,
            migrated: 1,
            preserved: 2,
            errors: 0,
        })

        expect(formatSummary(summary)).toBe(
            [
                '[Migration Summary: FocusSession Tags]',
                '- Total sessions inspected: 4',
                '- Sessions with canonical goalId: 1 (skipped)',
                '- Valid Goal IDs migrated: 1 (populated)',
                '- Custom/invalid tags preserved: 2',
                '- Errors encountered: 0',
            ].join('\n')
        )
    })

    it('counts read failures as errors without throwing', async () => {
        const broken = {
            focusSession: {
                findMany: vi.fn(async () => {
                    throw new Error('db down')
                }),
                updateMany: vi.fn(),
            },
            goal: { findMany: vi.fn() },
        }
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

        const summary = await migrateFocusSessionTags(broken as never)

        expect(summary.errors).toBe(1)
        expect(summary.inspected).toBe(0)
        expect(consoleSpy).toHaveBeenCalled()
    })
})
