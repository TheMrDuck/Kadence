import { prisma } from '@/lib/prisma'
import { startOfDay } from 'date-fns'
import { fetchPrayerTimes, shouldRefreshPrayerTimes } from '@/lib/prayer-api'

/**
 * Get prayer times for today (with caching)
 */
export async function getPrayerTimes(userId: string = 'default-user') {
    try {
        const today = startOfDay(new Date())

        let prayerTime = await prisma.prayerTime.findUnique({
            where: {
                userId_date: { userId, date: today },
            },
        })

        // Refresh from API if needed
        if (!prayerTime || shouldRefreshPrayerTimes(prayerTime.updatedAt)) {
            const times = await fetchPrayerTimes()

            prayerTime = await prisma.prayerTime.upsert({
                where: {
                    userId_date: { userId, date: today },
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

        return {
            fajr: prayerTime.fajr,
            dhuhr: prayerTime.dhuhr,
            asr: prayerTime.asr,
            maghrib: prayerTime.maghrib,
            isha: prayerTime.isha,
            lastUpdated: prayerTime.updatedAt,
        }
    } catch (error) {
        console.error('Error fetching prayer times:', error)
        return null
    }
}
