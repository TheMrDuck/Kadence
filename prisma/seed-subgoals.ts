/**
 * Seed subtasks for language goals
 * Run with: npx tsx prisma/seed-subgoals.ts
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const LANGUAGE_SUBTASKS: Record<string, { name: string; description?: string }[]> = {
    'Japanese': [
        { name: 'Renshuu - Vocab', description: 'Vocabulary practice on Renshuu' },
        { name: 'Renshuu - Grammar', description: 'Grammar drills on Renshuu' },
        { name: 'Renshuu - Kanji', description: 'Kanji study on Renshuu' },
        { name: 'Shinobi - Reading', description: 'Reading practice on Shinobi' },
        { name: 'YouTube - Listening', description: 'Japanese listening via YouTube' },
        { name: 'Aomei - Pronunciation', description: 'Pronunciation practice on Aomei' },
    ],
    'Chinese': [
        { name: 'Busuu', description: 'Busuu Chinese lessons' },
        { name: 'Listening', description: 'Chinese listening practice' },
    ],
    'Italian': [
        { name: 'Busuu', description: 'Busuu Italian lessons' },
        { name: 'Listening', description: 'Italian listening practice' },
    ],
}

async function seedSubGoals() {
    console.log('🌱 Seeding language subtasks...\n')

    for (const [goalName, subtasks] of Object.entries(LANGUAGE_SUBTASKS)) {
        // Find the goal by name
        const goal = await prisma.goal.findFirst({
            where: {
                userId: 'default-user',
                name: { contains: goalName },
                status: 'ACTIVE',
            },
        })

        if (!goal) {
            console.log(`⚠️  Goal "${goalName}" not found or not active, skipping`)
            continue
        }

        console.log(`📚 ${goalName} (${goal.id}):`)

        for (let i = 0; i < subtasks.length; i++) {
            const subtask = subtasks[i]
            try {
                const created = await prisma.subGoal.upsert({
                    where: {
                        goalId_name: {
                            goalId: goal.id,
                            name: subtask.name,
                        },
                    },
                    update: {
                        description: subtask.description,
                        order: i,
                    },
                    create: {
                        goalId: goal.id,
                        name: subtask.name,
                        description: subtask.description,
                        order: i,
                    },
                })
                console.log(`   ✅ ${subtask.name} (${created.id})`)
            } catch (error) {
                console.log(`   ❌ ${subtask.name}: ${error}`)
            }
        }
        console.log()
    }

    console.log('✨ Done!')
}

seedSubGoals()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
