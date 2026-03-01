import { NextRequest, NextResponse } from 'next/server'
import { SignJWT } from 'jose'

const ACCESS_PIN = process.env.ACCESS_PIN
if (!ACCESS_PIN) {
    throw new Error('ACCESS_PIN environment variable is required')
}
const JWT_SECRET = process.env.JWT_SECRET
if (!JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required')
}

export async function POST(req: NextRequest) {
    try {
        const { pin } = await req.json()

        if (pin !== ACCESS_PIN) {
            return NextResponse.json(
                { success: false, message: 'Incorrect PIN' },
                { status: 401 }
            )
        }

        // Create JWT
        const token = await new SignJWT({ authenticated: true })
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setExpirationTime('30d') // Stay logged in for 30 days
            .sign(new TextEncoder().encode(JWT_SECRET))

        // Set Cookie
        const response = NextResponse.json({ success: true })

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
