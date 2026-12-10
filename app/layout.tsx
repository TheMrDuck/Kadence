import type { Metadata, Viewport } from 'next'
import { Cormorant_Garamond, Lora, Plus_Jakarta_Sans, Fira_Code, Caveat, Patrick_Hand } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import AppShell from '@/components/AppShell'
import KeyboardShortcutsProvider from '@/components/KeyboardShortcutsProvider'
import OnboardingFlow from '@/components/OnboardingFlow'
import ClientProviders from '@/components/ClientProviders'
import ServiceWorkerRegistration from '@/hooks/usePWA'
import { Toaster } from 'sonner'
import { AccessibilityAnnouncer, SkipLink } from '@/hooks/useAccessibility'
import { OfflineIndicator } from '@/hooks/useOfflineQueue'
import QuickAddFloatingBar from '@/components/QuickAddFloatingBar'
import CommandPalette from '@/components/CommandPalette'
import KeyboardShortcuts from '@/components/KeyboardShortcuts'
import SyncStatus from '@/components/SyncStatus'
import UnsavedChangesWarning from '@/components/UnsavedChangesWarning'
import FirstRunToast from '@/components/FirstRunToast'
import ThemeInitializer from '@/components/ThemeInitializer'
import FocusTimerWrapper from '@/components/FocusTimerWrapper'
import { FocusTimerProvider } from '@/hooks/useFocusTimer'
import CookieConsent from '@/components/CookieConsent'
import DrawablySurfaceEnhancer from '@/components/DrawablySurfaceEnhancer'

/* ── V2 Font Stack — Field Notes Visual Language ── */
const caveat = Caveat({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    variable: '--font-caveat',
    display: 'swap',
    preload: false,
})

const patrickHand = Patrick_Hand({
    subsets: ['latin'],
    weight: ['400'],
    variable: '--font-patrick-hand',
    display: 'swap',
    preload: false,
})

const cormorant = Cormorant_Garamond({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600'],
    style: ['normal', 'italic'],
    variable: '--font-display',
    display: 'swap',
    preload: false,
})

const lora = Lora({
    subsets: ['latin'],
    weight: ['400', '500', '600'],
    style: ['normal', 'italic'],
    variable: '--font-body',
    display: 'swap',
    preload: false,
})

const plusJakarta = Plus_Jakarta_Sans({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600', '700'],
    variable: '--font-sans',
    display: 'swap',
    preload: false,
})

const firaCode = Fira_Code({
    subsets: ['latin'],
    weight: ['400', '500'],
    variable: '--font-mono',
    display: 'swap',
    preload: false,
})

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
    userScalable: true,
}

export const metadata: Metadata = {
    title: 'Kadence: The Living Journal',
    description: 'A personal journal that evolves with you. Plan, focus, and grow, one page at a time.',
    manifest: '/manifest.json',
    icons: {
        icon: [
            { url: '/icon.svg', type: 'image/svg+xml' },
            { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        ],
        apple: '/icon-192.png',
    },
    appleWebApp: {
        capable: true,
        statusBarStyle: 'default',
        title: 'Kadence',
    },
    openGraph: {
        title: 'Kadence: The Living Journal',
        description: 'A personal journal that evolves with you.',
        type: 'website',
        images: [{ url: '/icon-512.png', width: 512, height: 512, alt: 'Kadence' }],
    },
    twitter: {
        card: 'summary',
        title: 'Kadence: The Living Journal',
        description: 'A personal journal that evolves with you.',
        images: ['/icon-512.png'],
    },
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body
                className={`${caveat.variable} ${patrickHand.variable} ${cormorant.variable} ${lora.variable} ${plusJakarta.variable} ${firaCode.variable} min-h-screen bg-background text-foreground`}
                style={{ fontFamily: 'var(--font-sans)' }}
            >
                <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
                    <FocusTimerProvider>
                        {/* Accessibility */}
                        <SkipLink />
                        <AccessibilityAnnouncer />
                        <OfflineIndicator />

                        {/* ── App Shell (Sidebar, Main Content, Bottom Dock, FAB) ── */}
                        <AppShell>
                            <KeyboardShortcutsProvider>
                                <ClientProviders>
                                    {children}
                                </ClientProviders>
                            </KeyboardShortcutsProvider>
                        </AppShell>

                        {/* Global overlays */}
                        <CommandPalette />
                        <KeyboardShortcuts />
                        <SyncStatus />
                        <UnsavedChangesWarning />
                        <FirstRunToast />
                        <FocusTimerWrapper />
                        <OnboardingFlow />
                        <ThemeInitializer />
                        <DrawablySurfaceEnhancer />
                        <ServiceWorkerRegistration />
                        <Toaster
                            position="top-center"
                            richColors={false}
                            closeButton
                            toastOptions={{
                                duration: 4000,
                                style: {
                                    padding: '12px 16px',
                                },
                            }}
                        />
                        <CookieConsent />
                    </FocusTimerProvider>

                    {/* SVG Filter Definitions (sketch/wiggle effects) */}
                    <svg
                        className="pointer-events-none absolute h-0 w-0 overflow-hidden"
                        aria-hidden="true"
                        style={{ position: 'absolute', width: 0, height: 0 }}
                    >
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
