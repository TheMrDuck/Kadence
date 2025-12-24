import axios from 'axios'

export interface PrayerTimesResponse {
    fajr: string
    dhuhr: string
    asr: string
    maghrib: string
    isha: string
}

/**
 * Fetch prayer times from AlAdhan API
 */
export async function fetchPrayerTimes(
    city: string = process.env.PRAYER_TIMES_CITY || 'Cairo',
    country: string = process.env.PRAYER_TIMES_COUNTRY || 'Egypt',
    method: string = process.env.PRAYER_TIMES_METHOD || '5'
): Promise<PrayerTimesResponse> {
    try {
        const apiUrl = process.env.ALADHAN_API_URL || 'https://api.aladhan.com/v1'
        const response = await axios.get(`${apiUrl}/timingsByCity`, {
            params: {
                city,
                country,
                method,
            },
        })

        const timings = response.data.data.timings

        return {
            fajr: timings.Fajr,
            dhuhr: timings.Dhuhr,
            asr: timings.Asr,
            maghrib: timings.Maghrib,
            isha: timings.Isha,
        }
    } catch (error) {
        console.error('Error fetching prayer times:', error)
        throw new Error('Failed to fetch prayer times from AlAdhan API')
    }
}

/**
 * Check if prayer times need to be refreshed (once per day)
 */
export function shouldRefreshPrayerTimes(lastUpdated: Date | null): boolean {
    if (!lastUpdated) return true

    const now = new Date()
    const lastUpdate = new Date(lastUpdated)

    // Refresh if it's a different day
    return (
        now.getDate() !== lastUpdate.getDate() ||
        now.getMonth() !== lastUpdate.getMonth() ||
        now.getFullYear() !== lastUpdate.getFullYear()
    )
}
