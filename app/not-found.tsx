import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Page not found — Kadence',
}

export default function NotFound() {
    return (
        <main className="min-h-dvh bg-background text-foreground flex items-center justify-center px-6">
            <div className="max-w-md w-full text-center">
                <p className="type-overline mb-2" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    Lost page
                </p>
                <h1 className="journal-page-date" aria-label="Error 404">
                    404
                </h1>
                <p className="journal-page-entry-line mt-2">
                    This page was never written — or it was torn out long ago.
                </p>

                <div className="rule-line my-8" aria-hidden="true" />

                <Link href="/" className="btn btn-primary">
                    <span>Return to today&rsquo;s page</span>
                </Link>
            </div>
        </main>
    )
}
