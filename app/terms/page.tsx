import Link from 'next/link'

export default function TermsPage() {
    return (
        <main className="min-h-dvh bg-background text-foreground flex items-center justify-center px-6">
            <div className="max-w-2xl w-full">
                <h1 className="type-display mb-4">Terms of Service</h1>
                <div className="journal-card paper-grain p-6 space-y-4">
                    <p className="type-body">
                        By using Kadence, you agree to use the service responsibly and in compliance with applicable laws.
                    </p>
                    <p className="type-body">
                        You retain ownership of all content you create within the app. We do not claim any rights
                        to your goals, journal entries, or personal data.
                    </p>
                    <p className="type-body">
                        The service is provided as-is. We strive for reliability but do not guarantee uninterrupted
                        access or error-free operation.
                    </p>
                    <p className="type-body">
                        We may update these terms periodically. Continued use of the app after changes constitutes
                        acceptance of the updated terms.
                    </p>
                    <div className="pt-4 border-t border-border/40">
                        <Link href="/" className="text-primary hover:text-primary/80 text-sm">
                            ← Back to Kadence
                        </Link>
                    </div>
                </div>
            </div>
        </main>
    )
}
