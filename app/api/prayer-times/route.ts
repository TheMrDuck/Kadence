import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { fetchPrayerTimes, shouldRefreshPrayerTimes } from '@/lib/prayer-api'
import { getUserIdFromCookies } from '@/lib/auth'
import { startOfDay } from 'date-fns'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        // Get authenticated user from JWT token
        const { userId, authenticated } = await getUserIdFromCookies()
        
        if (!authenticated || !userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 401 }
            )
        }

        const today = startOfDay(new Date())

        // Check if we have cached prayer times for today
        let prayerTime = await prisma.prayerTime.findUnique({
            where: {
                userId_date: {
                    userId,
                    date: today,
                },
            },
        })

        // If no cached data or needs refresh, fetch from API
        if (!prayerTime || shouldRefreshPrayerTimes(prayerTime.updatedAt)) {
            const result = await fetchPrayerTimes()
            if (!result.success || !result.prayerTimes) {
                return NextResponse.json(
                    { success: false, error: result.error || 'Failed to fetch prayer times' },
                    { status: 500 }
                )
            }
            const times = result.prayerTimes

            prayerTime = await prisma.prayerTime.upsert({
                where: {
                    userId_date: {
                        userId,
                        date: today,
                    },
                },
                update: {
                    fajr: times.Fajr,
                    dhuhr: times.Dhuhr,
                    asr: times.Asr,
                    maghrib: times.Maghrib,
                    isha: times.Isha,
                    updatedAt: new Date(),
                },
                create: {
                    userId,
                    date: today,
                    fajr: times.Fajr,
                    dhuhr: times.Dhuhr,
                    asr: times.Asr,
                    maghrib: times.Maghrib,
                    isha: times.Isha,
                },
            })
        }

        return NextResponse.json({
            success: true,
            data: {
                fajr: prayerTime.fajr,
                dhuhr: prayerTime.dhuhr,
                asr: prayerTime.asr,
                maghrib: prayerTime.maghrib,
                isha: prayerTime.isha,
                lastUpdated: prayerTime.updatedAt,
            },
        })
    } catch (error) {
        console.error('Error fetching prayer times:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch prayer times',
            },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        // Get authenticated user from JWT token
        const { userId, authenticated } = await getUserIdFromCookies()
        
        if (!authenticated || !userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 401 }
            )
        }

        const today = startOfDay(new Date())

        // Force refresh prayer times
        const result = await fetchPrayerTimes()
        if (!result.success || !result.prayerTimes) {
            return NextResponse.json(
                { success: false, error: result.error || 'Failed to fetch prayer times' },
                { status: 500 }
            )
        }
        const times = result.prayerTimes

        const prayerTime = await prisma.prayerTime.upsert({
            where: {
                userId_date: {
                    userId,
                    date: today,
                },
            },
            update: {
                fajr: times.Fajr,
                dhuhr: times.Dhuhr,
                asr: times.Asr,
                maghrib: times.Maghrib,
                isha: times.Isha,
                updatedAt: new Date(),
            },
            create: {
                userId,
                date: today,
                fajr: times.Fajr,
                dhuhr: times.Dhuhr,
                asr: times.Asr,
                maghrib: times.Maghrib,
                isha: times.Isha,
            },
        })

        return NextResponse.json({
            success: true,
            data: {
                fajr: prayerTime.fajr,
                dhuhr: prayerTime.dhuhr,
                asr: prayerTime.asr,
                maghrib: prayerTime.maghrib,
                isha: prayerTime.isha,
                lastUpdated: prayerTime.updatedAt,
            },
        })
    } catch (error) {
        console.error('Error refreshing prayer times:', error)
        return NextResponse.json(
            {
                success: false,
                error: 'Failed to refresh prayer times',
            },
            { status: 500 }
        )
    }
}
