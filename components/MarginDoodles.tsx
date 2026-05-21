'use client'

import React from 'react'

export default function MarginDoodles() {
    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-10">
            {/* 1. Pencil & Stars Doodle - Top Left (floating near Todo list) */}
            <div 
                className="absolute left-2 top-[120px] hidden lg:block pointer-events-auto cursor-help transition-all duration-300 hover:scale-110"
                title="Sharpen your mind!"
            >
                <svg className="w-10 h-10 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                    {/* Sketchy Pencil Body */}
                    <path d="M5 35 L12 28 L10 26 L3 33 Z" />
                    <path d="M12 28 L30 10 L28 8 L10 26 Z" />
                    <path d="M30 10 L34 6 C35 5, 37 5, 38 6 C39 7, 39 9, 38 10 L34 14 Z" strokeLinecap="round" />
                    <path d="M5 35 L3 37 L7 35 Z" fill="currentColor" />
                    {/* Star/Sparkles */}
                    <path d="M30 20 L31 18 L33 20 L31 22 Z" />
                    <path d="M34 26 L35 25 L36 26 L35 27 Z" />
                </svg>
            </div>

            {/* 2. Coffee Mug - Mid Left (floats near Focus timer) */}
            <div 
                className="absolute left-2 top-[380px] hidden lg:block pointer-events-auto cursor-help transition-all duration-300 hover:scale-110"
                title="Time for a focus session!"
            >
                <svg className="w-10 h-10 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                    {/* Mug body */}
                    <path d="M10 14 C10 14, 10 32, 10 32 C10 34, 12 36, 15 36 C18 36, 22 36, 25 36 C28 36, 30 34, 30 32 C30 32, 30 14, 30 14 Z" />
                    {/* Rim */}
                    <ellipse cx="20" cy="14" rx="10" ry="2" />
                    {/* Handle */}
                    <path d="M30 18 C33 18, 35 20, 35 23 C35 26, 33 28, 30 28" />
                    {/* Steam rising */}
                    <path d="M16 10 C17 8, 15 6, 16 4" strokeLinecap="round" />
                    <path d="M20 11 C21 9, 19 7, 20 5" strokeLinecap="round" />
                    <path d="M24 10 C25 8, 23 6, 24 4" strokeLinecap="round" />
                </svg>
            </div>

            {/* 3. Stack of Books - Lower Right (floats near Schedule) */}
            <div 
                className="absolute right-3 top-[650px] hidden lg:block pointer-events-auto cursor-help transition-all duration-300 hover:scale-110"
                title="Keep learning daily!"
            >
                <svg className="w-12 h-12 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                    {/* Bottom Book */}
                    <path d="M6 32 H32 C34 32, 34 35, 32 35 H8 C6 35, 6 32, 6 32 Z" />
                    <path d="M6 32 V26 H32 V32" />
                    {/* Middle Book */}
                    <path d="M8 26 H30 C32 26, 32 29, 30 29 H10 C8 29, 8 26, 8 26 Z" />
                    <path d="M8 26 V21 H30 V26" />
                    {/* Top tilted Book */}
                    <path d="M11 21 L28 16 C30 15, 31 17, 29 19 L13 24 C11 25, 10 23, 11 21 Z" />
                </svg>
            </div>

            {/* 4. Sketched Lightbulb - Bottom Left (floats near Analytics/Insights) */}
            <div 
                className="absolute left-3 top-[920px] hidden lg:block pointer-events-auto cursor-help transition-all duration-300 hover:scale-110"
                title="Aha! An insight!"
            >
                <svg className="w-10 h-10 text-primary/45 sketchy-hover" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5">
                    {/* Bulb globe */}
                    <path d="M12 18 C12 11, 28 11, 28 18 C28 22, 25 24, 24 27 H16 C15 24, 12 22, 12 18 Z" />
                    {/* Bulb base */}
                    <path d="M16 27 H24 M17 30 H23 M19 33 H21" strokeLinecap="round" />
                    {/* Filament */}
                    <path d="M18 18 L20 15 L22 18" />
                    {/* Rays */}
                    <path d="M20 6 V8 M9 11 L11 12 M6 18 H8 M9 25 L11 24 M31 11 L29 12 M34 18 H32 M31 25 L29 24" />
                </svg>
            </div>
        </div>
    )
}
