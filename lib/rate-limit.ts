import { NextRequest, NextResponse } from 'next/server'

// Simple in-memory rate limiter
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

const RATE_LIMIT_WINDOW_MS = 60 * 1000 // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 60 // 60 requests per minute

/**
 * Rate limiting middleware
 * Returns null if allowed, or a NextResponse if rate limited
 */
export function checkRateLimit(request: NextRequest): NextResponse | null {
    const forwardedFor = request.headers.get('x-forwarded-for')
    const ip = forwardedFor?.split(',')[0]?.trim() ||
        request.headers.get('x-real-ip') ||
        'unknown'

    const now = Date.now()
    const userLimit = rateLimitMap.get(ip)

    if (!userLimit || now > userLimit.resetTime) {
        // Reset or initialize
        rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS })
        return null
    }

    if (userLimit.count >= RATE_LIMIT_MAX_REQUESTS) {
        const retryAfter = Math.ceil((userLimit.resetTime - now) / 1000)
        return NextResponse.json(
            {
                success: false,
                error: 'Rate limit exceeded. Please slow down.',
                retryAfter
            },
            {
                status: 429,
                headers: {
                    'Retry-After': retryAfter.toString(),
                    'X-RateLimit-Limit': RATE_LIMIT_MAX_REQUESTS.toString(),
                    'X-RateLimit-Remaining': '0',
                    'X-RateLimit-Reset': userLimit.resetTime.toString(),
                }
            }
        )
    }

    // Increment count
    userLimit.count++
    return null
}

/**
 * Add rate limit headers to response
 */
export function addRateLimitHeaders(response: NextResponse, ip: string): NextResponse {
    const userLimit = rateLimitMap.get(ip)
    if (userLimit) {
        response.headers.set('X-RateLimit-Limit', RATE_LIMIT_MAX_REQUESTS.toString())
        response.headers.set('X-RateLimit-Remaining', Math.max(0, RATE_LIMIT_MAX_REQUESTS - userLimit.count).toString())
        response.headers.set('X-RateLimit-Reset', userLimit.resetTime.toString())
    }
    return response
}

// Clean up old entries periodically (every 5 minutes)
setInterval(() => {
    const now = Date.now()
    for (const [ip, limit] of rateLimitMap.entries()) {
        if (now > limit.resetTime) {
            rateLimitMap.delete(ip)
        }
    }
}, 5 * 60 * 1000)
