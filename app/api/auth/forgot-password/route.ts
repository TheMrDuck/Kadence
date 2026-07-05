import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkRateLimit, getRateLimitInfo } from '@/lib/rateLimit'
import { sendPasswordResetEmail } from '@/lib/email-service'
import { PASSWORD_REGEX, PASSWORD_ERROR } from '@/lib/validations/auth'
import { createHash, randomBytes } from 'crypto'

const RESET_TOKEN_EXPIRY_HOURS = 1

// Hash token with SHA-256 before storing
function hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex')
}

// Generate cryptographically secure token
function generateToken(): string {
    return randomBytes(32).toString('hex')
}

export async function POST(req: NextRequest) {
    try {
        const { email } = await req.json()

        if (!email || !email.trim()) {
            return NextResponse.json(
                { success: false, message: 'Email is required' },
                { status: 400 }
            )
        }

        const userEmail = email.trim().toLowerCase()
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(userEmail)) {
            return NextResponse.json(
                { success: false, message: 'Invalid email format' },
                { status: 400 }
            )
        }

        // Rate limit by email (3 per hour)
        const emailRateLimitKey = `forgot-password:${userEmail}`
        if (!checkRateLimit(emailRateLimitKey, 3, 60 * 60 * 1000)) {
            console.log('[FORGOT PASSWORD] Rate limited by email:', userEmail)
            return NextResponse.json(
                { success: false, message: 'Too many requests. Please try again later.' },
                { status: 429 }
            )
        }

        // Rate limit by IP (10 per hour)
        const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
        const ipRateLimitKey = `forgot-password-ip:${ip}`
        if (!checkRateLimit(ipRateLimitKey, 10, 60 * 60 * 1000)) {
            console.log('[FORGOT PASSWORD] Rate limited by IP:', ip)
            return NextResponse.json(
                { success: false, message: 'Too many requests. Please try again later.' },
                { status: 429 }
            )
        }

        // Find user (including soft-deleted)
        const user = await prisma.user.findUnique({
            where: { email: userEmail },
        })

        // Always return success to prevent user enumeration
        if (!user || user.deletedAt) {
            console.log('[FORGOT PASSWORD] Request for non-existent or deleted email:', userEmail)
            return NextResponse.json({
                success: true,
                message: 'If an account exists with this email, a password reset link will be sent.',
            })
        }

        // Generate raw token (sent in email) and hashed token (stored in DB)
        const rawToken = generateToken()
        const hashedToken = hashToken(rawToken)
        const resetExpires = new Date(Date.now() + RESET_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000)

        // Save hashed token to database
        await prisma.user.update({
            where: { id: user.id },
            data: {
                passwordResetToken: hashedToken,
                passwordResetExpires: resetExpires,
            },
        })

        console.log('[FORGOT PASSWORD] Token generated for:', userEmail)

        // Send reset email
        try {
            await sendPasswordResetEmail(userEmail, user.name || 'User', rawToken)
            console.log('[FORGOT PASSWORD] ✓ Reset email sent to:', userEmail)
        } catch (emailError) {
            console.error('[FORGOT PASSWORD] ✗ Failed to send email:', emailError)
            // Don't fail the request - email might be misconfigured but token is valid
        }

        return NextResponse.json({
            success: true,
            message: 'If an account exists with this email, a password reset link will be sent.',
        })

    } catch (error) {
        console.error('[FORGOT PASSWORD] Error:', error)
        return NextResponse.json(
            { success: false, message: 'Something went wrong. Please try again.' },
            { status: 500 }
        )
    }
}

// PUT: Reset password with token
export async function PUT(req: NextRequest) {
    try {
        const { token, password } = await req.json()

        if (!token) {
            return NextResponse.json(
                { success: false, message: 'Reset token is required' },
                { status: 400 }
            )
        }

        if (!password) {
            return NextResponse.json(
                { success: false, message: 'New password is required' },
                { status: 400 }
            )
        }

        // Validate password strength
        if (!PASSWORD_REGEX.test(password)) {
            return NextResponse.json(
                { success: false, message: PASSWORD_ERROR },
                { status: 400 }
            )
        }

        // Hash the incoming token to compare with stored hash
        const hashedToken = hashToken(token)

        // Find user with valid reset token
        const user = await prisma.user.findFirst({
            where: {
                passwordResetToken: hashedToken,
                passwordResetExpires: {
                    gt: new Date(),
                },
                deletedAt: null,
            },
        })

        if (!user) {
            console.log('[RESET PASSWORD] Invalid or expired token attempt')
            return NextResponse.json(
                { success: false, message: 'Invalid or expired reset token. Please request a new password reset.' },
                { status: 400 }
            )
        }

        // Hash new password with bcrypt
        const bcrypt = await import('bcrypt')
        const SALT_ROUNDS = 12
        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS)

        // Update password, clear reset token, and set passwordChangedAt
        await prisma.user.update({
            where: { id: user.id },
            data: {
                password: hashedPassword,
                passwordResetToken: null,
                passwordResetExpires: null,
                passwordChangedAt: new Date(),
            },
        })

        console.log('[RESET PASSWORD] ✓ Password reset successful for:', user.email)

        return NextResponse.json({
            success: true,
            message: 'Password has been reset successfully. You can now log in with your new password.',
        })

    } catch (error) {
        console.error('[RESET PASSWORD] Error:', error)
        return NextResponse.json(
            { success: false, message: 'Something went wrong. Please try again.' },
            { status: 500 }
        )
    }
}
