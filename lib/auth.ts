import { jwtVerify, SignJWT, jwtDecrypt } from 'jose'
import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'
import { randomUUID } from 'crypto'
import { prisma } from '@/lib/prisma'

const JWT_SECRET = process.env.JWT_SECRET
const JWT_EXPIRY = '1h' // Short-lived access token
const REFRESH_EXPIRY = '7d' // Refresh token valid for 7 days

export interface AuthUser {
    userId: string
    authenticated: boolean
}

export interface UserJWTPayload {
    userId: string
    email?: string
    name?: string
    authenticated: boolean
    tokenId?: string // For token rotation
    type?: 'access' | 'refresh'
    dailyKey?: string // Changes daily for automatic rotation
    rememberMe?: boolean // Skip daily rotation when true
}

/**
 * Generate daily key based on current date
 */
export function getDailyKey(): string {
    return new Date().toISOString().split('T')[0] // Returns "2026-04-06"
}

/**
 * Generate a unique token ID for tracking
 */
function generateTokenId(): string {
    return randomUUID()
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
        
        const userId = payload.userId as string
        if (!userId) {
            console.warn('JWT missing userId claim')
            return { userId: '', authenticated: false }
        }
        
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
        
        const userId = payload.userId as string
        if (!userId) {
            console.warn('JWT missing userId claim')
            return null
        }
        
        return {
            userId,
            email: payload.email as string,
            name: payload.name as string,
            authenticated: true,
            tokenId: payload.tokenId as string,
            type: payload.type as 'access' | 'refresh',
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
        
        const userId = payload.userId as string
        if (!userId) {
            console.warn('JWT missing userId claim')
            return { userId: '', authenticated: false }
        }
        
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
        
        const userId = payload.userId as string
        if (!userId) {
            console.warn('JWT missing userId claim')
            return null
        }
        
        return {
            userId,
            email: payload.email as string,
            name: payload.name as string,
            authenticated: true,
            tokenId: payload.tokenId as string,
            type: payload.type as 'access' | 'refresh',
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
        console.log('[AUTH] ✗ No token found')
        throw new Error('Unauthorized')
    }

    try {
        const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET))
        
        // Reject refresh tokens as access tokens
        if (payload.type === 'refresh') {
            console.warn('[AUTH] ✗ Refresh token used as access token')
            throw new Error('Invalid token type')
        }
        
        // Check if token's dailyKey matches current day - enforce daily rotation
        // Skip this check if rememberMe is true (persistent session)
        const tokenDailyKey = payload.dailyKey as string
        const tokenRememberMe = payload.rememberMe as boolean
        if (!tokenRememberMe && tokenDailyKey) {
            const currentDailyKey = getDailyKey()
            if (tokenDailyKey !== currentDailyKey) {
                console.warn('[AUTH] ✗ Token expired (daily rotation):', tokenDailyKey, 'vs current:', currentDailyKey)
                throw new Error('Token expired - please log in again')
            }
        }
        
        const userId = payload.userId as string
        if (!userId) {
            console.warn('[AUTH] ✗ Token missing userId claim')
            throw new Error('Invalid token: missing userId')
        }
        
        // 🔐 CRITICAL FIX: Verify user still exists in database
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, email: true, deletedAt: true }
        })
        
        if (!user) {
            console.warn('[AUTH] ✗ User not found in database:', userId)
            throw new Error('Unauthorized - User not found')
        }
        
        if (user.deletedAt) {
            console.warn('[AUTH] ✗ User is deleted:', userId)
            throw new Error('Unauthorized - User account deleted')
        }
        
        console.log('[AUTH] ✓ Token valid, user exists:', user.email)
        return userId
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        if (!message.includes('AUTH')) {
            console.error('[AUTH] ✗ Token verification failed:', message)
        }
        throw new Error('Unauthorized')
    }
}

/**
 * Create JWT access token with user data
 */
export async function createJWT(payload: Omit<UserJWTPayload, 'tokenId' | 'type' | 'dailyKey' | 'rememberMe'>, rememberMe?: boolean): Promise<string> {
    if (!JWT_SECRET) {
        throw new Error('JWT_SECRET not configured')
    }

    const tokenId = generateTokenId()
    
    // Only include dailyKey for non-persistent sessions (daily rotation for security)
    // For rememberMe sessions, omit dailyKey to allow 30-day sessions
    const dailyKey = rememberMe ? undefined : getDailyKey()
    
    // Use 30-day expiration for rememberMe sessions, 1h for normal sessions
    const expiry = rememberMe ? '30d' : JWT_EXPIRY

    return new SignJWT({ ...payload, tokenId, type: 'access', dailyKey, rememberMe } as any)
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime(expiry)
        .sign(new TextEncoder().encode(JWT_SECRET))
}

/**
 * Create JWT refresh token for token rotation
 */
export async function createRefreshToken(payload: Omit<UserJWTPayload, 'tokenId' | 'type'>): Promise<string> {
    if (!JWT_SECRET) {
        throw new Error('JWT_SECRET not configured')
    }

    const tokenId = generateTokenId()

    return new SignJWT({ ...payload, tokenId, type: 'refresh' } as any)
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime(REFRESH_EXPIRY)
        .sign(new TextEncoder().encode(JWT_SECRET))
}

/**
 * Verify if a token is a valid refresh token
 */
export async function verifyRefreshToken(token: string): Promise<UserJWTPayload | null> {
    if (!JWT_SECRET) {
        return null
    }

    try {
        const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET))
        
        if (payload.type !== 'refresh') {
            return null
        }
        
        const userId = payload.userId as string
        if (!userId) {
            return null
        }
        
        return {
            userId,
            email: payload.email as string,
            name: payload.name as string,
            authenticated: true,
            tokenId: payload.tokenId as string,
            type: 'refresh',
            rememberMe: payload.rememberMe as boolean,
        }
    } catch {
        return null
    }
}

/**
 * Refresh access token using refresh token
 */
export async function refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string } | null> {
    const payload = await verifyRefreshToken(refreshToken)
    if (!payload) {
        return null
    }

    const { tokenId, type, rememberMe, ...userData } = payload
    
    // Generate new tokens (rotation) - preserve rememberMe
    const accessToken = await createJWT(userData, rememberMe)
    const newRefreshToken = await createRefreshToken(userData)

    return { accessToken, refreshToken: newRefreshToken }
}
