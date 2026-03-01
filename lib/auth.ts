import { jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'

const JWT_SECRET = process.env.JWT_SECRET

export interface AuthUser {
    userId: string
    authenticated: boolean
}

export async function getUserIdFromCookies(): Promise<AuthUser> {
    const cookieStore = await cookies()
    const token = cookieStore.get('auth_token')?.value
    
    if (!token || !JWT_SECRET) {
        return { userId: '', authenticated: false }
    }

    try {
        const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET))
        const userId = (payload.userId as string) || 'default-user'
        return { userId, authenticated: true }
    } catch {
        return { userId: '', authenticated: false }
    }
}

export async function getUserIdFromRequest(request: NextRequest): Promise<AuthUser> {
    const token = request.cookies.get('auth_token')?.value
    
    if (!token || !JWT_SECRET) {
        return { userId: '', authenticated: false }
    }

    try {
        const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET))
        const userId = (payload.userId as string) || 'default-user'
        return { userId, authenticated: true }
    } catch {
        return { userId: '', authenticated: false }
    }
}

export async function requireAuth(request: NextRequest): Promise<string> {
    const token = request.cookies.get('auth_token')?.value
    
    if (!token || !JWT_SECRET) {
        throw new Error('Unauthorized')
    }

    try {
        const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET))
        return (payload.userId as string) || 'default-user'
    } catch {
        throw new Error('Unauthorized')
    }
}
