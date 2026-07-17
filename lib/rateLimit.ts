/**
 * Rate Limiting Utility
 * Prevents brute-force attacks on sensitive endpoints
 */

import { LRUCache } from 'lru-cache'

// In-memory store for rate limit tracking
const limiter = new LRUCache<string, number[]>({
    max: 1000,
    ttl: 1000 * 60 * 30, // Keep entries for 30 minutes
})

// DDoS protection: Track requests by IP in sliding windows
const ipRequestCounts = new LRUCache<string, number[]>({
    max: 10000,
    ttl: 1000 * 60 * 5, // 5 minute window
})

// Global request counter with sliding window
const globalRequests = new LRUCache<string, number>({
    max: 1,
    ttl: 1000 * 60, // 1 minute
})

/**
 * Check if request should be rate limited
 * @param key - Identifier (email, IP, etc.)
 * @param maxAttempts - Max attempts allowed
 * @param windowMs - Time window in milliseconds
 * @returns true if request is allowed, false if rate limited
 */
export function checkRateLimit(key: string, maxAttempts = 5, windowMs = 15 * 60 * 1000): boolean {
    const now = Date.now()
    const attempts = limiter.get(key) || []

    // Remove attempts outside the window
    const recentAttempts = attempts.filter((time) => now - time < windowMs)

    if (recentAttempts.length >= maxAttempts) {
        return false // Rate limit exceeded
    }

    recentAttempts.push(now)
    limiter.set(key, recentAttempts)
    return true
}

/**
 * Get rate limit info for response headers
 */
export function getRateLimitInfo(
    key: string,
    maxAttempts = 5,
    windowMs = 15 * 60 * 1000
): {
    remaining: number
    retryAfter: number
    headers: Record<string, string>
} {
    const now = Date.now()
    const attempts = limiter.get(key) || []

    const recentAttempts = attempts.filter((time) => now - time < windowMs)
    const remaining = Math.max(0, maxAttempts - recentAttempts.length)

    // Calculate seconds until oldest attempt expires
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
 * @param ip - Client IP address
 * @returns true if suspicious activity detected
 */
export function detectDDoS(ip: string): boolean {
    const now = Date.now()

    // --- Per-IP: max 300 requests per 60s sliding window ---
    const ipTimestamps = ipRequestCounts.get(ip) || []
    const recentIp = ipTimestamps.filter((t) => now - t < 60_000)
    recentIp.push(now)
    ipRequestCounts.set(ip, recentIp)

    if (recentIp.length > 300) {
        console.warn(`[DDoS] IP ${ip} blocked: ${recentIp.length} requests in 60s`)
        return true
    }

    // --- Global: max 10000 requests per 60s across all IPs ---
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
        limiter.delete(key)
    } else {
        limiter.clear()
    }
}
