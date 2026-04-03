import { NextRequest, NextResponse } from 'next/server'
import { createJWT } from '@/lib/auth'
import { getUserOrCreate } from '@/lib/services/users'
import { checkRateLimit, getRateLimitInfo } from '@/lib/rateLimit'

const ACCESS_PIN = process.env.ACCESS_PIN
if (!ACCESS_PIN) {
    throw new Error('ACCESS_PIN environment variable is required')
}

export async function POST(req: NextRequest) {
    try {
        const { pin, email, name } = await req.json()

        // Email is now REQUIRED for user identification
        if (!email || email.trim() === '') {
            return NextResponse.json(
                { success: false, message: 'Email is required' },
                { status: 400 }
            )
        }

        // Validate email format
        const userEmail = email.trim().toLowerCase()
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(userEmail)) {
            return NextResponse.json(
                { success: false, message: 'Invalid email format' },
                { status: 400 }
            )
        }

        // Rate limit by email + IP to prevent brute-force
        const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
        const rateLimitKey = `login:${userEmail}:${ip}`

        // Allow 5 attempts per 15 minutes
        if (!checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000)) {
            const { remaining, retryAfter, headers } = getRateLimitInfo(rateLimitKey, 5, 15 * 60 * 1000)
            
            return NextResponse.json(
                {
                    success: false,
                    message: 'Too many login attempts. Please try again later.',
                },
                {
                    status: 429,
                    headers,
                }
            )
        }

        if (pin !== ACCESS_PIN) {
            return NextResponse.json(
                { success: false, message: 'Incorrect PIN' },
                { status: 401 }
            )
        }

        const userName = name?.trim() || 'User'

        // Get or create user
        const user = await getUserOrCreate(userEmail, userName)

        // Create JWT with user data
        const token = await createJWT({
            userId: user.id,
            email: user.email,
            name: user.name || 'Anonymous',
            authenticated: true,
        })

        // Set Cookie
        const response = NextResponse.json({
            success: true,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
            },
        })

        response.cookies.set('auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 60 * 60 * 24 * 30, // 30 days
            path: '/',
        })

        return response
    } catch (error) {
        console.error('Login error:', error)
        return NextResponse.json(
            { success: false, message: 'Internal server error' },
            { status: 500 }
        )
    }
}
