import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

// Security headers to apply to all responses
const securityHeaders = {
    'X-DNS-Prefetch-Control': 'on',
    'X-Frame-Options': 'SAMEORIGIN',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'X-XSS-Protection': '1; mode=block',
}

export default withAuth(
  function middleware(req) {
    const response = NextResponse.next()

    // Apply security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value)
    })

    // Add Content-Security-Policy for API routes
    if (req.nextUrl.pathname.startsWith('/api/')) {
        response.headers.set(
            'Content-Security-Policy',
            "default-src 'none'; frame-ancestors 'none';"
        )
    }

    return response
  },
  {
    callbacks: {
      authorized: ({ req, token }) => {
        // Public paths that don't require auth
        const publicPaths = [
            '/login',
            '/api/auth',
            '/api/health',
            '/_next',
            '/sw.js',
            '/manifest.json',
            '/icon-',
        ]

        const isPublicPath = publicPaths.some(path => req.nextUrl.pathname.startsWith(path))

        if (isPublicPath) {
            return true
        }

        // Must have token for protected routes
        return !!token
      },
    },
    pages: {
      signIn: "/login",
    }
  }
)

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico).*)',
    ],
}
