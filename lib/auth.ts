import { jwtVerify, SignJWT } from 'jose'
import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'

const JWT_SECRET = process.env.JWT_SECRET

export interface AuthUser {
    userId: string
    authenticated: boolean
}

export interface UserJWTPayload {
    userId: string
    email?: string
    name?: string
    authenticated: boolean
}

/**
 * Get user info from cookies
 */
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

/**
 * Get full user payload from cookies
 */
export async function getUserFromCookies(): Promise<UserJWTPayload | null> {
    const cookieStore = await cookies()
    const token = cookieStore.get('auth_token')?.value
    
    if (!token || !JWT_SECRET) {
        return null
    }

    try {
        const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET))
        return {
            userId: (payload.userId as string) || 'default-user',
            email: payload.email as string,
            name: payload.name as string,
            authenticated: true,
        }
    } catch {
        return null
    }
}

/**
 * Get user info from request
 */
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

/**
 * Get full user payload from request
 */
export async function getUserFromRequest(request: NextRequest): Promise<UserJWTPayload | null> {
    const token = request.cookies.get('auth_token')?.value
    
    if (!token || !JWT_SECRET) {
        return null
    }

    try {
        const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET))
        return {
            userId: (payload.userId as string) || 'default-user',
            email: payload.email as string,
            name: payload.name as string,
            authenticated: true,
        }
    } catch {
        return null
    }
}

/**
 * Require authentication and return user ID
 */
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

/**
 * Create JWT token with user data
 */
export async function createJWT(payload: UserJWTPayload): Promise<string> {
    if (!JWT_SECRET) {
        throw new Error('JWT_SECRET not configured')
    }

    return new SignJWT(payload as any)
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('30d')
        .sign(new TextEncoder().encode(JWT_SECRET))
}
