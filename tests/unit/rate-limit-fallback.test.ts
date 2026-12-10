import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mockUpstashLimit = vi.hoisted(() => vi.fn())

vi.mock('@upstash/redis', () => ({
    Redis: class Redis {},
}))

vi.mock('@upstash/ratelimit', () => ({
    Ratelimit: class Ratelimit {
        static slidingWindow = vi.fn(() => 'sliding-window')
        limit = mockUpstashLimit
    },
}))

describe('rate limit Upstash fallback', () => {
    beforeEach(() => {
        vi.resetModules()
        vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example')
        vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'test-token')
        mockUpstashLimit.mockReset()
    })

    afterEach(() => {
        vi.unstubAllEnvs()
    })

    it('uses the in-memory limiter when Upstash DNS lookup fails', async () => {
        const dnsError = Object.assign(new Error('getaddrinfo ENOTFOUND'), { code: 'ENOTFOUND' })
        mockUpstashLimit.mockRejectedValueOnce(Object.assign(new TypeError('fetch failed'), { cause: dnsError }))

        const { checkRateLimit, getRateLimitInfo } = await import('@/lib/rateLimit')

        await expect(checkRateLimit('login:test', 1, 60_000)).resolves.toBe(true)
        await expect(checkRateLimit('login:test', 1, 60_000)).resolves.toBe(false)

        const info = await getRateLimitInfo('login:test', 1, 60_000)
        expect(info.remaining).toBe(0)
        expect(info.headers['X-RateLimit-Limit']).toBe('1')
        expect(mockUpstashLimit).toHaveBeenCalledTimes(1)
    })

    it('continues using Upstash when the service is available', async () => {
        mockUpstashLimit.mockResolvedValueOnce({ success: true })
        const { checkRateLimit } = await import('@/lib/rateLimit')

        await expect(checkRateLimit('login:test', 5, 60_000)).resolves.toBe(true)
        expect(mockUpstashLimit).toHaveBeenCalledTimes(1)
    })

    it('returns in-memory rate-limit headers when Upstash fails during an info lookup', async () => {
        mockUpstashLimit.mockRejectedValueOnce(new TypeError('fetch failed'))
        const { getRateLimitInfo } = await import('@/lib/rateLimit')

        const info = await getRateLimitInfo('login:info', 5, 60_000)

        expect(info.remaining).toBe(5)
        expect(info.headers['X-RateLimit-Limit']).toBe('5')
        expect(mockUpstashLimit).toHaveBeenCalledTimes(1)
    })
})
