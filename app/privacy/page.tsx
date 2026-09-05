import Link from 'next/link'

export default function PrivacyPage() {
    return (
        <main className="min-h-dvh bg-background text-foreground flex items-center justify-center px-6">
            <div className="max-w-2xl w-full">
                <h1 className="type-display mb-4">Privacy Policy</h1>
                <div className="journal-card paper-grain p-6 space-y-4">
                    <p className="type-body">
                        Kadence respects your privacy. We collect only the data necessary to operate the app:
                        account credentials, goals, schedules, focus sessions, and journal entries.
                    </p>
                    <p className="type-body">
                        We do not sell your data. We do not share your data with third parties except to provide
                        core functionality (authentication, database hosting, email delivery).
                    </p>
                    <p className="type-body">
                        You may request deletion of your account and all associated data at any time from Settings.
                    </p>
                    <p className="type-body">
                        For questions, contact us through the app or at the email address associated with your account.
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
