'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Mail, ArrowLeft, CheckCircle, Loader2, Copy, Check } from 'lucide-react'

export default function ForgotPasswordPage() {
    const router = useRouter()
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const [resetLink, setResetLink] = useState('')
    const [copied, setCopied] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        if (!email || !email.trim()) {
            setError('Email is required')
            setLoading(false)
            return
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(email.trim())) {
            setError('Please enter a valid email address')
            setLoading(false)
            return
        }

        try {
            const res = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.trim().toLowerCase() }),
            })

            const data = await res.json()

            if (res.ok && data.success) {
                setSuccess(true)
                if (data.resetLink) {
                    setResetLink(data.resetLink)
                }
            } else {
                setError(data.message || 'Something went wrong. Please try again.')
            }
        } catch {
            setError('Something went wrong. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    if (success) {
        return (
            <div className="min-h-screen bg-background text-foreground transition-colors duration-300 flex flex-col items-center justify-center p-4">
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
                    <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-secondary/10 rounded-full blur-3xl" />
                </div>

                <div className="w-full max-w-md relative z-10">
                    <div className="bg-card border border-border rounded-2xl shadow-lg p-8">
                        <div className="text-center">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-500/20 rounded-full mb-4">
                                <CheckCircle className="w-8 h-8 text-green-500" />
                            </div>
                            <h1 className="text-2xl font-bold text-foreground mb-2">Reset Link Generated</h1>
                            <p className="text-muted-foreground mb-4">
                                Copy the reset link below and send it to yourself through another channel (WhatsApp, SMS, etc.) if email does not arrive.
                            </p>
                            {resetLink && (
                                <div className="mt-4 p-4 bg-muted/50 border border-border rounded-lg">
                                    <p className="text-xs text-muted-foreground mb-2">Reset Link:</p>
                                    <div className="flex items-center gap-2">
                                        <a href={resetLink} className="text-primary text-sm break-all hover:underline flex-1">
                                            {resetLink}
                                        </a>
                                        <button
                                            onClick={() => {
                                                navigator.clipboard.writeText(resetLink)
                                                setCopied(true)
                                                setTimeout(() => setCopied(false), 2000)
                                            }}
                                            className="p-2 hover:bg-muted rounded-lg transition-colors flex-shrink-0"
                                            title="Copy link"
                                        >
                                            {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
                                        </button>
                                    </div>
                                    {copied && <p className="text-green-500 text-xs mt-2">Copied to clipboard!</p>}
                                </div>
                            )}
                            <button
                                onClick={() => router.push('/login')}
                                className="mt-6 px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors"
                            >
                                Back to Login
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-background text-foreground transition-colors duration-300 flex flex-col items-center justify-center p-4">
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-secondary/10 rounded-full blur-3xl" />
            </div>

            <div className="w-full max-w-md relative z-10">
                <button
                    onClick={() => router.push('/login')}
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
                >
                    <ArrowLeft size={18} />
                    <span className="text-sm font-medium">Back to Login</span>
                </button>

                <div className="bg-card border border-border rounded-2xl shadow-lg p-8">
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-14 h-14 bg-primary/20 border border-primary/30 rounded-xl mb-4">
                            <Mail className="w-6 h-6 text-primary" />
                        </div>
                        <h1 className="text-2xl font-bold text-foreground mb-2">
                            Forgot Password?
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            Enter your email to receive a reset link
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-semibold text-foreground mb-2">
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                className="w-full px-4 py-3 bg-muted text-foreground placeholder-muted-foreground border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                                required
                            />
                        </div>

                        {error && (
                            <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-destructive text-sm text-center font-medium">
                                ⚠️ {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 bg-primary hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground text-primary-foreground font-bold rounded-lg transition-all active:scale-95 disabled:cursor-not-allowed shadow-lg flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Sending...
                                </>
                            ) : (
                                '📧 Send Reset Link'
                            )}
                        </button>
                    </form>

                    <div className="mt-6 p-4 bg-muted/30 border border-border rounded-lg">
                        <p className="text-xs text-muted-foreground text-center">
                            If an account exists, you'll receive a password reset link within a few minutes. The link expires after 1 hour.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}