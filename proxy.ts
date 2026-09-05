import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'
import { detectDDoS, getClientIP } from '@/lib/rateLimit'

const JWT_SECRET = process.env.JWT_SECRET

const securityHeaders = {
    'X-DNS-Prefetch-Control': 'on',
    'X-Frame-Options': 'SAMEORIGIN',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'X-XSS-Protection': '1; mode=block',
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
}

// CSP for HTML pages - allows inline scripts/styles for Next.js, restricts external resources
const htmlCSP = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // Next.js requires unsafe-inline/eval for hydration
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", // Google Fonts
    "font-src 'self' https://fonts.gstatic.com data:", // Google Fonts + data URIs
    "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com", // Vercel Blob + data URIs
    "connect-src 'self' https://*.public.blob.vercel-storage.com", // Vercel Blob uploads
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
].join('; ')

// CSP for API routes - strict, no inline scripts
const apiCSP = "default-src 'none'; frame-ancestors 'none';"

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl

    // DDoS protection — skip on localhost
    if (request.nextUrl.hostname !== 'localhost' && request.nextUrl.hostname !== '127.0.0.1') {
        const ip = getClientIP(request.headers)
        if (detectDDoS(ip)) {
            return NextResponse.json(
                { error: 'Too many requests. Please try again later.' },
                { status: 429, headers: { 'Retry-After': '60' } }
            )
        }
    }

    // Public paths that don't require auth
    const publicPaths = [
        '/login',
        '/forgot-password',
        '/reset-password',
        '/privacy',
        '/terms',
        '/api/auth/login',
        '/api/auth/forgot-password',
        '/api/auth/validate-reset-token',
        '/api/health',
        '/_next',
        '/sw.js',
        '/manifest.json',
        '/icon-',
    ]

    const isPublicPath = publicPaths.some(path => pathname.startsWith(path))

    const token = request.cookies.get('auth_token')?.value

    let verified = false
    if (token && JWT_SECRET) {
        try {
            await jwtVerify(token, new TextEncoder().encode(JWT_SECRET))
            verified = true
        } catch (err) {
            verified = false
        }
    }

    // Protected route without valid token -> Redirect to Login
    if (!verified && !isPublicPath) {
        if (pathname.startsWith('/api/')) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 401 }
            )
        }
        return NextResponse.redirect(new URL('/login', request.url))
    }

    // Login page with valid token -> Redirect to Dashboard
    if (verified && pathname === '/login') {
        return NextResponse.redirect(new URL('/', request.url))
    }

    const response = NextResponse.next()
    Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value)
    })

    // Apply appropriate CSP based on route type
    if (pathname.startsWith('/api/')) {
        response.headers.set('Content-Security-Policy', apiCSP)
    } else if (!pathname.startsWith('/_next') && !pathname.includes('.')) {
        // HTML pages get the more permissive CSP
        response.headers.set('Content-Security-Policy', htmlCSP)
    }

    return response
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
