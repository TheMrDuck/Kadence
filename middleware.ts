import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

const JWT_SECRET = process.env.JWT_SECRET
if (!JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required')
}

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl

    // Public paths that don't require auth
    const publicPaths = ['/login', '/api/auth/login', '/_next', '/favicon.ico', '/sw.js', '/manifest.json']

    // Check if the current path is public
    const isPublicPath = publicPaths.some(path => pathname.startsWith(path))

    const token = request.cookies.get('auth_token')?.value

    // If verified, allow access
    let verified = false
    if (token) {
        try {
            await jwtVerify(token, new TextEncoder().encode(JWT_SECRET))
            verified = true
        } catch (err) {
            verified = false
        }
    }

    // 1. If trying to access a protected route without a valid token -> Redirect to Login
    if (!verified && !isPublicPath) {
        return NextResponse.redirect(new URL('/login', request.url))
    }

    // 2. If trying to access Login page WITH a valid token -> Redirect to Dashboard
    if (verified && pathname === '/login') {
        return NextResponse.redirect(new URL('/', request.url))
    }

    return NextResponse.next()
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - api (except api/auth/login which is handled manually above, but good to keep open)
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         */
        '/((?!_next/static|_next/image|favicon.ico).*)',
    ],
}
