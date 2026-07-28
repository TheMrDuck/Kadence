import type { Metadata, Viewport } from 'next'
import { DM_Sans, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import ThemeToggle from '@/components/ThemeToggle'
import NavigationBar from '@/components/NavigationBar'
import BottomNav from '@/components/BottomNav'
import KeyboardShortcutsProvider from '@/components/KeyboardShortcutsProvider'
import OnboardingFlow from '@/components/OnboardingFlow'
import PageTransition from '@/components/PageTransition'
import ServiceWorkerRegistration from '@/hooks/usePWA'
import { Toaster } from 'sonner'
import { AccessibilityAnnouncer, SkipLink } from '@/hooks/useAccessibility'
import { OfflineIndicator } from '@/hooks/useOfflineQueue'
import QuickAddFloatingBar from '@/components/QuickAddFloatingBar'
import ThemeInitializer from '@/components/ThemeInitializer'
import FocusTimerWrapper from '@/components/FocusTimerWrapper'

const dmSans = DM_Sans({
    subsets: ['latin'],
    variable: '--font-sans',
    display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
    subsets: ['latin'],
    variable: '--font-mono',
    display: 'swap',
})

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
    userScalable: true,
    themeColor: '#b5551f',
}

export const metadata: Metadata = {
    title: 'Kadence — Personal Productivity OS',
    description: 'Your personal rhythm for productivity, focus, and growth.',
    manifest: '/manifest.json',
    icons: {
        icon: '/icon-192.png',
        apple: '/icon-192.png',
    },
    appleWebApp: {
        capable: true,
        statusBarStyle: 'default',
        title: 'Kadence',
    },
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={`${dmSans.variable} ${jetbrainsMono.variable} font-sans min-h-screen bg-background text-foreground transition-colors duration-300`}>
                <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
                    <SkipLink />
                    <AccessibilityAnnouncer />
                    <OfflineIndicator />
                    <div className="flex flex-col min-h-dvh">

                        {/* ── Mobile Header — 52px compact ── */}
                        <header className="header-mobile md:hidden" role="banner">
                            <a
                                className="header-mobile-logo font-serif"
                                href="/"
                                aria-label="Kadence Home"
                            >
                                <svg
                                    className="w-5 h-5 text-primary flex-shrink-0"
                                    viewBox="0 0 32 32"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M 16,8 Q 11,7 6,9 L 6,24 Q 11,22 16,24" />
                                    <path d="M 16,8 Q 21,7 26,9 L 26,24 Q 21,22 16,24" />
                                    <path d="M 16,8 L 16,24" strokeWidth="3" />
                                    <path d="M 16,24 L 16,28 L 19,26 Z" fill="currentColor" />
                                </svg>
                                <span>Kadence</span>
                            </a>

                            <div className="header-mobile-actions">
                                <ThemeToggle />
                            </div>
                        </header>

                        {/* ── Desktop Header ── */}
                        <header className="hidden md:flex sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60" role="banner">
                            <div className="container flex h-14 items-center justify-between">
                                <div className="flex items-center gap-4 md:gap-6">
                                    <a className="font-serif text-lg flex items-center space-x-2" href="/" aria-label="Kadence Home">
                                        <svg className="w-6 h-6 text-primary flex-shrink-0" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <path d="M 16,8 Q 11,7 6,9 L 6,24 Q 11,22 16,24" />
                                            <path d="M 16,8 Q 21,7 26,9 L 26,24 Q 21,22 16,24" />
                                            <path d="M 16,8 L 16,24" strokeWidth="3" />
                                            <path d="M 16,24 L 16,28 L 19,26 Z" fill="currentColor" />
                                        </svg>
                                        <span>Kadence</span>
                                    </a>
                                    <NavigationBar />
                                </div>
                                <div className="flex items-center gap-4">
                                    <ThemeToggle />
                                </div>
                            </div>
                        </header>

                        <KeyboardShortcutsProvider>
                            <main
                                id="main-content"
                                className="flex-1 page-mobile md:container md:py-6 md:px-4"
                                role="main"
                                tabIndex={-1}
                            >
                                <PageTransition>
                                    {children}
                                </PageTransition>
                            </main>
                        </KeyboardShortcutsProvider>

                        <BottomNav />
                    </div>

                    {/* Global overlays — outside flex column so they layer above everything */}
                    <QuickAddFloatingBar />
                    <FocusTimerWrapper />
                    <OnboardingFlow />
                    <ThemeInitializer />
                    <ServiceWorkerRegistration />
                    <Toaster position="top-center" />

                    {/* SVG Filter Definitions (used by sketch effects) */}
                    <svg className="pointer-events-none absolute h-0 w-0 overflow-hidden" aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0 }}>
                        <defs>
                            <filter id="sketch-filter" x="-10%" y="-10%" width="120%" height="120%">
                                <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" result="noise" />
                                <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" xChannelSelector="R" yChannelSelector="G" />
                            </filter>
                            <filter id="sketch-wiggle-filter" x="-10%" y="-10%" width="120%" height="120%">
                                <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" result="noise" />
                                <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G">
                                    <animate attributeName="scale" values="3;5;3;4;3" dur="0.9s" repeatCount="indefinite" />
                                </feDisplacementMap>
                            </filter>
                        </defs>
                    </svg>
                </ThemeProvider>
            </body>
        </html>
    )
}
