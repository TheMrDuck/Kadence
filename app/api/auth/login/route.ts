import { NextRequest, NextResponse } from 'next/server'
import { createJWT } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { checkRateLimit, getRateLimitInfo } from '@/lib/rateLimit'
import { sendAccountRecoveredEmail } from '@/lib/email-service'

const FALLBACK_PIN = process.env.FALLBACK_PIN || '12345678'

export async function POST(req: NextRequest) {
    try {
        const { password, email, name } = await req.json()

        if (!email || email.trim() === '') {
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

        const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
        const rateLimitKey = `login:${userEmail}:${ip}`

        if (!checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000)) {
            const { headers } = getRateLimitInfo(rateLimitKey, 5, 15 * 60 * 1000)
            return NextResponse.json(
                { success: false, message: 'Too many login attempts. Please try again later.' },
                { status: 429, headers }
            )
        }

        const existingUser = await prisma.user.findUnique({
            where: { email: userEmail },
        })

        // Check if user is in grace period (deleted but within 30 days)
        if (existingUser?.deletedAt) {
            const daysSinceDeletion = (Date.now() - existingUser.deletedAt.getTime()) / (1000 * 60 * 60 * 24)
            if (daysSinceDeletion < 30) {
                // 🔐 FIX: Require password verification during grace period recovery
                console.log('[LOGIN] User attempting recovery during grace period:', userEmail)
                
                if (!password || password.length < 6) {
                    console.warn('[LOGIN] ✗ Recovery attempt with invalid password')
                    return NextResponse.json(
                        { success: false, message: 'Password required to recover account' },
                        { status: 400 }
                    )
                }
                
                // Verify password matches
                if (existingUser.password !== password) {
                    console.warn('[LOGIN] ✗ Recovery attempt with wrong password:', userEmail)
                    return NextResponse.json(
                        { success: false, message: 'Incorrect password. Account not recovered.' },
                        { status: 401 }
                    )
                }
                
                console.log('[LOGIN] ✓ Recovery password verified, restoring account:', userEmail)
                
                // Restore account
                const restoredUser = await prisma.user.update({
                    where: { id: existingUser.id },
                    data: { deletedAt: null }, // Clear deletion
                })
                
                // Send recovery confirmation email
                sendAccountRecoveredEmail(restoredUser.email, restoredUser.name || 'User').catch((error) => {
                    console.error('[LOGIN] Failed to send recovery email:', error)
                })

                console.log('[LOGIN] ✓ Account recovered successfully:', userEmail)
                return createLoginResponse(restoredUser)
            } else {
                // Grace period expired - permanently delete and allow recreation
                console.log('[LOGIN] Grace period expired, permanently deleting:', userEmail)
                await prisma.user.delete({ where: { id: existingUser.id } })
            }
        }

        if (!existingUser || (existingUser.deletedAt && (Date.now() - existingUser.deletedAt.getTime()) / (1000 * 60 * 60 * 24) >= 30)) {
            // NEW USER - Create account
            console.log('[LOGIN] ✓ New user registration:', userEmail)
            
            if (!password || password.length < 6) {
                console.warn('[LOGIN] ✗ Invalid password length')
                return NextResponse.json(
                    { success: false, message: 'Password must be at least 6 characters' },
                    { status: 400 }
                )
            }

            const newUser = await prisma.user.create({
                data: {
                    email: userEmail,
                    name: name?.trim() || 'User',
                    password: password,
                },
            })

            console.log('[LOGIN] ✓ New user created:', userEmail)
            return createLoginResponse(newUser)
        }

        // EXISTING USER
        console.log('[LOGIN] Existing user login attempt:', userEmail)
        
        if (existingUser.password) {
            // User has password - validate it
            if (!password) {
                console.warn('[LOGIN] ✗ Password required but not provided:', userEmail)
                return NextResponse.json(
                    { success: false, message: 'Password is required' },
                    { status: 401 }
                )
            }

            if (password !== existingUser.password) {
                console.warn('[LOGIN] ✗ Password mismatch:', userEmail)
                return NextResponse.json(
                    { success: false, message: 'Incorrect password' },
                    { status: 401 }
                )
            }

            // Update name if provided (e.g., first login)
            if (name && name !== existingUser.name) {
                await prisma.user.update({
                    where: { id: existingUser.id },
                    data: { name: name.trim() },
                })
            }

            console.log('[LOGIN] ✓ Existing user authenticated successfully:', userEmail)
            return createLoginResponse(existingUser)
        }

        // Legacy user without password
        // Allow fallback PIN OR setting new password
        if (password === FALLBACK_PIN) {
            // Allow with fallback PIN
            return createLoginResponse(existingUser)
        }

        if (password && password !== FALLBACK_PIN) {
            // User trying to set a new password
            if (password.length < 6) {
                return NextResponse.json(
                    { success: false, message: 'Password must be at least 6 characters' },
                    { status: 400 }
                )
            }

            const user = await prisma.user.update({
                where: { id: existingUser.id },
                data: { 
                    name: name?.trim() || existingUser.name,
                    password: password,
                },
            })

            return createLoginResponse(user)
        }

        // No password provided, use fallback PIN
        return createLoginResponse(existingUser)

    } catch (error) {
        console.error('Login error:', error)
        return NextResponse.json(
            { success: false, message: 'Internal server error' },
            { status: 500 }
        )
    }
}

async function createLoginResponse(user: { id: string; email: string; name: string | null }) {
    const token = await createJWT({
        userId: user.id,
        email: user.email,
        name: user.name || 'Anonymous',
        authenticated: true,
    })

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
        maxAge: 60 * 60 * 24 * 30,
        path: '/',
    })

    return response
}