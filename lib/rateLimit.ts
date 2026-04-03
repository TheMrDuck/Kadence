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

// DDoS protection: Track requests by IP in the last minute
const ipRequestCounts = new LRUCache<string, number>({
    max: 5000,
    ttl: 1000 * 60, // 1 minute window
})

// Track total requests across all IPs for global rate limiting
let globalRequestCount = 0
let globalWindowStart = Date.now()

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
 * Check for DDoS attack patterns
 * @param ip - Client IP address
 * @returns true if suspicious activity detected
 */
export function detectDDoS(ip: string): boolean {
    const now = Date.now()
    
    // Reset global counter every minute
    if (now - globalWindowStart > 60000) {
        globalRequestCount = 0
        globalWindowStart = now
    }
    
    // Increment global counter
    globalRequestCount++
    
    // Check if global requests exceed threshold (100 requests per second = 6000 per minute)
    if (globalRequestCount > 6000) {
        console.error('DDoS protection: Global rate limit exceeded')
        return true
    }
    
    // Track per-IP request count
    const ipCount = (ipRequestCounts.get(ip) || 0) + 1
    ipRequestCounts.set(ip, ipCount)
    
    // Block IP if making more than 60 requests per minute
    if (ipCount > 60) {
        console.error(`DDoS protection: IP ${ip} exceeded rate limit`)
        return true
    }
    
    return false
}

/**
 * Get client IP from request headers
 */
export function getClientIP(request: Headers): string {
    return (
        request.get('x-forwarded-for')?.split(',')[0] ||
        request.get('x-real-ip') ||
        request.get('cf-connecting-ip') ||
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
