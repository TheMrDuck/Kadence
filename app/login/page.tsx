'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogIn, UserPlus } from 'lucide-react'

export default function LoginPage() {
    const [mode, setMode] = useState<'login' | 'signup'>('login')
    const [pin, setPin] = useState('')
    const [email, setEmail] = useState('')
    const [name, setName] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    pin,
                    email: mode === 'signup' ? email : undefined,
                    name: mode === 'signup' ? name : undefined,
                }),
            })

            const data = await res.json()

            if (res.ok && data.success) {
                router.push('/')
                router.refresh()
            } else {
                setError(data.message || 'Authentication failed')
            }
        } catch (err) {
            setError('Something went wrong. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 flex flex-col items-center justify-center p-4">
            {/* Background glow effects */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" />
                <div className="absolute top-1/2 right-1/4 w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" />
            </div>

            <div className="w-full max-w-md relative z-10">
                <div className="bg-white/95 backdrop-blur rounded-2xl shadow-2xl border border-white/20 p-8 animate-slide-up">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="inline-block p-3 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl mb-4">
                            <span className="text-2xl">🎯</span>
                        </div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
                            Learning OS
                        </h1>
                        <p className="text-gray-600 text-sm">
                            Track, Collaborate, Compete & Achieve
                        </p>
                    </div>

                    {/* Mode Tabs */}
                    <div className="flex gap-3 mb-8 bg-gray-100 p-1 rounded-lg">
                        <button
                            onClick={() => {
                                setMode('login')
                                setError('')
                            }}
                            className={`flex-1 py-2 rounded-md font-medium transition flex items-center justify-center gap-2 text-sm ${
                                mode === 'login'
                                    ? 'bg-white text-blue-600 shadow-sm'
                                    : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            <LogIn size={16} />
                            Sign In
                        </button>
                        <button
                            onClick={() => {
                                setMode('signup')
                                setError('')
                            }}
                            className={`flex-1 py-2 rounded-md font-medium transition flex items-center justify-center gap-2 text-sm ${
                                mode === 'signup'
                                    ? 'bg-white text-purple-600 shadow-sm'
                                    : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            <UserPlus size={16} />
                            New User
                        </button>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {mode === 'signup' && (
                            <>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Full Name
                                    </label>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="John Doe"
                                        className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                        required={mode === 'signup'}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Email Address
                                    </label>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="you@example.com"
                                        className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                                        required={mode === 'signup'}
                                    />
                                </div>
                            </>
                        )}

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Access PIN
                            </label>
                            <input
                                type="password"
                                value={pin}
                                onChange={(e) => setPin(e.target.value)}
                                placeholder="••••••••"
                                className="w-full text-center text-2xl tracking-widest px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                maxLength={8}
                                autoFocus
                                required
                            />
                            <p className="text-xs text-gray-500 mt-1.5">
                                Get your PIN from your instructor
                            </p>
                        </div>

                        {error && (
                            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm text-center animate-shake">
                                ⚠️ {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading || !pin}
                            className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-400 text-white font-bold rounded-lg transition-all active:scale-95 disabled:cursor-not-allowed shadow-lg"
                        >
                            {loading
                                ? '⏳ Processing...'
                                : mode === 'login'
                                  ? '🔓 Unlock Dashboard'
                                  : '✨ Create Account'}
                        </button>
                    </form>

                    {/* Info Section */}
                    <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-100">
                        <h3 className="font-semibold text-gray-900 mb-2 text-sm">✨ What's Inside?</h3>
                        <ul className="text-xs text-gray-700 space-y-1">
                            <li>📚 8-week graduation plan with 280+ tasks</li>
                            <li>👥 Collaborate with peers & compare solutions</li>
                            <li>🏆 Compete for wins & build achievements</li>
                            <li>📊 Track progress with advanced analytics</li>
                            <li>🎯 Gamification with streaks & rewards</li>
                        </ul>
                    </div>

                    {/* Footer */}
                    <p className="text-xs text-gray-500 text-center mt-6">
                        Secure authentication • No password needed • PIN-based access
                    </p>
                </div>
            </div>
        </div>
    )
}
