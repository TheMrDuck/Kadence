#!/usr/bin/env node
/**
 * Remove duplicate FocusSession records.
 *
 * Duplicates happen when the same timer session syncs twice (both IBM 25m entries
 * on the same day, for example). This script finds:
 *   1. Exact duplicates (same clientId) — always safe to remove
 *   2. Same user+goal+duration sessions created within 60 seconds of each
 *      other (sync races happen in ms; real work is minutes/hours apart)
 * It keeps only the FIRST session in each cluster, deletes the rest, and
 * corrects inflated goal totals.
 *
 * Usage:
 *   node scripts/dedupe-focus-sessions.mjs          # dry-run (shows what would be deleted)
 *   node scripts/dedupe-focus-sessions.mjs --delete # actually delete
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const doDelete = process.argv.includes('--delete')

async function main() {
    const sessions = await prisma.focusSession.findMany({
        orderBy: { createdAt: 'asc' },
    })

    let duplicateCount = 0
    // goalId -> { minutes, sessions } duplicated amounts to subtract
    const goalFixes = new Map()
    const flaggedIds = new Set() // avoid double-flagging the same session across passes

    function trackGoalFix(session) {
        if (!session.tag || flaggedIds.has(session.id)) return
        flaggedIds.add(session.id)
        const fix = goalFixes.get(session.tag) || { minutes: 0, sessions: 0 }
        fix.minutes += session.durationMinutes
        fix.sessions += 1
        goalFixes.set(session.tag, fix)
    }

    // Pass 1: exact clientId duplicates (required before unique constraint can be applied)
    const byClientId = new Map()
    for (const s of sessions) {
        if (!s.clientId) continue
        const key = `${s.userId}|${s.clientId}`
        if (!byClientId.has(key)) byClientId.set(key, [])
        byClientId.get(key).push(s)
    }
    let clientIdDupes = 0
    for (const [key, group] of byClientId) {
        if (group.length <= 1) continue
        const [keep, ...extras] = group
        console.log(`\nExact clientId duplicate: ${key}`)
        console.log(`  KEEP    id=${keep.id}`)
        for (const extra of extras) {
            console.log(`  DELETE  id=${extra.id} created=${extra.createdAt.toISOString()}`)
            clientIdDupes++
            trackGoalFix(extra)
            if (doDelete) {
                await prisma.focusSession.delete({ where: { id: extra.id } })
            }
        }
    }
    if (clientIdDupes > 0) {
        console.log(`\n${clientIdDupes} exact clientId duplicate(s) ${doDelete ? 'deleted' : 'found'}.`)
    }

    // Pass 2: same-goal duplicate — only sessions created within 60s of each other
    // (true sync races happen in ms; real back-to-back work is minutes/hours apart)
    const DUPLICATE_WINDOW_MS = 60 * 1000

    const remaining = doDelete
        ? await prisma.focusSession.findMany({ orderBy: { createdAt: 'asc' } })
        : sessions

    // Group by (user, tag, duration), then cluster by time proximity
    const groups = new Map()
    for (const s of remaining) {
        const key = `${s.userId}|${s.tag}|${s.durationMinutes}`
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key).push(s)
    }

    for (const [key, group] of groups) {
        // Cluster: sort by createdAt, chain sessions within 60s of previous in cluster
        group.sort((a, b) => a.createdAt - b.createdAt)
        let cluster = [group[0]]
        const clusters = []
        for (let i = 1; i < group.length; i++) {
            if (group[i].createdAt - cluster[cluster.length - 1].createdAt <= DUPLICATE_WINDOW_MS) {
                cluster.push(group[i])
            } else {
                clusters.push(cluster)
                cluster = [group[i]]
            }
        }
        clusters.push(cluster)

        for (const c of clusters) {
            if (c.length <= 1) continue

            const [keep, ...extras] = c
            console.log(`\nDuplicate group: ${key}`)
            console.log(`  KEEP    id=${keep.id} created=${keep.createdAt.toISOString()}`)
            for (const extra of extras) {
                if (flaggedIds.has(extra.id)) continue // already handled in pass 1
                console.log(`  DELETE  id=${extra.id} created=${extra.createdAt.toISOString()}`)
                duplicateCount++
                trackGoalFix(extra)
            }

            if (doDelete) {
                for (const extra of extras) {
                    await prisma.focusSession.delete({ where: { id: extra.id } })
                }
            }
        }
    }

    if (duplicateCount === 0) {
        console.log('No duplicates found')
        return
    }

    console.log(`\n${duplicateCount} duplicate session(s) ${doDelete ? 'deleted' : 'would be deleted'}.`)

    // Fix goal totals: totalMinutes and totalSessionsCompleted were inflated by duplicates
    for (const [goalId, fix] of goalFixes) {
        try {
            const goal = await prisma.goal.findUnique({ where: { id: goalId } })
            if (!goal) continue
            console.log(
                `  Goal "${goal.name}": totalMinutes ${goal.totalMinutes} -> ${Math.max(0, goal.totalMinutes - fix.minutes)}, ` +
                `sessions ${goal.totalSessionsCompleted} -> ${Math.max(0, goal.totalSessionsCompleted - fix.sessions)}`
            )
            if (doDelete) {
                await prisma.goal.update({
                    where: { id: goalId },
                    data: {
                        totalMinutes: Math.max(0, goal.totalMinutes - fix.minutes),
                        totalSessionsCompleted: Math.max(0, goal.totalSessionsCompleted - fix.sessions),
                    },
                })
            }
        } catch (e) {
            console.error(`  Failed to update goal ${goalId}:`, e.message)
        }
    }

    if (!doDelete) {
        console.log('\nRun with --delete to apply changes.')
    }
}

main()
    .catch((e) => { console.error(e); process.exit(1) })
    .finally(() => prisma.$disconnect())
