import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkRateLimit, getRateLimitInfo } from '@/lib/rateLimit'
import { sendPasswordResetEmail } from '@/lib/email-service'
import { v4 as uuidv4 } from 'uuid'

const RESET_TOKEN_EXPIRY_HOURS = 1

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

        // Rate limit by email (prevent abuse)
        const rateLimitKey = `forgot-password:${userEmail}`
        if (!checkRateLimit(rateLimitKey, 3, 60 * 60 * 1000)) {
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
        // Even if user doesn't exist, we say "If an account exists, an email will be sent"
        if (!user || user.deletedAt) {
            console.log('[FORGOT PASSWORD] Request for non-existent or deleted email:', userEmail)
            return NextResponse.json({
                success: true,
                message: 'If an account exists with this email, a password reset link will be sent.',
            })
        }

        // Generate reset token
        const resetToken = uuidv4()
        const resetExpires = new Date(Date.now() + RESET_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000)

        // Save token to database
        await prisma.user.update({
            where: { id: user.id },
            data: {
                passwordResetToken: resetToken,
                passwordResetExpires: resetExpires,
            },
        })

        // Send reset email
        try {
            await sendPasswordResetEmail(userEmail, user.name || 'User', resetToken)
            console.log('[FORGOT PASSWORD] Reset email sent to:', userEmail)
        } catch (emailError) {
            console.error('[FORGOT PASSWORD] Failed to send email:', emailError)
            // Don't reveal email failure to user
        }

        // Development mode: include reset link in response
        const resetUrl = `https://dailyschedule-app.vercel.app/reset-password?token=${resetToken}`
        
        return NextResponse.json({
            success: true,
            message: process.env.NODE_ENV === 'development' 
                ? `Dev mode: Reset link: ${resetUrl}`
                : 'If an account exists with this email, a password reset link will be sent.',
            devResetLink: process.env.NODE_ENV === 'development' ? resetUrl : undefined,
        })

    } catch (error) {
        console.error('Forgot password error:', error)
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
        const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/
        if (!PASSWORD_REGEX.test(password)) {
            return NextResponse.json(
                { success: false, message: 'Password must be at least 8 characters with uppercase, lowercase, number, and special character' },
                { status: 400 }
            )
        }

        // Find user with valid reset token
        const user = await prisma.user.findFirst({
            where: {
                passwordResetToken: token,
                passwordResetExpires: {
                    gt: new Date(), // Token must not be expired
                },
                deletedAt: null, // Account must not be deleted
            },
        })

        if (!user) {
            return NextResponse.json(
                { success: false, message: 'Invalid or expired reset token. Please request a new password reset.' },
                { status: 400 }
            )
        }

        // Hash new password
        const bcrypt = require('bcrypt')
        const SALT_ROUNDS = 12
        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS)

        // Update password and clear reset token
        await prisma.user.update({
            where: { id: user.id },
            data: {
                password: hashedPassword,
                passwordResetToken: null,
                passwordResetExpires: null,
            },
        })

        console.log('[RESET PASSWORD] Password reset successful for:', user.email)

        return NextResponse.json({
            success: true,
            message: 'Password has been reset successfully. You can now log in with your new password.',
        })

    } catch (error) {
        console.error('Reset password error:', error)
        return NextResponse.json(
            { success: false, message: 'Something went wrong. Please try again.' },
            { status: 500 }
        )
    }
}