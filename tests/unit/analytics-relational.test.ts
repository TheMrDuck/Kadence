import { describe, it, expect, vi, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Phase 5 — Pillar 1: Analytics & AI Insights relational spine alignment.
 * Covers:
 *  - GET /api/focus-sessions eager-loads canonical goal + todo relations
 *  - Goal resolution hierarchy: relation → goalId map → legacy tag → null
 *  - Task title + reflection note carry through session mapping
 *  - AI Insights consumes real /api/daily-streak data (no client-side store)
 */

const requireAuthMock = vi.hoisted(() => vi.fn(async () => 'user-a'))
const sessionFindMany = vi.hoisted(() => vi.fn())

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
        focusSession: { findMany: sessionFindMany },
        goal: { findUnique: vi.fn() },
        todoItem: { findUnique: vi.fn() },
        weeklyPlan: { findFirst: vi.fn() },
        dailyBlock: {
            findUnique: vi.fn(),
            findFirst: vi.fn(),
            findMany: vi.fn(),
            update: vi.fn(),
        },
        activityLog: { create: vi.fn() },
    },
}))

vi.mock('@/lib/rateLimit', () => ({
    checkRateLimit: vi.fn(async () => true),
    getClientIP: () => 'test-ip',
}))

vi.mock('@/lib/services/streaks', () => ({
    recordDailyCompletion: vi.fn(async () => undefined),
}))

import { GET } from '@/app/api/focus-sessions/route'
import {
    buildGoalNameMap,
    resolveSessionGoalName,
    mapFocusSessionsForDisplay,
    type RawFocusSession,
} from '@/components/AnalyticsDashboard'
import { mapCheckInsFromStreakStatus } from '@/components/AIInsights'

const makeGetRequest = (url = 'http://localhost/api/focus-sessions?limit=10') =>
    ({
        url,
        headers: new Headers(),
        json: async () => ({}),
    }) as never

const goals = [
    { id: 'goal-1', name: 'Learn Japanese' },
    { id: 'goal-2', name: 'Ship Kadence' },
]

const baseSession = {
    durationMinutes: 30,
    createdAt: '2026-10-06T09:00:00.000Z',
    completed: true,
}

beforeEach(() => {
    requireAuthMock.mockReset()
    requireAuthMock.mockResolvedValue('user-a')
    sessionFindMany.mockReset()
})

describe('GET /api/focus-sessions — authoritative relational contract', () => {
    it('eager-loads canonical goal and todo relations in the query', async () => {
        sessionFindMany.mockResolvedValue([])

        const res = await GET(makeGetRequest())

        expect(res.status).toBe(200)
        expect(sessionFindMany).toHaveBeenCalledTimes(1)
        const args = sessionFindMany.mock.calls[0][0] as {
            include?: unknown
        }
        expect(args.include).toEqual({
            goal: { select: { id: true, name: true } },
            todo: { select: { id: true, title: true } },
        })
    })

    it('returns rows with populated goal + todo relation objects', async () => {
        sessionFindMany.mockResolvedValue([
            {
                id: 's1',
                ...baseSession,
                tag: 'goal-1',
                note: null,
                goal: { id: 'goal-1', name: 'Learn Japanese' },
                todo: { id: 't1', title: 'Review kanji chapter' },
            },
        ])

        const res = await GET(makeGetRequest())

        expect(res.status).toBe(200)
        const body = (res as unknown as { body: { data: Array<Record<string, unknown>> } }).body
        expect(body.data[0].goal).toEqual({ id: 'goal-1', name: 'Learn Japanese' })
        expect(body.data[0].todo).toEqual({ id: 't1', title: 'Review kanji chapter' })
    })
})

