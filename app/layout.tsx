import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import ThemeToggle from '@/components/ThemeToggle'
import { SpeedInsights } from '@vercel/speed-insights/next'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
    title: 'Daily Tracking Dashboard',
    description: 'Personal daily tracking dashboard for university schedule, prayer times, exams, language learning, and technical courses',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en">
            <body className={inter.className}>
                <ThemeProvider>
                    {children}
                    <SpeedInsights />
                    <ThemeToggle />
                </ThemeProvider>
            </body>
        </html>
    )
}
