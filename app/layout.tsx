import type { Metadata } from 'next'
import { Outfit } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import ThemeToggle from '@/components/ThemeToggle'
import NavigationBar from '@/components/NavigationBar'
import KeyboardShortcutsProvider from '@/components/KeyboardShortcutsProvider'
import OnboardingFlow from '@/components/OnboardingFlow'
import PageTransition from '@/components/PageTransition'
import ServiceWorkerRegistration from '@/hooks/usePWA'
import { Toaster } from 'sonner'

const outfit = Outfit({ subsets: ['latin'] })

export const metadata: Metadata = {
    title: 'Daily Schedule & Student Dashboard',
    description: 'A comprehensive dashboard for students.',
    manifest: '/manifest.json',
    themeColor: '#6366f1',
    viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
    appleWebApp: {
        capable: true,
        statusBarStyle: 'default',
        title: 'EduDash',
    },
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={`${outfit.className} min-h-screen bg-background text-foreground transition-colors duration-300`}>
                <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
                    <div className="flex flex-col min-h-screen">
                        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                            <div className="container flex h-14 items-center justify-between">
                                <div className="flex items-center gap-4 md:gap-6">
                                    <a className="font-bold flex items-center space-x-2" href="/">
                                        🎓 <span className="hidden md:inline">EduDash</span>
                                    </a>
                                    <NavigationBar />
                                </div>
                                <div className="flex items-center gap-2">
                                    <ThemeToggle />
                                </div>
                            </div>
                        </header>
                        <KeyboardShortcutsProvider>
                            <main className="flex-1 container py-6">
                                <PageTransition>
                                    {children}
                                </PageTransition>
                            </main>
                        </KeyboardShortcutsProvider>
                    </div>
                    <OnboardingFlow />
                    <ServiceWorkerRegistration />
                    <Toaster />
                </ThemeProvider>
            </body>
        </html>
    )
}