describe('goal resolution hierarchy (canonical priority)', () => {
    const goalsMap = buildGoalNameMap(goals)

    it('builds an id → name map from the goals list', () => {
        expect(goalsMap.get('goal-1')).toBe('Learn Japanese')
        expect(goalsMap.get('goal-2')).toBe('Ship Kadence')
        expect(goalsMap.size).toBe(2)
    })

    it('canonical goal relation wins over goalId map and legacy tag', () => {
        const session: RawFocusSession = {
            ...baseSession,
            goal: { id: 'goal-9', name: 'Relation Name' },
            goalId: 'goal-1',
            tag: 'goal-2',
        }
        expect(resolveSessionGoalName(session, goalsMap)).toBe('Relation Name')
    })

    it('goalId map wins over legacy tag when the relation is missing', () => {
        const session: RawFocusSession = {
            ...baseSession,
            goal: null,
            goalId: 'goal-1',
            tag: 'goal-2',
        }
        expect(resolveSessionGoalName(session, goalsMap)).toBe('Learn Japanese')
    })

    it('legacy tag fallback resolves only when it maps to a known goal', () => {
        const mappedTag: RawFocusSession = {
            ...baseSession,
            goal: null,
            goalId: 'goal-deleted',
            tag: 'goal-2',
        }
        expect(resolveSessionGoalName(mappedTag, goalsMap)).toBe('Ship Kadence')

        const freeTextTag: RawFocusSession = {
            ...baseSession,
            goal: null,
            tag: 'Study',
        }
        expect(resolveSessionGoalName(freeTextTag, goalsMap)).toBeNull()
    })

    it('falls back to null (General) when nothing resolves', () => {
        const orphan: RawFocusSession = { ...baseSession, goal: null, tag: null }
        expect(resolveSessionGoalName(orphan, goalsMap)).toBeNull()
    })
})

describe('session mapping — task carry & note surface', () => {
    it('passes todoTitle and note through the display mapping', () => {
        const mapped = mapFocusSessionsForDisplay(
            [
                {
                    ...baseSession,
                    id: 's1',
                    goal: { id: 'goal-1', name: 'Learn Japanese' },
                    goalId: 'goal-1',
                    tag: 'goal-1',
                    todo: { id: 't1', title: 'Review kanji chapter' },
                    note: 'Solid review block',
                },
            ],
            goals
        )

        expect(mapped).toEqual([
            {
                id: 's1',
                goalName: 'Learn Japanese',
                duration: 30,
                completedAt: '2026-10-06T09:00:00.000Z',
                todoTitle: 'Review kanji chapter',
                note: 'Solid review block',
            },
        ])
    })

    it('yields null task/note fields for sessions without them', () => {
        const mapped = mapFocusSessionsForDisplay(
            [{ ...baseSession, id: 's2', goal: null, tag: null }],
            goals
        )

        expect(mapped[0].goalName).toBeNull()
        expect(mapped[0].todoTitle).toBeNull()
        expect(mapped[0].note).toBeNull()
    })

    it('never surfaces a raw tag as the goal name (legacy read-only fallback)', () => {
        const mapped = mapFocusSessionsForDisplay(
            [{ ...baseSession, goalId: null, tag: 'Study' }],
            goals
        )

        expect(mapped[0].goalName).toBeNull()
    })
})

describe('AI Insights real-data plumbing', () => {
    it('AIInsights source contains no client-side check-in store reads', () => {
        const source = readFileSync(
            resolve(process.cwd(), 'components', 'AIInsights.tsx'),
            'utf-8'
        )
        expect(source).not.toContain('localStorage')
        expect(source).toContain('/api/daily-streak?type=status')
    })

    it('maps streak status recentCompletions into DailyCheckIn[]', () => {
        const checkIns = mapCheckInsFromStreakStatus({
            dailyStreak: { currentStreak: 2 },
            recentCompletions: [
                { date: '2026-10-06', completionRate: 1, tasksCompleted: 3, totalTasks: 3 },
                { date: '2026-10-05', completionRate: 0, tasksCompleted: 0, totalTasks: 2 },
                { date: '2026-10-04' },
            ],
        })

        expect(checkIns).toEqual([
            { date: '2026-10-06', completed: true },
            { date: '2026-10-05', completed: false },
            { date: '2026-10-04', completed: false },
        ])
    })

    it('returns an empty check-in list for null or malformed payloads', () => {
        expect(mapCheckInsFromStreakStatus(null)).toEqual([])
        expect(mapCheckInsFromStreakStatus({})).toEqual([])
        expect(mapCheckInsFromStreakStatus({ recentCompletions: 'nope' })).toEqual([])
    })

    it('feeds analyzeProductivity sessions with canonical goal names', () => {
        const mapped = mapFocusSessionsForDisplay(
            [
                {
                    ...baseSession,
                    id: 's1',
                    goal: { id: 'goal-1', name: 'Learn Japanese' },
                    goalId: 'goal-1',
                    tag: 'goal-1',
                },
            ],
            goals
        )
        const sessions = mapped.map(s => ({
            goalName: s.goalName,
            duration: s.duration,
            completedAt: s.completedAt,
        }))

        expect(sessions[0].goalName).toBe('Learn Japanese')
        expect(sessions[0]).not.toHaveProperty('tag')
        expect(sessions[0]).not.toHaveProperty('todoTitle')
    })
})
