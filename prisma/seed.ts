import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('🌱 Starting database seed...')

    const userId = 'default-user'

    // Create default user
    const user = await prisma.user.upsert({
        where: { email: 'user@example.com' },
        update: {},
        create: {
            id: userId,
            email: 'user@example.com',
            name: 'Default User',
        },
    })
    console.log('✓ Created user:', user.email)

    // Create schedule items
    const scheduleItems = [
        // Saturday
        { dayOfWeek: 'Saturday', title: 'Transportation', startTime: '07:30', endTime: '09:45', type: 'transportation' },
        { dayOfWeek: 'Saturday', title: 'Operating Systems', startTime: '09:45', endTime: '11:00', type: 'lecture' },
        { dayOfWeek: 'Saturday', title: 'Network Fundamentals', startTime: '11:15', endTime: '12:05', type: 'lecture' },
        { dayOfWeek: 'Saturday', title: 'Language Skills / Chinese', startTime: '12:40', endTime: '13:30', type: 'lecture' },

        // Sunday
        { dayOfWeek: 'Sunday', title: 'Transportation', startTime: '07:30', endTime: '09:45', type: 'transportation' },
        { dayOfWeek: 'Sunday', title: 'Mobile Computing Technology', startTime: '09:45', endTime: '10:35', type: 'lecture' },
        { dayOfWeek: 'Sunday', title: 'Machine Learning', startTime: '11:15', endTime: '12:30', type: 'lecture' },

        // Monday
        { dayOfWeek: 'Monday', title: 'Transportation', startTime: '07:30', endTime: '09:45', type: 'transportation' },
        { dayOfWeek: 'Monday', title: 'Operating Systems', startTime: '09:45', endTime: '11:00', type: 'lecture' },
        { dayOfWeek: 'Monday', title: 'Network Fundamentals', startTime: '11:15', endTime: '12:05', type: 'lecture' },
        { dayOfWeek: 'Monday', title: 'Language Skills / Chinese', startTime: '12:40', endTime: '13:30', type: 'lecture' },

        // Tuesday
        { dayOfWeek: 'Tuesday', title: 'Transportation', startTime: '07:30', endTime: '09:45', type: 'transportation' },
        { dayOfWeek: 'Tuesday', title: 'Mobile Computing Technology', startTime: '09:45', endTime: '10:35', type: 'lecture' },
        { dayOfWeek: 'Tuesday', title: 'Machine Learning', startTime: '11:15', endTime: '12:30', type: 'lecture' },
    ]

    for (const item of scheduleItems) {
        await prisma.scheduleItem.upsert({
            where: {
                userId_dayOfWeek_title_startTime: {
                    userId,
                    dayOfWeek: item.dayOfWeek,
                    title: item.title,
                    startTime: item.startTime,
                },
            },
            update: {
                endTime: item.endTime,
                type: item.type,
            },
            create: {
                userId,
                ...item,
            },
        })
    }
    console.log('✓ Created schedule items')

    // Create exams
    const exams = [
        { subject: 'Network Fundamentals', examDate: new Date('2024-12-01') },
        { subject: 'Machine Learning', examDate: new Date('2024-12-02') },
        { subject: 'Machine Learning', examDate: new Date('2024-12-06') },
        { subject: 'Mobile Computing', examDate: new Date('2024-12-08') },
        { subject: 'Language Skills', examDate: new Date('2024-12-13') },
    ]

    for (const exam of exams) {
        await prisma.exam.create({
            data: {
                userId,
                ...exam,
            },
        })
    }
    console.log('✓ Created exams')

    // Create learning paths
    const learningPaths = [
        { name: 'Busuu - Chinese', platform: 'Busuu', language: 'Chinese', progress: 0 },
        { name: 'Busuu - Italian', platform: 'Busuu', language: 'Italian', progress: 0 },
        { name: 'Renshuu - Japanese', platform: 'Renshuu', language: 'Japanese', progress: 0 },
        { name: 'Shinobi - Japanese Reading', platform: 'Shinobi', language: 'Japanese', progress: 0 },
        { name: 'Gaijin Mode - Speaking Practice', platform: 'Gaijin Mode', language: 'Japanese', progress: 0 },
    ]

    for (const path of learningPaths) {
        const learningPath = await prisma.learningPath.upsert({
            where: { userId_name: { userId, name: path.name } },
            update: { platform: path.platform, language: path.language },
            create: {
                userId,
                ...path,
            },
        })

        // Create initial streak record (upsert to avoid duplicates)
        await prisma.learningStreak.upsert({
            where: { userId_learningPathId: { userId, learningPathId: learningPath.id } },
            update: {},
            create: {
                userId,
                learningPathId: learningPath.id,
                currentStreak: 0,
                longestStreak: 0,
            },
        })
    }
    console.log('✓ Created learning paths')

    // Create technical courses
    const courses = [
        { name: 'Python Capstone (Coursera)', platform: 'Coursera', progress: 0 },
        { name: 'IBM Full-Stack Cloud Developer', platform: 'IBM', progress: 0 },
    ]

    for (const course of courses) {
        const technicalCourse = await prisma.technicalCourse.upsert({
            where: { userId_name: { userId, name: course.name } },
            update: { platform: course.platform },
            create: {
                userId,
                ...course,
            },
        })

        // Create initial streak record (upsert)
        await prisma.technicalCourseStreak.upsert({
            where: { userId_technicalCourseId: { userId, technicalCourseId: technicalCourse.id } },
            update: {},
            create: {
                userId,
                technicalCourseId: technicalCourse.id,
                currentStreak: 0,
                longestStreak: 0,
            },
        })
    }
    console.log('✓ Created technical courses')

    // Create translation task (upsert)
    await prisma.translationTask.upsert({
        where: { userId_name: { userId, name: 'Renshuu UI Translation (10 sentences)' } },
        update: {},
        create: {
            userId,
            name: 'Renshuu UI Translation (10 sentences)',
            targetCount: 10,
            isCompleted: false,
            currentStreak: 0,
            longestStreak: 0,
        },
    })
    console.log('✓ Created translation task')

    // Create sample todo items
    const todoItems = [
        { title: 'Review Machine Learning notes', description: 'Prepare for upcoming exam', priority: 'high' },
        { title: 'Complete Python Capstone project', description: 'Finish module 3', priority: 'medium' },
        { title: 'Practice Japanese kanji', priority: 'medium' },
        { title: 'Update resume', priority: 'low' },
    ]

    // Create sample todo items (skip if already existing - no unique constraint on title)
    const existingTodos = await prisma.todoItem.count({ where: { userId } })
    if (existingTodos === 0) {
        for (const item of todoItems) {
            await prisma.todoItem.create({
                data: {
                    userId,
                    ...item,
                },
            })
        }
        console.log('✓ Created todo items')
    } else {
        console.log('✓ Todo items already exist, skipping')
    }

    // Create global streak (upsert)
    await prisma.globalStreak.upsert({
        where: { userId },
        update: {},
        create: {
            userId,
            currentStreak: 0,
            longestStreak: 0,
        },
    })
    console.log('✓ Created global streak')

    // ============================================
    // LEARNING OS SEED DATA
    // ============================================

    // Core Goals
    const coreGoals = [
        {
            name: 'IBM Full Stack Software Developer',
            description: 'Complete the IBM Full-Stack Cloud Developer certificate on Coursera',
            category: 'Technical',
            type: 'CORE' as const,
            cognitiveLoad: 'HEAVY' as const,
            progressType: 'PERCENTAGE' as const,
            targetValue: 100,
            preferredDays: ['Monday', 'Wednesday', 'Saturday'],
            estimatedMinutes: 90,
        },
        {
            name: 'Python for Everybody – Capstone',
            description: 'Complete the Python for Everybody Capstone project on Coursera',
            category: 'Technical',
            type: 'CORE' as const,
            cognitiveLoad: 'HEAVY' as const,
            progressType: 'PERCENTAGE' as const,
            targetValue: 100,
            preferredDays: ['Tuesday', 'Thursday'],
            estimatedMinutes: 90,
        },
    ]

    for (const goal of coreGoals) {
        await prisma.goal.upsert({
            where: { userId_name: { userId, name: goal.name } },
            update: {},
            create: { userId, ...goal },
        })
    }
    console.log('✓ Created core goals')

    // Satellite Goals with SubGoals
    const satelliteGoals = [
        {
            name: 'Japanese',
            description: 'Japanese language learning through multiple platforms',
            category: 'Language',
            type: 'SATELLITE' as const,
            cognitiveLoad: 'MEDIUM' as const,
            progressType: 'COMPLETION' as const,
            preferredDays: ['Monday', 'Wednesday', 'Thursday'],
            estimatedMinutes: 60,
            subGoals: [
                { name: 'Renshuu', description: 'Vocabulary and grammar practice', order: 0 },
                { name: 'Gaijin Mode', description: 'Speaking practice', order: 1 },
                { name: 'Shinobi', description: 'Reading practice', order: 2 },
                { name: 'YouTube Listening', description: 'Listening comprehension', order: 3 },
            ],
        },
        {
            name: 'Chinese',
            description: 'Chinese language learning (Mandarin)',
            category: 'Language',
            type: 'SATELLITE' as const,
            cognitiveLoad: 'LIGHT' as const,
            progressType: 'COMPLETION' as const,
            preferredDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
            estimatedMinutes: 30,
            subGoals: [
                { name: 'Busuu', description: 'Daily lessons and vocabulary', order: 0 },
                { name: 'YouTube', description: 'Chinese content listening', order: 1 },
            ],
        },
        {
            name: 'Italian',
            description: 'Italian language learning',
            category: 'Language',
            type: 'SATELLITE' as const,
            cognitiveLoad: 'LIGHT' as const,
            progressType: 'COMPLETION' as const,
            preferredDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
            estimatedMinutes: 30,
            subGoals: [
                { name: 'Busuu', description: 'Daily lessons and vocabulary', order: 0 },
                { name: 'YouTube', description: 'Italian content listening', order: 1 },
            ],
        },
        {
            name: 'Volunteering - Renshuu Translation',
            description: 'Translate Renshuu UI from English to Arabic',
            category: 'Volunteering',
            type: 'SATELLITE' as const,
            cognitiveLoad: 'MEDIUM' as const,
            progressType: 'ARTIFACTS' as const,
            targetValue: 500, // Target: 500 sentences
            preferredDays: ['Friday'],
            estimatedMinutes: 60,
            subGoals: [], // No subgoals for this one
        },
    ]

    for (const goalData of satelliteGoals) {
        const { subGoals, ...goalFields } = goalData
        const goal = await prisma.goal.upsert({
            where: { userId_name: { userId, name: goalData.name } },
            update: {},
            create: { userId, ...goalFields },
        })

        // Create subgoals (upsert to handle duplicates)
        for (const subGoal of subGoals) {
            await prisma.subGoal.upsert({
                where: { goalId_name: { goalId: goal.id, name: subGoal.name } },
                update: { description: subGoal.description, order: subGoal.order },
                create: {
                    goalId: goal.id,
                    ...subGoal,
                },
            })
        }
    }
    console.log('✓ Created satellite goals with subgoals')

    // Default Week Template
    const weekTemplateStructure = {
        Monday: {
            primary: 'IBM Full Stack Software Developer',
            secondary: 'Japanese',
            recovery: 'Chinese',
        },
        Tuesday: {
            primary: 'Python for Everybody – Capstone',
            secondary: 'Chinese',
            recovery: 'Japanese',
        },
        Wednesday: {
            primary: 'IBM Full Stack Software Developer',
            secondary: 'Japanese',
            recovery: 'Italian',
        },
        Thursday: {
            primary: 'Python for Everybody – Capstone',
            secondary: 'Italian',
            recovery: 'Japanese',
        },
        Friday: {
            primary: 'Volunteering - Renshuu Translation',
            secondary: null,
            recovery: 'Weekly Review',
        },
        Saturday: {
            primary: 'IBM Full Stack Software Developer',
            secondary: null,
            recovery: 'Afternoon Off',
        },
        Sunday: {
            primary: null,
            secondary: null,
            recovery: 'Weekly Planning',
        },
    }

    await prisma.weekTemplate.upsert({
        where: { userId_name: { userId, name: 'Default' } },
        update: { structure: weekTemplateStructure },
        create: {
            userId,
            name: 'Default',
            isActive: true,
            structure: weekTemplateStructure,
        },
    })
    console.log('✓ Created default week template')

    console.log('🎉 Database seeded successfully!')
}

main()
    .catch((e) => {
        console.error('Error seeding database:', e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
