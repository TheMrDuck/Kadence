import { NextRequest, NextResponse } from 'next/server'
import { createJWT } from '@/lib/auth'
import { getUserOrCreate } from '@/lib/services/users'

const ACCESS_PIN = process.env.ACCESS_PIN
if (!ACCESS_PIN) {
    throw new Error('ACCESS_PIN environment variable is required')
}

export async function POST(req: NextRequest) {
    try {
        const { pin, email, name } = await req.json()

        if (pin !== ACCESS_PIN) {
            return NextResponse.json(
                { success: false, message: 'Incorrect PIN' },
                { status: 401 }
            )
        }

        // Validate email if provided, otherwise use demo email
        const userEmail = email || `demo-user-${Date.now()}@local.app`
        const userName = name || 'Demo User'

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
