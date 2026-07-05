import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

const JWT_SECRET = process.env.JWT_SECRET
if (!JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required')
}

// Security headers to apply to all responses
const securityHeaders = {
    'X-DNS-Prefetch-Control': 'on',
    'X-Frame-Options': 'SAMEORIGIN',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'X-XSS-Protection': '1; mode=block',
}

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl

    // Public paths that don't require auth
    const publicPaths = [
        '/login',
        '/forgot-password',
        '/reset-password',
        '/api/auth/login',
        '/api/auth/forgot-password',
        '/api/auth/validate-reset-token',
        '/api/health',
        '/_next',
        '/sw.js',
        '/manifest.json',
        '/icon-',
    ]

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

    // Apply security headers to all responses
    const response = NextResponse.next()
    Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value)
    })

    // Add Content-Security-Policy for API routes
    if (pathname.startsWith('/api/')) {
        response.headers.set(
            'Content-Security-Policy',
            "default-src 'none'; frame-ancestors 'none';"
        )
    }

    return response
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico).*)',
    ],
}
