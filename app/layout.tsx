import { SpeedInsights } from '@vercel/speed-insights/next'

...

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
