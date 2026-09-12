'use client'

import React, { useEffect, useState } from 'react'

export default function WildflowerBloom() {
    const [progress, setProgress] = useState(0) // 0 to 1
    const [loading, setLoading] = useState(true)

    async function fetchProgress() {
        try {
            const res = await fetch('/api/daily-streak?type=status')
            if (res.ok) {
                const data = await res.json()
                if (data.todayProgress) {
                    const total = data.todayProgress.totalTasks || 0
                    const rate = data.todayProgress.completionRate || 0
                    setProgress(total > 0 ? rate : 0)
                }
            }
        } catch (error) {
            console.error('Failed to fetch progress for wildflower:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchProgress()

        window.addEventListener('streakRefresh', fetchProgress)
        window.addEventListener('blockCompleted', fetchProgress)

        return () => {
            window.removeEventListener('streakRefresh', fetchProgress)
            window.removeEventListener('blockCompleted', fetchProgress)
        }
    }, [])

    if (loading) {
        return (
            <div className="w-16 h-16 rounded-full border border-border/10 bg-card/20 animate-pulse flex items-center justify-center">
                <div className="w-4 h-4 bg-primary/20 rounded-full" />
            </div>
        )
    }

    // Determine growth stages based on completion rate
    const stemProgress = Math.min(progress / 0.4, 1) // 0% to 40% completion grows the stem
    const leafProgress = progress >= 0.2 ? Math.min((progress - 0.2) / 0.4, 1) : 0 // 20% to 60% completion sprouts leaves
    const bloomProgress = progress >= 0.5 ? Math.min((progress - 0.5) / 0.5, 1) : 0 // 50% to 100% completion blooms the flower
    const isFullyBloomed = progress >= 0.99

    // Calculate dynamic values for SVG path animations
    const stemStrokeDashoffset = 60 - 60 * stemProgress

    return (
        <div 
            className="relative group flex flex-col items-center justify-center p-2 rounded-lg bg-card/10 select-none pointer-events-auto cursor-help"
            title={`Your Journal Bloom: ${Math.round(progress * 100)}% complete today`}
        >
            {/* Ambient Bloom Glow Aura */}
            {isFullyBloomed && (
                <div className="absolute inset-0 bg-primary/10 rounded-full blur-xl animate-pulse" />
            )}

            <svg 
                width="64" 
                height="80" 
                viewBox="0 0 64 80" 
                fill="none" 
                className="relative z-10 transition-transform duration-200 group-hover:scale-105"
            >
                {/* 1. Lined Sketchy Soil Pot Base */}
                <path 
                    d="M22,70 L42,70 L45,78 L19,78 Z" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="1.2" 
                    className="text-foreground/30 sketchy"
                />
                
                {/* 2. Growing Flower Stem */}
                <path 
                    d="M32,70 Q30,50 33,26" 
                    fill="none" 
                    stroke="hsl(var(--sage) / 0.65)" /* Sage organic green */
                    strokeWidth="2" 
                    strokeLinecap="round"
                    strokeDasharray="60"
                    strokeDashoffset={stemStrokeDashoffset}
                    className="transition-transform duration-1000 ease-out"
                />

                {/* 3. Sprouts / Leaves */}
                {progress >= 0.2 && (
                    <g className="transition-transform duration-700 ease-out" style={{ transformOrigin: '32px 50px' }}>
                        {/* Left Leaf */}
                        <path 
                            d="M31,52 Q21,48 24,42 Q28,45 31,50 Z" 
                            fill="hsl(var(--sage) / 0.45)"
                            stroke="hsl(var(--sage) / 0.65)"
                            strokeWidth="1.2"
                            className="sketchy transition-transform duration-1000"
                            style={{ 
                                transform: `scale(${leafProgress})`,
                                transformOrigin: '31px 52px'
                            }}
                        />
                        {/* Right Leaf */}
                        <path 
                            d="M32,44 Q42,42 40,36 Q35,39 32,42 Z" 
                            fill="hsl(var(--sage) / 0.45)"
                            stroke="hsl(var(--sage) / 0.65)"
                            strokeWidth="1.2"
                            className="sketchy transition-transform duration-1000"
                            style={{ 
                                transform: `scale(${leafProgress})`,
                                transformOrigin: '32px 44px',
                                transitionDelay: '0.2s'
                            }}
                        />
                    </g>
                )}

                {/* 4. Sketched Wildflower Head / Petals */}
                {progress >= 0.5 && (
                    <g 
className="transition-[stroke-dashoffset] duration-1000 ease-out"
                        style={{ 
                            transform: `translate(33px, 26px) scale(${bloomProgress}) rotate(${bloomProgress * 15}deg)`,
                            transformOrigin: '0px 0px'
                        }}
                    >
                        {/* Petals */}
                        <circle cx="0" cy="-8" r="5" fill="hsl(var(--primary) / 0.55)" stroke="hsl(var(--primary))" strokeWidth="1" className="sketchy" />
                        <circle cx="0" cy="8" r="5" fill="hsl(var(--primary) / 0.55)" stroke="hsl(var(--primary))" strokeWidth="1" className="sketchy" />
                        <circle cx="-8" cy="0" r="5" fill="hsl(var(--primary) / 0.55)" stroke="hsl(var(--primary))" strokeWidth="1" className="sketchy" />
                        <circle cx="8" cy="0" r="5" fill="hsl(var(--primary) / 0.55)" stroke="hsl(var(--primary))" strokeWidth="1" className="sketchy" />
                        
                        <circle cx="-6" cy="-6" r="4.5" fill="hsl(var(--primary) / 0.55)" stroke="hsl(var(--primary))" strokeWidth="1" className="sketchy" />
                        <circle cx="6" cy="-6" r="4.5" fill="hsl(var(--primary) / 0.55)" stroke="hsl(var(--primary))" strokeWidth="1" className="sketchy" />
                        <circle cx="-6" cy="6" r="4.5" fill="hsl(var(--primary) / 0.55)" stroke="hsl(var(--primary))" strokeWidth="1" className="sketchy" />
                        <circle cx="6" cy="6" r="4.5" fill="hsl(var(--primary) / 0.55)" stroke="hsl(var(--primary))" strokeWidth="1" className="sketchy" />

                        {/* Central Sketch Core */}
                        <circle cx="0" cy="0" r="5.5" fill="#fef08a" stroke="currentColor" strokeWidth="1.2" className="text-foreground/60 sketchy" />
                    </g>
                )}
            </svg>
            
            {/* Small Handwritten-Style Title */}
            <span className="text-[10px] md:text-sm font-display italic text-muted-foreground/50 mt-1 select-none pointer-events-none">
                {isFullyBloomed ? 'fully bloomed' : `growing (${Math.round(progress * 100)}%)`}
            </span>
        </div>
    )
}
