import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth-options"
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'

export interface AuthUser {
    userId: string
    authenticated: boolean
}

/**
 * Require authentication and return user ID
 * Legacy wrapper updated to use NextAuth
 */
export async function requireAuth(request?: NextRequest): Promise<string> {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
        console.log('[AUTH] ✗ No active session found')
        throw new Error('Unauthorized')
    }

    const userId = session.user.id
    
    // Verify user still exists in database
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

    return userId
}

/**
 * Get user info
 * Legacy wrapper updated to use NextAuth
 */
export async function getUserIdFromCookies(): Promise<AuthUser> {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
        return { userId: '', authenticated: false }
    }
    return { userId: session.user.id, authenticated: true }
}

export async function getUserIdFromRequest(request: NextRequest): Promise<AuthUser> {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
        return { userId: '', authenticated: false }
    }
    return { userId: session.user.id, authenticated: true }
}

export async function getUserFromRequest(request: NextRequest) {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return null
    }
    return {
        userId: session.user.id,
        email: session.user.email,
        name: session.user.name,
        authenticated: true
    }
}
