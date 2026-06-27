import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkRateLimit } from '@/lib/rateLimit'
import bcrypt from 'bcrypt'

const SALT_ROUNDS = 12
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

export async function POST(req: NextRequest) {
    try {
        const { password, email, name } = await req.json()

        const emailValidation = validateEmail(email)
        if (!emailValidation.valid) {
            return NextResponse.json({ success: false, message: emailValidation.message }, { status: 400 })
        }

        const userEmail = email.trim().toLowerCase()

        const passwordValidation = validatePassword(password)
        if (!passwordValidation.valid) {
            return NextResponse.json({ success: false, message: passwordValidation.message }, { status: 400 })
        }

        const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
        const rateLimitKey = `register:${userEmail}:${ip}`

        if (!checkRateLimit(rateLimitKey, 3, 60 * 60 * 1000)) {
            return NextResponse.json({ success: false, message: 'Too many registration attempts. Please try again later.' }, { status: 429 })
        }

        const existingUser = await prisma.user.findFirst({ where: { email: userEmail } })

        if (existingUser) {
            if (existingUser.deletedAt) {
                await prisma.user.delete({ where: { id: existingUser.id } })
            } else {
                return NextResponse.json({ success: false, message: 'Email already registered' }, { status: 409 })
            }
        }

        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS)

        const newUser = await prisma.user.create({
            data: {
                email: userEmail,
                name: name?.trim() || 'User',
                password: hashedPassword,
            },
        })

        return NextResponse.json({ success: true, message: "User registered successfully." })

    } catch (error) {
        console.error('Registration error:', error)
        return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 })
    }
}
