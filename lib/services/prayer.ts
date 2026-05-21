import { prisma } from '@/lib/prisma'
import { startOfDay } from 'date-fns'
import { fetchPrayerTimes, shouldRefreshPrayerTimes } from '@/lib/prayer-api'

// System-wide prayer times (not user-specific)
const GLOBAL_USER_ID = 'system-prayer-times'

/**
 * Get prayer times for today (with caching)
 * Works without authentication - fetches for the location configured in env
 */
export async function getPrayerTimes() {
    try {
        const today = startOfDay(new Date())

        let prayerTime = await prisma.prayerTime.findUnique({
            where: {
                userId_date: { userId: GLOBAL_USER_ID, date: today },
            },
        })

        // Refresh from API if needed
        if (!prayerTime || shouldRefreshPrayerTimes(prayerTime.updatedAt)) {
            const result = await fetchPrayerTimes()
            if (!result.success || !result.prayerTimes) {
                if (!prayerTime) return null
                return {
                    fajr: prayerTime.fajr,
                    dhuhr: prayerTime.dhuhr,
                    asr: prayerTime.asr,
                    maghrib: prayerTime.maghrib,
                    isha: prayerTime.isha,
                    lastUpdated: prayerTime.updatedAt,
                }
            }
            const times = result.prayerTimes

            // Ensure the system user exists before upserting prayer times
            await prisma.user.upsert({
                where: { id: GLOBAL_USER_ID },
                update: {},
                create: {
                    id: GLOBAL_USER_ID,
                    email: 'system-prayer-times@system.local',
                    name: 'System Prayer Times User',
                },
            })

            prayerTime = await prisma.prayerTime.upsert({
                where: {
                    userId_date: { userId: GLOBAL_USER_ID, date: today },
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
                    userId: GLOBAL_USER_ID,
                    date: today,
                    fajr: times.Fajr,
                    dhuhr: times.Dhuhr,
                    asr: times.Asr,
                    maghrib: times.Maghrib,
                    isha: times.Isha,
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
