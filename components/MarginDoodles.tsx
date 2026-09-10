'use client'

import React from 'react'
import { usePathname } from 'next/navigation'

export default function MarginDoodles() {
    const pathname = usePathname()

    // Margin doodles are desktop-only — they consume too much horizontal space on mobile
    // The CSS already hides them via @media, but returning null on mobile is cleaner
    // Note: we use the wrapper div trick to avoid SSR hydration issues

    if (pathname === '/focus') {
        return (
            <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-10">
                {/* Coffee Mug - Top Left */}
                <div 
                    className="absolute left-2 top-[120px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                    title="Keep focused!"
                >
                    <svg className="w-12 h-12 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M10 14 C10 14, 10 32, 10 32 C10 34, 12 36, 15 36 C18 36, 22 36, 25 36 C28 36, 30 34, 30 32 C30 32, 30 14, 30 14 Z" />
                        <ellipse cx="20" cy="14" rx="10" ry="2" />
                        <path d="M30 18 C33 18, 35 20, 35 23 C35 26, 33 28, 30 28" />
                        <path d="M16 10 C17 8, 15 6, 16 4" strokeLinecap="round" />
                        <path d="M20 11 C21 9, 19 7, 20 5" strokeLinecap="round" />
                    </svg>
                </div>

                {/* Hourglass - Upper Right */}
                <div 
                    className="absolute right-3 top-[220px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                    title="Time is ticking!"
                >
                    <svg className="w-12 h-12 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M10 8 H30 M10 32 H30" strokeLinecap="round" />
                        <path d="M12 8 C12 16, 18 20, 18 20 C18 20, 12 24, 12 32" strokeLinecap="round" />
                        <path d="M28 8 C28 16, 22 20, 22 20 C22 20, 28 24, 28 32" strokeLinecap="round" />
                        <path d="M14 12 H26 L20 20 Z" fill="currentColor" fillOpacity="0.2" />
                        <path d="M16 30 C16 30, 20 24, 24 30 Z" fill="currentColor" fillOpacity="0.2" />
                        <circle cx="20" cy="23" r="1" fill="currentColor" />
                        <circle cx="20" cy="26" r="1" fill="currentColor" />
                    </svg>
                </div>
            </div>
        )
    }

    if (pathname === '/goals') {
        return (
            <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-10">
                {/* Archer's Target - Top Left */}
                <div 
                    className="absolute left-2 top-[120px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                    title="Aim high!"
                >
                    <svg className="w-12 h-12 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <circle cx="20" cy="20" r="16" />
                        <circle cx="20" cy="20" r="11" />
                        <circle cx="20" cy="20" r="6" />
                        <path d="M4 36 L16 24" strokeLinecap="round" />
                        <path d="M13 24 H17 V28" fill="currentColor" />
                        <path d="M3 37 L6 34" strokeLinecap="round" />
                    </svg>
                </div>

                {/* Mountain Flag - Upper Right */}
                <div 
                    className="absolute right-3 top-[220px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                    title="Reach the summit!"
                >
                    <svg className="w-12 h-12 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M6 34 L18 12 L30 34 Z" strokeLinejoin="round" />
                        <path d="M22 34 L28 22 L36 34 Z" strokeLinejoin="round" />
                        <path d="M18 12 V4" />
                        <path d="M18 4 L26 8 L18 12 Z" fill="currentColor" fillOpacity="0.3" />
                        <path d="M30 14 C32 14, 33 12, 32 10 C31 8, 28 9, 27 11 C26 9, 23 10, 24 12 Z" />
                    </svg>
                </div>
            </div>
        )
    }

    if (pathname === '/settings') {
        return (
            <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-10">
                {/* Wobbly Gears - Top Left */}
                <div 
                    className="absolute left-2 top-[120px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                    title="Tune up!"
                >
                    <svg className="w-12 h-12 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <circle cx="16" cy="16" r="8" />
                        <circle cx="16" cy="16" r="3" />
                        <path d="M16 5 V8 M16 24 V27 M5 16 H8 M24 16 H27 M8 8 L10 10 M22 22 L24 24 M8 24 L10 22 M22 8 L24 10" />
                        <circle cx="28" cy="28" r="6" />
                        <circle cx="28" cy="28" r="2" />
                        <path d="M28 20 V22 M28 34 V36 M20 28 H22 M34 28 H36" />
                    </svg>
                </div>

                {/* Quill Pen - Upper Right */}
                <div 
                    className="absolute right-3 top-[220px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                    title="Ink your schedule!"
                >
                    <svg className="w-12 h-12 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M32 6 C28 10, 16 22, 12 28 L8 32 L12 28 C18 24, 30 12, 32 6 Z" strokeLinecap="round" />
                        <path d="M8 32 L6 34" strokeLinecap="round" strokeWidth="2.5" />
                        <path d="M26 10 C24 12, 25 14, 23 15 M20 16 C18 18, 19 20, 17 21" strokeLinecap="round" />
                        <path d="M6 34 C6 34, 4 36, 4 38 H10 C10 36, 8 34, 8 34 Z" fill="currentColor" fillOpacity="0.2" />
                    </svg>
                </div>
            </div>
        )
    }

    if (pathname === '/week') {
        return (
            <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-10">
                {/* Wobbly Calendar Grid - Top Left */}
                <div 
                    className="absolute left-2 top-[120px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                    title="Plan your week!"
                >
                    <svg className="w-12 h-12 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="6" y="8" width="28" height="26" rx="3" />
                        <path d="M6 16 H34 M14 8 V34 M26 8 V34" />
                        <path d="M10 6 V10 M30 6 V10" strokeWidth="2" strokeLinecap="round" />
                        <circle cx="20" cy="21" r="2" fill="currentColor" />
                        <circle cx="30" cy="28" r="2" fill="currentColor" />
                        <path d="M9 20 L11 22 L13 18" strokeLinecap="round" />
                    </svg>
                </div>

                {/* Sketched Pencil - Upper Right */}
                <div 
                    className="absolute right-3 top-[220px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                    title="Sketch it out!"
                >
                    <svg className="w-12 h-12 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M6 34 L12 28 L10 26 L4 32 Z" />
                        <path d="M12 28 L32 8 L28 4 L8 24 Z" />
                        <path d="M32 8 L36 4 L32 0 L28 4 Z" />
                        <path d="M4 32 L2 35 L5 33 Z" fill="currentColor" />
                    </svg>
                </div>
            </div>
        )
    }

    if (pathname === '/analytics' || pathname === '/stats') {
        return (
            <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-10">
                {/* Magnifying Glass - Top Left */}
                <div 
                    className="absolute left-2 top-[120px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                    title="Analyze your data!"
                >
                    <svg className="w-12 h-12 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <circle cx="16" cy="16" r="10" />
                        <path d="M23 23 L34 34" strokeWidth="2.5" strokeLinecap="round" />
                        <path d="M12 12 A 5 5 0 0 1 18 10" strokeLinecap="round" />
                    </svg>
                </div>

                {/* Glowing Lightbulb - Upper Right */}
                <div 
                    className="absolute right-3 top-[220px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                    title="Bright insights!"
                >
                    <svg className="w-12 h-12 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M12 18 C12 11, 28 11, 28 18 C28 22, 25 24, 24 27 H16 C15 24, 12 22, 12 18 Z" />
                        <path d="M16 27 H24 M17 30 H23 M19 33 H21" strokeLinecap="round" />
                        <path d="M18 18 L20 15 L22 18" />
                        <path d="M20 5 V7 M8 11 L10 12 M5 18 H7 M8 25 L10 24 M32 11 L30 12 M35 18 H33 M32 25 L30 24" strokeWidth="2" />
                    </svg>
                </div>
            </div>
        )
    }

    // Default: Main Dashboard 4 Margin Doodles
    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-10">
            {/* 1. Pencil & Stars Doodle - Top Left */}
            <div 
                className="absolute left-2 top-[120px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                title="Sharpen your mind!"
            >
                <svg className="w-10 h-10 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M5 35 L12 28 L10 26 L3 33 Z" />
                    <path d="M12 28 L30 10 L28 8 L10 26 Z" />
                    <path d="M30 10 L34 6 C35 5, 37 5, 38 6 C39 7, 39 9, 38 10 L34 14 Z" strokeLinecap="round" />
                    <path d="M5 35 L3 37 L7 35 Z" fill="currentColor" />
                    <path d="M30 20 L31 18 L33 20 L31 22 Z" />
                    <path d="M34 26 L35 25 L36 26 L35 27 Z" />
                </svg>
            </div>

            {/* 2. Coffee Mug - Mid Left */}
            <div 
                className="absolute left-2 top-[380px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                title="Time for a focus session!"
            >
                <svg className="w-10 h-10 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M10 14 C10 14, 10 32, 10 32 C10 34, 12 36, 15 36 C18 36, 22 36, 25 36 C28 36, 30 34, 30 32 C30 32, 30 14, 30 14 Z" />
                    <ellipse cx="20" cy="14" rx="10" ry="2" />
                    <path d="M30 18 C33 18, 35 20, 35 23 C35 26, 33 28, 30 28" />
                    <path d="M16 10 C17 8, 15 6, 16 4" strokeLinecap="round" />
                    <path d="M20 11 C21 9, 19 7, 20 5" strokeLinecap="round" />
                    <path d="M24 10 C25 8, 23 6, 24 4" strokeLinecap="round" />
                </svg>
            </div>

            {/* 3. Stack of Books - Lower Right */}
            <div 
                className="absolute right-3 top-[650px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                title="Keep learning daily!"
            >
                <svg className="w-12 h-12 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M6 32 H32 C34 32, 34 35, 32 35 H8 C6 35, 6 32, 6 32 Z" />
                    <path d="M6 32 V26 H32 V32" />
                    <path d="M8 26 H30 C32 26, 32 29, 30 29 H10 C8 29, 8 26, 8 26 Z" />
                    <path d="M8 26 V21 H30 V26" />
                    <path d="M11 21 L28 16 C30 15, 31 17, 29 19 L13 24 C11 25, 10 23, 11 21 Z" />
                </svg>
            </div>

            {/* 4. Sketched Lightbulb - Bottom Left */}
            <div 
                className="absolute left-3 top-[920px] hidden lg:block pointer-events-auto cursor-help transition-transform duration-300 hover:scale-110"
                title="Aha! An insight!"
            >
                <svg className="w-10 h-10 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M12 18 C12 11, 28 11, 28 18 C28 22, 25 24, 24 27 H16 C15 24, 12 22, 12 18 Z" />
                    <path d="M16 27 H24 M17 30 H23 M19 33 H21" strokeLinecap="round" />
                    <path d="M18 18 L20 15 L22 18" />
                    <path d="M20 6 V8 M9 11 L11 12 M6 18 H8 M9 25 L11 24 M31 11 L29 12 M34 18 H32 M31 25 L29 24" />
                </svg>
            </div>
        </div>
    )
}

