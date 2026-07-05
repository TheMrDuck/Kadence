'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { KeyRound, Lock, Eye, EyeOff, ArrowLeft, CheckCircle, XCircle } from 'lucide-react'

function ResetPasswordContent() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const token = searchParams.get('token')

    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)
    const [validatingToken, setValidatingToken] = useState(true)
    const [tokenValid, setTokenValid] = useState(false)

    const [passwordRequirements, setPasswordRequirements] = useState({
        length: false,
        uppercase: false,
        lowercase: false,
        number: false,
        special: false,
    })

    useEffect(() => {
        if (!token) {
            setValidatingToken(false)
            return
        }

        const validateToken = async () => {
            try {
                console.log('[RESET] Validating token:', token.substring(0, 8) + '...')
                const res = await fetch('/api/auth/validate-reset-token', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ token }),
                })
                console.log('[RESET] Validation response status:', res.status)
                const data = await res.json()
                console.log('[RESET] Validation result:', data)
                setTokenValid(data.valid === true)
            } catch (e) {
                console.error('[RESET] Validation error:', e)
                setTokenValid(false)
            } finally {
                setValidatingToken(false)
            }
        }

        validateToken()
    }, [token])

    useEffect(() => {
        setPasswordRequirements({
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[@$!%*?&]/.test(password),
        })
    }, [password])

    const allRequirementsMet = Object.values(passwordRequirements).every(Boolean)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')

        if (!token) {
            setError('Invalid reset link')
            return
        }

        if (!allRequirementsMet) {
            setError('Password does not meet all requirements')
            return
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match')
            return
        }

        setLoading(true)

        try {
            console.log('[RESET] Submitting password reset for token:', token.substring(0, 8) + '...')
            const res = await fetch('/api/auth/forgot-password', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, password }),
            })

            console.log('[RESET] Response status:', res.status)
            const data = await res.json()
            console.log('[RESET] Response data:', { success: data.success, message: data.message })

            if (res.ok && data.success) {
                setSuccess(true)
                setTimeout(() => {
                    router.push('/login')
                }, 3000)
            } else {
                setError(data.message || 'Failed to reset password')
            }
        } catch {
            setError('Something went wrong. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    if (validatingToken) {
        return (
            <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
                    <p className="text-muted-foreground">Validating reset link...</p>
                </div>
            </div>
        )
    }

    if (!token) {
        return (
            <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                    <div className="bg-card border border-border rounded-2xl shadow-lg p-8">
                        <div className="text-center">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-destructive/20 rounded-full mb-4">
                                <XCircle className="w-8 h-8 text-destructive" />
                            </div>
                            <h1 className="text-2xl font-bold mb-2">Invalid Link</h1>
                            <p className="text-muted-foreground mb-6">
                                This password reset link is invalid or has expired.
                            </p>
                            <button
                                onClick={() => router.push('/login')}
                                className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors"
                            >
                                Back to Login
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    if (!tokenValid) {
        return (
            <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                    <div className="bg-card border border-border rounded-2xl shadow-lg p-8">
                        <div className="text-center">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-destructive/20 rounded-full mb-4">
                                <XCircle className="w-8 h-8 text-destructive" />
                            </div>
                            <h1 className="text-2xl font-bold mb-2">Link Expired</h1>
                            <p className="text-muted-foreground mb-6">
                                This password reset link has expired. Please request a new one.
                            </p>
                            <button
                                onClick={() => router.push('/login')}
                                className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors"
                            >
                                Back to Login
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    if (success) {
        return (
            <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                    <div className="bg-card border border-border rounded-2xl shadow-lg p-8">
                        <div className="text-center">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-500/20 rounded-full mb-4">
                                <CheckCircle className="w-8 h-8 text-green-500" />
                            </div>
                            <h1 className="text-2xl font-bold mb-2">Password Reset!</h1>
                            <p className="text-muted-foreground mb-6">
                                Your password has been reset successfully. Redirecting to login...
                            </p>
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
                            <Lock className="w-6 h-6 text-primary" />
                        </div>
                        <h1 className="text-2xl font-bold text-foreground mb-2">
                            Reset Password
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            Create a new secure password
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-semibold text-foreground mb-2">
                                New Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Create a strong password"
                                    className="input-standard pr-12"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-foreground mb-2">
                                Confirm Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Confirm your password"
                                    className="input-standard pr-12"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                            </div>
                        </div>

                        <div className="bg-muted/50 rounded-lg p-4 border border-border">
                            <p className="text-sm font-semibold text-foreground mb-3">Password Requirements:</p>
                            <div className="space-y-2 text-sm">
                                <div className="flex items-center gap-2">
                                    {passwordRequirements.length ? (
                                        <CheckCircle size={16} className="text-green-500" />
                                    ) : (
                                        <XCircle size={16} className="text-muted-foreground" />
                                    )}
                                    <span className={passwordRequirements.length ? 'text-green-600' : 'text-muted-foreground'}>
                                        At least 8 characters
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    {passwordRequirements.uppercase ? (
                                        <CheckCircle size={16} className="text-green-500" />
                                    ) : (
                                        <XCircle size={16} className="text-muted-foreground" />
                                    )}
                                    <span className={passwordRequirements.uppercase ? 'text-green-600' : 'text-muted-foreground'}>
                                        One uppercase letter
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    {passwordRequirements.lowercase ? (
                                        <CheckCircle size={16} className="text-green-500" />
                                    ) : (
                                        <XCircle size={16} className="text-muted-foreground" />
                                    )}
                                    <span className={passwordRequirements.lowercase ? 'text-green-600' : 'text-muted-foreground'}>
                                        One lowercase letter
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    {passwordRequirements.number ? (
                                        <CheckCircle size={16} className="text-green-500" />
                                    ) : (
                                        <XCircle size={16} className="text-muted-foreground" />
                                    )}
                                    <span className={passwordRequirements.number ? 'text-green-600' : 'text-muted-foreground'}>
                                        One number
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    {passwordRequirements.special ? (
                                        <CheckCircle size={16} className="text-green-500" />
                                    ) : (
                                        <XCircle size={16} className="text-muted-foreground" />
                                    )}
                                    <span className={passwordRequirements.special ? 'text-green-600' : 'text-muted-foreground'}>
                                        One special character (@$!%*?&)
                                    </span>
                                </div>
                            </div>
                        </div>

                        {error && (
                            <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-destructive text-sm text-center font-medium">
                                ⚠️ {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading || !allRequirementsMet || password !== confirmPassword}
                            className="w-full py-3 bg-primary hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground text-primary-foreground font-bold rounded-lg transition-all active:scale-95 disabled:cursor-not-allowed shadow-lg"
                        >
                            {loading ? '⏳ Resetting...' : '🔐 Reset Password'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    )
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
                    <p className="text-muted-foreground">Loading...</p>
                </div>
            </div>
        }>
            <ResetPasswordContent />
        </Suspense>
    )
}