import axios from 'axios'

export interface PrayerTimes {
    Fajr: string
    Sunrise: string
    Dhuhr: string
    Asr: string
    Maghrib: string
    Isha: string
}

export interface PrayerTimesResult {
    success: boolean
    prayerTimes?: PrayerTimes
    error?: string
}

export async function fetchPrayerTimes(
    city: string = process.env.PRAYER_TIMES_CITY || 'Cairo',
    country: string = process.env.PRAYER_TIMES_COUNTRY || 'Egypt',
    method: string = process.env.PRAYER_TIMES_METHOD || '5',
    date?: string
): Promise<PrayerTimesResult> {
    try {
        if (!city || city.trim() === '') {
            return {
                success: false,
                error: 'City name is required'
            }
        }

        if (!country || country.trim() === '') {
            return {
                success: false,
                error: 'Country name is required'
            }
        }

        if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return {
                success: false,
                error: 'Invalid date format. Use YYYY-MM-DD'
            }
        }

        const apiUrl = process.env.ALADHAN_API_URL || 'https://api.aladhan.com/v1'
        const params: any = {
            city: city.trim(),
            country: country.trim(),
            method: parseInt(method) || 5
        }

        if (date) params.date = date

        const response = await axios.get(`${apiUrl}/timingsByCity`, {
            params,
            timeout: 10000
        })

        if (!response.data || !response.data.data) {
            return {
                success: false,
                error: 'Invalid API response'
            }
        }

        const timings = response.data.data.timings
        return {
            success: true,
            prayerTimes: {
                Fajr: timings.Fajr,
                Sunrise: timings.Sunrise,
                Dhuhr: timings.Dhuhr,
                Asr: timings.Asr,
                Maghrib: timings.Maghrib,
                Isha: timings.Isha
            }
        }
    } catch (error: any) {
        console.error('Error fetching prayer times:', error)

        if (error.response) {
            const status = error.response.status
            if (status === 404) {
                return {
                    success: false,
                    error: 'Prayer times not found for this location'
                }
            } else if (status === 500) {
                return {
                    success: false,
                    error: 'Server error. Please try again later.'
                }
            }
        } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            return {
                success: false,
                error: 'Request timeout. Please check your connection.'
            }
        }

        return {
            success: false,
            error: 'Failed to fetch prayer times. Please try again later.'
        }
    }
}

export function validatePrayerTime(time: string): boolean {
    if (!time || !time.trim()) return false
    const match = time.trim().match(/^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/)
    return match !== null
}

export function shouldRefreshPrayerTimes(updatedAt: Date | null): boolean {
    if (!updatedAt) return true
    const now = new Date()
    const hoursSinceUpdate = (now.getTime() - updatedAt.getTime()) / (1000 * 60 * 60)
    return hoursSinceUpdate >= 24
}
