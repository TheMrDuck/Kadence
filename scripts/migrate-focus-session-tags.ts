/**
 * Migration: FocusSession.tag (legacy) -> FocusSession.goalId (canonical)
 *
 * FocusSession.tag is a LEGACY COMPATIBILITY FIELD. The canonical relational
 * source of truth is FocusSession.goalId. This script bridges existing data.
 *
 * Rules (idempotent, safe to run more than once):
 *   1. Inspects FocusSessions that carry a tag (tag IS NOT NULL).
 *   2. If goalId is already populated: SKIP — never overwrite canonical data.
 *   3. If tag matches a valid Goal.id owned by the SAME user: populate goalId.
 *   4. If tag is custom text / invalid / a Goal owned by another user:
 *      leave goalId NULL and preserve tag unchanged.
 *   5. Never associates a session with a Goal belonging to another user.
 *   6. Every update is guarded with `goalId: null` so a concurrent write can
 *      never be clobbered.
 *
 * Usage:
 *   npx ts-node --compiler-options "{\"module\":\"commonjs\",\"moduleResolution\":\"node\",\"esModuleInterop\":true,\"noEmit\":false}" scripts/migrate-focus-session-tags.ts
 */
import { PrismaClient } from '@prisma/client'

export interface MigrationSummary {
    inspected: number
    alreadyCanonical: number
    migrated: number
    preserved: number
    errors: number
}

interface SessionRow {
    id: string
    userId: string
    tag: string | null
    goalId: string | null
}

/**
 * Core migration logic. Accepts any Prisma-like client so it can be exercised
 * by tests without a live database.
 */
export async function migrateFocusSessionTags(
    prisma: Pick<PrismaClient, 'focusSession' | 'goal'>
): Promise<MigrationSummary> {
    const summary: MigrationSummary = {
        inspected: 0,
        alreadyCanonical: 0,
        migrated: 0,
        preserved: 0,
        errors: 0,
    }

    let sessions: SessionRow[]
    try {
        // Every session carrying a legacy tag: candidates + already-canonical rows
        sessions = await prisma.focusSession.findMany({
            where: { tag: { not: null } },
            select: { id: true, userId: true, tag: true, goalId: true },
            orderBy: { createdAt: 'asc' },
        })
    } catch (error) {
        summary.errors += 1
        console.error('[Migration Error] Failed to read FocusSessions:', error)
        return summary
    }

    summary.inspected = sessions.length

    try {
        // Resolve candidate Goal ids in bulk (deduplicated)
        const candidateTagIds = [
            ...new Set(
                sessions
                    .filter((s) => s.goalId === null && s.tag)
                    .map((s) => s.tag as string)
            ),
        ]

        const goals =
            candidateTagIds.length > 0
                ? await prisma.goal.findMany({
                      where: { id: { in: candidateTagIds } },
                      select: { id: true, userId: true },
                  })
                : []

        // Only goals owned by the session's own user can be linked
        const goalsById = new Map(goals.map((g) => [g.id, g.userId]))

        for (const session of sessions) {
            try {
                // Rule 2: canonical data is never overwritten
                if (session.goalId !== null) {
                    summary.alreadyCanonical += 1
                    continue
                }

                const tag = session.tag
                if (!tag) {
                    continue
                }

                const goalOwner = goalsById.get(tag)
                if (goalOwner && goalOwner === session.userId) {
                    // Rule 3: valid, same-user Goal id -> populate goalId
                    const result = await prisma.focusSession.updateMany({
                        where: { id: session.id, goalId: null },
                        data: { goalId: tag },
                    })
                    if (result.count > 0) {
                        summary.migrated += 1
                    } else {
                        // Guarded out — row was populated concurrently
                        summary.alreadyCanonical += 1
                    }
                } else {
                    // Rule 4/5: custom text, unknown id, or foreign Goal -> preserve
                    summary.preserved += 1
                }
            } catch (error) {
                summary.errors += 1
                console.error(`[Migration Error] Session ${session.id}:`, error)
            }
        }
    } catch (error) {
        summary.errors += 1
        console.error('[Migration Error] Failed to resolve goals:', error)
    }

    return summary
}

export function formatSummary(summary: MigrationSummary): string {
    return [
        '[Migration Summary: FocusSession Tags]',
        `- Total sessions inspected: ${summary.inspected}`,
        `- Sessions with canonical goalId: ${summary.alreadyCanonical} (skipped)`,
        `- Valid Goal IDs migrated: ${summary.migrated} (populated)`,
        `- Custom/invalid tags preserved: ${summary.preserved}`,
        `- Errors encountered: ${summary.errors}`,
    ].join('\n')
}

async function main(): Promise<void> {
    const prisma = new PrismaClient()
    try {
        const summary = await migrateFocusSessionTags(prisma)
        console.log(formatSummary(summary))
        if (summary.errors > 0) {
            process.exitCode = 1
        }
    } finally {
        await prisma.$disconnect()
    }
}

// Direct-run guard (safe under vitest/ESM imports: argv[1] is the test runner)
const entry = process.argv[1] || ''
if (
    entry.endsWith('migrate-focus-session-tags.ts') ||
    entry.endsWith('migrate-focus-session-tags.js')
) {
    main().catch((error) => {
        console.error('[Migration Summary: FocusSession Tags] FAILED:', error)
        process.exitCode = 1
    })
}
