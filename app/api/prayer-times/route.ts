import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { fetchPrayerTimes, shouldRefreshPrayerTimes } from '@/lib/prayer-api'
import { startOfDay } from 'date-fns'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const userId = searchParams.get('userId') || 'default-user'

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
            const times = await fetchPrayerTimes()

            prayerTime = await prisma.prayerTime.upsert({
                where: {
                    userId_date: {
                        userId,
                        date: today,
                    },
                },
                update: {
                    fajr: times.fajr,
                    dhuhr: times.dhuhr,
                    asr: times.asr,
                    maghrib: times.maghrib,
                    isha: times.isha,
                    updatedAt: new Date(),
                },
                create: {
                    userId,
                    date: today,
                    fajr: times.fajr,
                    dhuhr: times.dhuhr,
                    asr: times.asr,
                    maghrib: times.maghrib,
                    isha: times.isha,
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
        const searchParams = request.nextUrl.searchParams
        const userId = searchParams.get('userId') || 'default-user'

        const today = startOfDay(new Date())

        // Force refresh prayer times
        const times = await fetchPrayerTimes()

        const prayerTime = await prisma.prayerTime.upsert({
            where: {
                userId_date: {
                    userId,
                    date: today,
                },
            },
            update: {
                fajr: times.fajr,
                dhuhr: times.dhuhr,
                asr: times.asr,
                maghrib: times.maghrib,
                isha: times.isha,
                updatedAt: new Date(),
            },
            create: {
                userId,
                date: today,
                fajr: times.fajr,
                dhuhr: times.dhuhr,
                asr: times.asr,
                maghrib: times.maghrib,
                isha: times.isha,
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
