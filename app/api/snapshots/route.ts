import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// GET /api/snapshots - List all snapshots for user
export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        
        const snapshots = await prisma.snapshot.findMany({
            where: { userId },
            select: {
                id: true,
                label: true,
                createdAt: true,
                goals: true,
                subGoals: true,
                learningPaths: true,
                technicalCourses: true,
                globalStreak: true,
            },
            orderBy: { createdAt: 'desc' },
        })

        return NextResponse.json({
            success: true,
            data: snapshots.map((s: { id: string; label: string | null; createdAt: Date; goals: unknown }) => ({
                id: s.id,
                label: s.label,
                createdAt: s.createdAt,
                hasGoals: Array.isArray(s.goals) && (s.goals as unknown[]).length > 0,
            }))
        })
    } catch (error) {
        console.error('Error fetching snapshots:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to fetch snapshots' },
            { status: 500 }
        )
    }
}

// POST /api/snapshots - Create a new snapshot
export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { action, snapshotId, label } = body

        if (action === 'save') {
            // Capture current state
            const [goals, subGoals, learningPaths, technicalCourses, globalStreak, learningStreaks, techCourseStreaks] = await Promise.all([
                prisma.goal.findMany({ where: { userId } }),
                prisma.subGoal.findMany({ where: { goal: { userId } } }),
                prisma.learningPath.findMany({ where: { userId } }),
                prisma.technicalCourse.findMany({ where: { userId } }),
                prisma.globalStreak.findMany({ where: { userId } }),
                prisma.learningStreak.findMany({ where: { learningPath: { userId } } }),
                prisma.technicalCourseStreak.findMany({ where: { technicalCourse: { userId } } }),
            ])

            const snapshot = await prisma.snapshot.create({
                data: {
                    userId,
                    label: label || `Snapshot ${new Date().toLocaleDateString()}`,
                    goals: JSON.stringify(goals),
                    subGoals: JSON.stringify(subGoals),
                    learningPaths: JSON.stringify(learningPaths),
                    technicalCourses: JSON.stringify(technicalCourses),
                    globalStreak: JSON.stringify({ streaks: globalStreak, learningStreaks, techCourseStreaks }),
                }
            })

            return NextResponse.json({
                success: true,
                data: { id: snapshot.id, message: 'Snapshot saved successfully' }
            })
        }

        if (action === 'restore' && snapshotId) {
            // Load snapshot
            const snapshot = await prisma.snapshot.findUnique({
                where: { id: snapshotId }
            })

            if (!snapshot || snapshot.userId !== userId) {
                return NextResponse.json(
                    { success: false, error: 'Snapshot not found' },
                    { status: 404 }
                )
            }

            // Parse saved data
            const savedGoals = JSON.parse(snapshot.goals as string)
            const savedSubGoals = JSON.parse(snapshot.subGoals as string)
            const savedLearningPaths = JSON.parse(snapshot.learningPaths as string)
            const savedTechnicalCourses = JSON.parse(snapshot.technicalCourses as string)

            // Delete current data
            await Promise.all([
                prisma.subGoal.deleteMany({ where: { goal: { userId } } }),
                prisma.goal.deleteMany({ where: { userId } }),
                prisma.learningPath.deleteMany({ where: { userId } }),
                prisma.technicalCourse.deleteMany({ where: { userId } }),
                prisma.learningStreak.deleteMany({ where: { learningPath: { userId } } }),
                prisma.technicalCourseStreak.deleteMany({ where: { technicalCourse: { userId } } }),
            ])

            // Restore goals
            for (const goal of savedGoals) {
                const { id, userId: _, ...goalData } = goal
                await prisma.goal.create({
                    data: {
                        ...goalData,
                        userId,
                    }
                })
            }

            // Restore subgoals
            for (const subGoal of savedSubGoals) {
                const { id, goalId: _, ...subGoalData } = subGoal
                // Find matching goal by name
                const matchingGoal = savedGoals.find((g: { name: string }) => g.name === subGoalData.name)
                if (matchingGoal) {
                    await prisma.subGoal.create({
                        data: {
                            ...subGoalData,
                            goalId: matchingGoal.id,
                            userId,
                        }
                    })
                }
            }

            // Restore learning paths
            for (const lp of savedLearningPaths) {
                const { id, userId: _, ...lpData } = lp
                await prisma.learningPath.create({
                    data: { ...lpData, userId }
                })
            }

            // Restore technical courses
            for (const tc of savedTechnicalCourses) {
                const { id, userId: _, ...tcData } = tc
                await prisma.technicalCourse.create({
                    data: { ...tcData, userId }
                })
            }

            return NextResponse.json({
                success: true,
                message: 'Snapshot restored successfully'
            })
        }

        return NextResponse.json(
            { success: false, error: 'Invalid action' },
            { status: 400 }
        )
    } catch (error) {
        console.error('Error processing snapshot:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to process snapshot' },
            { status: 500 }
        )
    }
}

// DELETE /api/snapshots - Delete a snapshot
export async function DELETE(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const { searchParams } = new URL(request.url)
        const snapshotId = searchParams.get('id')

        if (!snapshotId) {
            return NextResponse.json(
                { success: false, error: 'Snapshot ID required' },
                { status: 400 }
            )
        }

        // Verify ownership
        const snapshot = await prisma.snapshot.findUnique({
            where: { id: snapshotId }
        })

        if (!snapshot || snapshot.userId !== userId) {
            return NextResponse.json(
                { success: false, error: 'Snapshot not found' },
                { status: 404 }
            )
        }

        await prisma.snapshot.delete({
            where: { id: snapshotId }
        })

        return NextResponse.json({
            success: true,
            message: 'Snapshot deleted'
        })
    } catch (error) {
        console.error('Error deleting snapshot:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to delete snapshot' },
            { status: 500 }
        )
    }
}
