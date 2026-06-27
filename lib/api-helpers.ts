import { NextResponse } from 'next/server'
import { requireUser as requireSessionUser } from '@/lib/session'
import { AuthenticationError, AuthorizationError } from '@/lib/api-errors'
import { ZodError } from 'zod'

/**
 * Ensures a user is authenticated and returns their ID.
 * Throws AuthenticationError if not logged in.
 */
export async function requireUser() {
    try {
        return await requireSessionUser()
    } catch {
        throw new AuthenticationError()
    }
}

/**
 * Standardize an API JSON response structure
 */
export function successResponse(data: any, status = 200) {
    return NextResponse.json({ success: true, ...data }, { status })
}

/**
 * A generalized error handler for API routes.
 * Replaces boilerplate try-catch blocks.
 */
export function handleApiError(error: unknown) {
    console.error('API Error:', error)

    if (error instanceof AuthenticationError) {
        return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    if (error instanceof AuthorizationError) {
        return NextResponse.json({ success: false, message: error.message }, { status: error.statusCode })
    }

    if (error && typeof error === 'object' && 'name' in error && error.name === 'ValidationError') {
         return NextResponse.json({ success: false, message: (error as Error).message }, { status: 400 })
    }

    if (error instanceof ZodError) {
        return NextResponse.json(
            { success: false, message: 'Validation failed', details: error.issues },
            { status: 400 }
        )
    }

    if (error instanceof Error) {
        if (error.message.includes('Not found')) {
            return NextResponse.json({ success: false, message: error.message }, { status: 404 })
        }
        if (error.message.includes('Validation')) {
            return NextResponse.json({ success: false, message: error.message }, { status: 400 })
        }
    }

    return NextResponse.json(
        { success: false, message: 'Internal server error' },
        { status: 500 }
    )
}
