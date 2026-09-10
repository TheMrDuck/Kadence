'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Mail, ArrowLeft, CheckCircle, Loader2, Shield } from 'lucide-react'

export default function ForgotPasswordPage() {
    const router = useRouter()
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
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
            } else {
                setError(data.message || 'Something went wrong.')
            }
        } catch {
            setError('Something went wrong. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    if (success) {
        return (
            <div className="min-h-dvh bg-background text-foreground flex flex-col items-center justify-center p-4">
                <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-hover p-6 md:p-8 animate-fade-in">
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-14 h-14 bg-verdigris/20 rounded-full mb-3">
                            <CheckCircle className="w-7 h-7 text-green-500" />
                        </div>
                        <h1 className="text-xl md:text-2xl font-bold text-foreground mb-2">Check Your Email</h1>
                        <p className="text-sm text-muted-foreground mb-3">If an account exists with that email, we&apos;ve sent a password reset link.</p>
                        <p className="text-sm text-muted-foreground mb-5">The link expires in 1 hour. Check spam if you don&apos;t see it.</p>
                        <button onClick={() => router.push('/login')} className="px-5 py-2 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 text-sm">Back to Login</button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-dvh bg-background text-foreground flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-md relative z-10">
                <button onClick={() => router.push('/login')} className="flex items-center gap-1.5 text-foreground hover:text-foreground mb-4 transition-colors">
                    <ArrowLeft size={14} /> <span className="text-sm font-medium">Back to Login</span>
                </button>
                <div className="bg-card border border-border rounded-2xl shadow-hover p-6 md:p-8 animate-fade-in">
                    <div className="text-center mb-6">
                        <div className="inline-flex items-center justify-center w-12 h-12 bg-primary/20 border border-primary/30 rounded-xl mb-3">
                            <Mail className="w-5 h-5 text-primary" />
                        </div>
                        <h1 className="text-xl md:text-2xl font-bold text-foreground mb-1">Forgot Password?</h1>
                        <p className="text-sm text-muted-foreground">Enter your email to receive a reset link</p>
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                        <div>
                            <label htmlFor="email" className="block text-sm font-semibold text-foreground mb-1.5">Email Address</label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                className={`w-full bg-muted border rounded-xl text-sm px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary transition-colors ${
                                    error ? 'border-destructive focus:ring-destructive' : 'border-border'
                                }`}
                                aria-invalid={!!error}
                                aria-describedby={error ? 'email-error' : undefined}
                                disabled={loading}
                                required
                                autoComplete="email"
                            />
                            {error && (
                                <p id="email-error" className="text-sm text-destructive mt-1.5" role="alert">{error}</p>
                            )}
                            {!error && (
                                <p className="text-sm text-muted-foreground mt-1.5">We&apos;ll send a reset link to this address</p>
                            )}
                        </div>
                        <button type="submit" disabled={loading}
                            className="w-full py-3 bg-primary hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground text-primary-foreground font-bold rounded-xl transition-[colors,transform] active:scale-95 disabled:cursor-not-allowed shadow-hover text-sm flex items-center justify-center gap-2">
                            {loading ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                                    <span>Sending...</span>
                                </>
                            ) : 'Send Reset Link'}
                        </button>
                    </form>
                    <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mt-6 pt-4 border-t border-border">
                        <Shield size={14} aria-hidden="true" />
                        <span>Secure, encrypted process</span>
                    </div>
                </div>
            </div>
        </div>
    )
}