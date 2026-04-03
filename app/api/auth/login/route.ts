import { NextRequest, NextResponse } from 'next/server'
import { createJWT } from '@/lib/auth'
import { getUserOrCreate } from '@/lib/services/users'
import { checkRateLimit, getRateLimitInfo } from '@/lib/rateLimit'
import { prisma } from '@/lib/prisma'

// Fallback PIN for users who haven't set their own password
const FALLBACK_PIN = process.env.FALLBACK_PIN || '12345678'

export async function POST(req: NextRequest) {
    try {
        const { password, email, name } = await req.json()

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

        // Find existing user by email
        const existingUser = await prisma.user.findUnique({
            where: { email: userEmail },
        })

        // If user exists with a password, validate it
        if (existingUser?.password) {
            if (!password) {
                return NextResponse.json(
                    { success: false, message: 'Password is required for this account' },
                    { status: 401 }
                )
            }

            if (password !== existingUser.password) {
                return NextResponse.json(
                    { success: false, message: 'Incorrect password' },
                    { status: 401 }
                )
            }
        } else if (existingUser) {
            // Legacy user without password - allow fallback PIN
            if (password && password !== FALLBACK_PIN) {
                // If they provided a password but it's wrong, it might be their first time setting one
                // Check if they want to set a password (name field indicates signup intent)
                if (name) {
                    // Set password and create user
                    const user = await prisma.user.update({
                        where: { id: existingUser.id },
                        data: { 
                            name: name.trim() || 'User',
                            password: password,
                        },
                    })

                    return createLoginResponse(user)
                }
                return NextResponse.json(
                    { success: false, message: 'Incorrect password' },
                    { status: 401 }
                )
            }
            // If no password provided, allow fallback PIN (for backward compat)
        } else {
            // New user - create account
            // Password is required for new users
            if (!password || password.length < 6) {
                return NextResponse.json(
                    { success: false, message: 'Password must be at least 6 characters' },
                    { status: 400 }
                )
            }

            const userName = name?.trim() || 'User'
            
            const newUser = await prisma.user.create({
                data: {
                    email: userEmail,
                    name: userName,
                    password: password,
                },
            })

            return createLoginResponse(newUser)
        }

        // If we get here, user exists and we need to check if they're setting password
        if (!existingUser?.password && name && password) {
            // User wants to set a password
            const user = await prisma.user.update({
                where: { id: existingUser.id },
                data: { 
                    name: name.trim() || 'User',
                    password: password,
                },
            })
            return createLoginResponse(user)
        }

        // Allow fallback for existing users without password
        if (!existingUser?.password && !password) {
            // Continue with legacy behavior
        } else if (!existingUser?.password && password === FALLBACK_PIN) {
            // Allow fallback PIN for backward compatibility
        } else if (!existingUser?.password && password) {
            // New user with password
            const userName = name?.trim() || 'User'
            const newUser = await prisma.user.create({
                data: {
                    email: userEmail,
                    name: userName,
                    password: password,
                },
            })
            return createLoginResponse(newUser)
        }

        // Get or create user (fallback path for existing users without password)
        const user = await getUserOrCreate(userEmail, name?.trim() || 'User')
        return createLoginResponse(user)

    } catch (error) {
        console.error('Login error:', error)
        return NextResponse.json(
            { success: false, message: 'Internal server error' },
            { status: 500 }
        )
    }
}

async function createLoginResponse(user: { id: string; email: string; name: string | null }) {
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
            hasPassword: true,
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
}
