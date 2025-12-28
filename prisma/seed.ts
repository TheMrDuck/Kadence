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
        const learningPath = await prisma.learningPath.create({
            data: {
                userId,
                ...path,
            },
        })

        // Create initial streak record
        await prisma.learningStreak.create({
            data: {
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
        const technicalCourse = await prisma.technicalCourse.create({
            data: {
                userId,
                ...course,
            },
        })

        // Create initial streak record
        await prisma.technicalCourseStreak.create({
            data: {
                userId,
                technicalCourseId: technicalCourse.id,
                currentStreak: 0,
                longestStreak: 0,
            },
        })
    }
    console.log('✓ Created technical courses')

    // Create translation task
    await prisma.translationTask.create({
        data: {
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

    for (const item of todoItems) {
        await prisma.todoItem.create({
            data: {
                userId,
                ...item,
            },
        })
    }
    console.log('✓ Created todo items')

    // Create global streak
    await prisma.globalStreak.create({
        data: {
            userId,
            currentStreak: 0,
            longestStreak: 0,
        },
    })
    console.log('✓ Created global streak')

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
