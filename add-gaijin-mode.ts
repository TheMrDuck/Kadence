import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const userId = 'default-user'

    // Add Gaijin Mode learning path
    const gaijinPath = await prisma.learningPath.create({
        data: {
            userId,
            name: 'Gaijin Mode - Speaking Practice',
            platform: 'Gaijin Mode',
            language: 'Japanese',
            progress: 0,
        },
    })

    // Create initial streak record
    await prisma.learningStreak.create({
        data: {
            userId,
            learningPathId: gaijinPath.id,
            currentStreak: 0,
            longestStreak: 0,
        },
    })

    console.log('✓ Added Gaijin Mode - Speaking Practice')
}

main()
    .catch((e) => {
        console.error('Error:', e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
