import { NextRequest, NextResponse } from 'next/server'
import { createJWT } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { checkRateLimit, getRateLimitInfo } from '@/lib/rateLimit'
import bcrypt from 'bcrypt'

const SALT_ROUNDS = 12

// Password validation: 8+ chars, uppercase, lowercase, number, special char
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/

function validatePassword(password: string): { valid: boolean; message: string } {
    if (!password || password.length < 8) {
        return { valid: false, message: 'Password must be at least 8 characters' }
    }
    if (!PASSWORD_REGEX.test(password)) {
        return { valid: false, message: 'Password must contain uppercase, lowercase, number, and special character (@$!%*?&)' }
    }
    return { valid: true, message: '' }
}

function validateEmail(email: string): { valid: boolean; message: string } {
    if (!email || email.trim() === '') {
        return { valid: false, message: 'Email is required' }
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
        return { valid: false, message: 'Invalid email format' }
    }
    return { valid: true, message: '' }
}

// POST: Login
export async function POST(req: NextRequest) {
    try {
        const { password, email, name, rememberMe } = await req.json()

        // Validate email
        const emailValidation = validateEmail(email)
        if (!emailValidation.valid) {
            return NextResponse.json(
                { success: false, message: emailValidation.message },
                { status: 400 }
            )
        }

        const userEmail = email.trim().toLowerCase()

        // Rate limit by email + IP
        const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
        const rateLimitKey = `login:${userEmail}:${ip}`

        if (!checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000)) {
            const { headers } = getRateLimitInfo(rateLimitKey, 5, 15 * 60 * 1000)
            return NextResponse.json(
                { success: false, message: 'Too many login attempts. Please try again later.' },
                { status: 429, headers }
            )
        }

        // Find user - exclude soft-deleted users
        const existingUser = await prisma.user.findFirst({
            where: {
                email: userEmail,
                deletedAt: null,
            },
        })

        if (!existingUser) {
            // Generic error to prevent user enumeration
            console.log('[LOGIN] Login attempt for non-existent user:', userEmail)
            return NextResponse.json(
                { success: false, message: 'Invalid credentials' },
                { status: 401 }
            )
        }

        // Check if user has a password set
        if (!existingUser.password) {
            console.log('[LOGIN] User has no password set:', userEmail)
            return NextResponse.json(
                { success: false, message: 'No password set. Please register or contact support.' },
                { status: 401 }
            )
        }

        // Verify password with bcrypt
        const isValidPassword = await bcrypt.compare(password, existingUser.password)

        if (!isValidPassword) {
            console.warn('[LOGIN] Invalid password attempt:', userEmail)
            return NextResponse.json(
                { success: false, message: 'Invalid credentials' },
                { status: 401 }
            )
        }

        console.log('[LOGIN] ✓ User authenticated:', userEmail)

        // Update name if provided
        if (name && name !== existingUser.name) {
            await prisma.user.update({
                where: { id: existingUser.id },
                data: { name: name.trim() },
            })
        }

        return createLoginResponse(existingUser, rememberMe)

    } catch (error) {
        console.error('Login error:', error)
        return NextResponse.json(
            { success: false, message: 'Internal server error' },
            { status: 500 }
        )
    }
}

// PUT: Register new user
export async function PUT(req: NextRequest) {
    try {
        const { password, email, name, rememberMe } = await req.json()

        // Validate email
        const emailValidation = validateEmail(email)
        if (!emailValidation.valid) {
            return NextResponse.json(
                { success: false, message: emailValidation.message },
                { status: 400 }
            )
        }

        const userEmail = email.trim().toLowerCase()

        // Validate password strength
        const passwordValidation = validatePassword(password)
        if (!passwordValidation.valid) {
            return NextResponse.json(
                { success: false, message: passwordValidation.message },
                { status: 400 }
            )
        }

        // Rate limit registration (3 per hour per IP)
        const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
        const rateLimitKey = `register:${userEmail}:${ip}`

        if (!checkRateLimit(rateLimitKey, 3, 60 * 60 * 1000)) {
            return NextResponse.json(
                { success: false, message: 'Too many registration attempts. Please try again later.' },
                { status: 429 }
            )
        }

        // Check if user already exists
        const existingUser = await prisma.user.findFirst({
            where: { email: userEmail },
        })

        if (existingUser) {
            if (existingUser.deletedAt) {
                // Account was deleted - allow recreation if user wants to create new account
                // Delete the old soft-deleted record and create fresh
                await prisma.user.delete({
                    where: { id: existingUser.id },
                })
                console.log('[REGISTER] Deleted old account for:', userEmail)
            } else {
                return NextResponse.json(
                    { success: false, message: 'Email already registered' },
                    { status: 409 }
                )
            }
        }

        // Hash password with bcrypt
        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS)

        // Create new user
        const newUser = await prisma.user.create({
            data: {
                email: userEmail,
                name: name?.trim() || 'User',
                password: hashedPassword,
            },
        })

        console.log('[REGISTER] ✓ New user created:', userEmail)
        return createLoginResponse(newUser, rememberMe)

    } catch (error) {
        console.error('Registration error:', error)
        return NextResponse.json(
            { success: false, message: 'Internal server error' },
            { status: 500 }
        )
    }
}

async function createLoginResponse(user: { id: string; email: string; name: string | null }, rememberMe?: boolean) {
    const token = await createJWT({
        userId: user.id,
        email: user.email,
        name: user.name || 'Anonymous',
        authenticated: true,
    }, rememberMe)

    const response = NextResponse.json({
        success: true,
        user: {
            id: user.id,
            email: user.email,
            name: user.name,
        },
    })

    // If rememberMe is true, set maxAge to 30 days, otherwise 24 hours
    const maxAge = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24

    response.cookies.set('auth_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge,
        path: '/',
    })

    return response
}