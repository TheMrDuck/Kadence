/**
 * Clean up duplicate Japanese subtasks
 * Run with: npx tsx prisma/cleanup-duplicate-subtasks.ts
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function cleanupDuplicates() {
    console.log('🧹 Cleaning up duplicate Japanese subtasks...\n')

    // Find the Japanese goal
    const japaneseGoal = await prisma.goal.findFirst({
        where: {
            name: { contains: 'Japanese' },
            status: 'ACTIVE',
        },
    })

    if (!japaneseGoal) {
        console.log('⚠️  Japanese goal not found')
        return
    }

    console.log(`📚 Found Japanese goal: ${japaneseGoal.name} (${japaneseGoal.id})`)

    // Generic subtasks to remove (keep specific ones from seed-subgoals.ts)
    const genericSubtasksToRemove = [
        'Renshuu',
        'Gaijin Mode',
        'Shinobi',
        'YouTube Listening',
    ]

    // Specific subtasks to keep
    const specificSubtasksToKeep = [
        'Renshuu - Vocab',
        'Renshuu - Grammar',
        'Renshuu - Kanji',
        'Shinobi - Reading',
        'YouTube - Listening',
        'Aomei - Pronunciation',
    ]

    // Get all subtasks for Japanese goal
    const allSubtasks = await prisma.subGoal.findMany({
        where: { goalId: japaneseGoal.id },
        orderBy: { order: 'asc' },
    })

    console.log(`\n📋 Current subtasks (${allSubtasks.length}):`)
    allSubtasks.forEach((sg, i) => {
        console.log(`   ${i + 1}. ${sg.name}`)
    })

    // Find duplicates to remove
    const toRemove = allSubtasks.filter(sg => genericSubtasksToRemove.includes(sg.name))
    const toKeep = allSubtasks.filter(sg => specificSubtasksToKeep.includes(sg.name))

    console.log(`\n🗑️  Removing ${toRemove.length} generic subtasks:`)
    for (const subtask of toRemove) {
        await prisma.subGoal.delete({
            where: { id: subtask.id },
        })
        console.log(`   ✅ Deleted: ${subtask.name}`)
    }

    console.log(`\n✅ Kept ${toKeep.length} specific subtasks:`)
    toKeep.forEach(sg => console.log(`   • ${sg.name}`))

    // Verify remaining subtasks
    const remaining = await prisma.subGoal.findMany({
        where: { goalId: japaneseGoal.id },
        orderBy: { order: 'asc' },
    })

    console.log(`\n📋 Remaining subtasks (${remaining.length}):`)
    remaining.forEach((sg, i) => {
        console.log(`   ${i + 1}. ${sg.name}`)
    })

    console.log('\n✨ Cleanup complete!')
}

cleanupDuplicates()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
