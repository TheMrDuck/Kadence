import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import ThemeToggle from '@/components/ThemeToggle'
import NavigationBar from '@/components/NavigationBar'
import { Toaster } from 'sonner'
import SpeedInsightsWrapper from '@/components/SpeedInsightsWrapper'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
    title: 'Daily Schedule & Student Dashboard',
    description: 'A comprehensive dashboard for students.',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={`${inter.className} min-h-screen bg-background text-foreground transition-colors duration-300`}>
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
                        <main className="flex-1 container py-6">
                            {children}
                        </main>
                    </div>
                    <Toaster />
                    <SpeedInsightsWrapper />
                </ThemeProvider>
            </body>
        </html>
    )
}
