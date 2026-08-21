/**
 * Rate Limiting Utility
 * Uses Upstash Redis when configured, falls back to in-memory
 */

import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import { LRUCache } from 'lru-cache'

// --- Upstash Redis (persistent, works across serverless instances) ---
const redisUrl = process.env.UPSTASH_REDIS_REST_URL
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN

let upstashLimiter: Ratelimit | null = null

if (redisUrl && redisToken) {
    const redis = new Redis({ url: redisUrl, token: redisToken })

    upstashLimiter = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(5, '15 m'), // 5 requests per 15 minutes
        analytics: true,
        prefix: 'kadence:ratelimit',
    })
}

// --- In-memory fallback (for local dev or if Redis is down) ---
const memLimiter = new LRUCache<string, number[]>({
    max: 1000,
    ttl: 1000 * 60 * 30,
})

// DDoS protection: Track requests by IP in sliding windows
const ipRequestCounts = new LRUCache<string, number[]>({
    max: 10000,
    ttl: 1000 * 60 * 5,
})

// Global request counter with sliding window
const globalRequests = new LRUCache<string, number>({
    max: 1,
    ttl: 1000 * 60,
})

/**
 * Check if request should be rate limited
 * Uses Upstash Redis if configured, otherwise falls back to in-memory
 */
export async function checkRateLimit(
    key: string,
    maxAttempts = 5,
    windowMs = 15 * 60 * 1000
): Promise<boolean> {
    // Use Upstash if available
    if (upstashLimiter) {
        const { success } = await upstashLimiter.limit(key)
        return success
    }

    // Fallback: in-memory
    const now = Date.now()
    const attempts = memLimiter.get(key) || []
    const recentAttempts = attempts.filter((time) => now - time < windowMs)

    if (recentAttempts.length >= maxAttempts) {
        return false
    }

    recentAttempts.push(now)
    memLimiter.set(key, recentAttempts)
    return true
}

/**
 * Get rate limit info for response headers
 */
export async function getRateLimitInfo(
    key: string,
    maxAttempts = 5,
    windowMs = 15 * 60 * 1000
): Promise<{
    remaining: number
    retryAfter: number
    headers: Record<string, string>
}> {
    // Use Upstash if available
    if (upstashLimiter) {
        const { success, limit, remaining, reset } = await upstashLimiter.limit(key)
        const retryAfter = success ? 0 : Math.ceil((reset - Date.now()) / 1000)
        return {
            remaining,
            retryAfter,
            headers: {
                'X-RateLimit-Limit': limit.toString(),
                'X-RateLimit-Remaining': remaining.toString(),
                'X-RateLimit-Reset': reset.toString(),
                ...(!success && { 'Retry-After': retryAfter.toString() }),
            },
        }
    }

    // Fallback: in-memory
    const now = Date.now()
    const attempts = memLimiter.get(key) || []
    const recentAttempts = attempts.filter((time) => now - time < windowMs)
    const remaining = Math.max(0, maxAttempts - recentAttempts.length)
    const oldestAttempt = recentAttempts[0]
    const retryAfter = oldestAttempt ? Math.ceil((oldestAttempt + windowMs - now) / 1000) : 0

    return {
        remaining,
        retryAfter,
        headers: {
            'X-RateLimit-Limit': maxAttempts.toString(),
            'X-RateLimit-Remaining': remaining.toString(),
            'X-RateLimit-Reset': (now + retryAfter * 1000).toString(),
            ...(remaining === 0 && { 'Retry-After': retryAfter.toString() }),
        },
    }
}

/**
 * Check for DDoS attack patterns (middleware-level)
 */
export function detectDDoS(ip: string): boolean {
    const now = Date.now()

    const ipTimestamps = ipRequestCounts.get(ip) || []
    const recentIp = ipTimestamps.filter((t) => now - t < 60_000)
    recentIp.push(now)
    ipRequestCounts.set(ip, recentIp)

    if (recentIp.length > 300) {
        console.warn(`[DDoS] IP ${ip} blocked: ${recentIp.length} requests in 60s`)
        return true
    }

    const globalCount = (globalRequests.get('global') || 0) + 1
    globalRequests.set('global', globalCount)

    if (globalCount > 10000) {
        console.error(`[DDoS] Global block: ${globalCount} requests in 60s`)
        return true
    }

    return false
}

/**
 * Get client IP from request headers
 */
export function getClientIP(headers: Headers): string {
    return (
        headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        headers.get('x-real-ip') ||
        headers.get('cf-connecting-ip') ||
        'unknown'
    )
}

/**
 * Clear rate limit entries (for testing or admin functions)
 */
export function clearRateLimit(key?: string): void {
    if (key) {
        memLimiter.delete(key)
    } else {
        memLimiter.clear()
    }
}
