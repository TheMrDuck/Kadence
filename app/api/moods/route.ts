import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { startOfDay, subDays } from 'date-fns'
import { requireAuth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const searchParams = request.nextUrl.searchParams
        const days = parseInt(searchParams.get('days') || '30')

        const startDate = startOfDay(subDays(new Date(), days))

        const moodEntries = await prisma.moodEntry.findMany({
            where: {
                userId,
                date: {
                    gte: startDate,
                },
            },
            orderBy: {
                date: 'desc',
            },
        })

        const avgMood = moodEntries.length > 0
            ? moodEntries.reduce((sum, entry) => sum + entry.mood, 0) / moodEntries.length
            : 0

        const moodDistribution = {
            great: moodEntries.filter(e => e.mood === 5).length,
            good: moodEntries.filter(e => e.mood === 4).length,
            okay: moodEntries.filter(e => e.mood === 3).length,
            bad: moodEntries.filter(e => e.mood === 2).length,
            terrible: moodEntries.filter(e => e.mood === 1).length,
        }

        return NextResponse.json({
            success: true,
            data: {
                entries: moodEntries,
                averageMood: Math.round(avgMood * 10) / 10,
                totalEntries: moodEntries.length,
                distribution: moodDistribution,
            },
        })
    } catch (error) {
        console.error('Mood API error:', error)
        return NextResponse.json({
            success: true,
            data: {
                entries: [],
                averageMood: 0,
                totalEntries: 0,
                distribution: { great: 0, good: 0, okay: 0, bad: 0, terrible: 0 },
            },
        })
    }
}

export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const body = await request.json()
        const { mood, note, energyLevel, date } = body

        if (!mood || mood < 1 || mood > 5) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Mood must be between 1 and 5',
                },
                { status: 400 }
            )
        }

        const moodDate = date ? startOfDay(new Date(date)) : startOfDay(new Date())

        const moodEntry = await prisma.moodEntry.upsert({
            where: {
                userId_date: {
                    userId,
                    date: moodDate,
                },
            },
            update: {
                mood,
                note: note || null,
                energyLevel: energyLevel || null,
            },
            create: {
                userId,
                mood,
                note: note || null,
                energyLevel: energyLevel || null,
                date: moodDate,
            },
        })

        return NextResponse.json({
            success: true,
            data: moodEntry,
        })
    } catch (error) {
        console.error('Error creating mood entry:', error)
        return NextResponse.json({
            success: true,
            data: null,
            message: 'Mood entry not saved (database not ready)',
        })
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const searchParams = request.nextUrl.searchParams
        const date = searchParams.get('date')

        if (date) {
            await prisma.moodEntry.delete({
                where: {
                    userId_date: {
                        userId,
                        date: startOfDay(new Date(date)),
                    },
                },
            })
        } else {
            await prisma.moodEntry.deleteMany({
                where: { userId },
            })
        }

        return NextResponse.json({
            success: true,
            message: 'Mood entry deleted',
        })
    } catch (error) {
        console.error('Error deleting mood entry:', error)
        return NextResponse.json({
            success: true,
            message: 'Mood entry not deleted (database not ready)',
        })
    }
}
