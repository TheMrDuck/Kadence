import React from 'react'

interface KadenceLogoProps extends React.SVGProps<SVGSVGElement> {
    size?: number
    className?: string
    showBadge?: boolean
}

export default function KadenceLogo({
    size = 32,
    className = '',
    showBadge = true,
    ...props
}: KadenceLogoProps) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 100 100"
            width={size}
            height={size}
            role="img"
            aria-label="Kadence Logo - The Cadence Arc"
            className={className}
            {...props}
        >
            <defs>
                <linearGradient id="k-arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#D96332" />
                    <stop offset="100%" stopColor="#B84218" />
                </linearGradient>
                <linearGradient id="k-gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#E2B159" />
                    <stop offset="100%" stopColor="#C48B2C" />
                </linearGradient>
                <filter id="k-subtle-shadow" x="-10%" y="-10%" width="120%" height="120%">
                    <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#211812" floodOpacity="0.16" />
                </filter>
                <style>{`
                    .cadence-logo-bg { fill: #FAF6EE; stroke: #E5DEC9; }
                    .cadence-logo-dash { stroke: #D4C8AE; }
                    .cadence-logo-spine { fill: #241E19; }
                    .cadence-pearl-stroke { stroke: #FAF6EE; }
                    :is(.dark, [data-theme="dark"]) .cadence-logo-bg { fill: #261F1A; stroke: #483B2E; }
                    :is(.dark, [data-theme="dark"]) .cadence-logo-dash { stroke: #68533F; }
                    :is(.dark, [data-theme="dark"]) .cadence-logo-spine { fill: #F5EFE4; }
                    :is(.dark, [data-theme="dark"]) .cadence-pearl-stroke { stroke: #261F1A; }
                `}</style>
            </defs>

            {/* Background Base Badge (Soft Rounded Square) */}
            {showBadge && (
                <rect
                    x="4"
                    y="4"
                    width="92"
                    height="92"
                    rx="22"
                    className="cadence-logo-bg"
                    strokeWidth="1.5"
                />
            )}

            {/* Solar Day Arc Trace */}
            <path
                d="M 18 78 C 22 42, 54 20, 82 26"
                fill="none"
                className="cadence-logo-dash"
                strokeWidth="2.2"
                strokeDasharray="3 3"
            />

            {/* Metronomic Rhythm Arc */}
            <path
                d="M 34 50 C 50 36, 68 28, 80 22"
                fill="none"
                stroke="url(#k-gold-grad)"
                strokeWidth="3.2"
                strokeLinecap="round"
            />

            {/* Architectural 'K' Monogram */}
            <g filter="url(#k-subtle-shadow)">
                {/* Vertical Spine / Quill Stem */}
                <path
                    d="M 28 22 C 30 22, 33 24, 33 28 L 33 72 C 33 76, 30 78, 28 78 L 38 78 C 36 78, 33 76, 33 72 L 33 28 C 33 24, 36 22, 38 22 Z"
                    className="cadence-logo-spine"
                />
                {/* Center Nib Accent */}
                <circle cx="33" cy="50" r="3.5" fill="url(#k-arc-grad)" />

                {/* Upper Cadence Arc Arm */}
                <path
                    d="M 33 50 C 44 46, 56 36, 73 22 C 67 36, 58 47, 46 54 Z"
                    fill="url(#k-arc-grad)"
                />

                {/* Lower Momentum Arm */}
                <path
                    d="M 43 51 C 53 58, 64 68, 75 78 C 66 78, 54 71, 33 54 Z"
                    className="cadence-logo-spine"
                />

                {/* Focal Solar Pearl */}
                <circle
                    cx="73"
                    cy="22"
                    r="4.5"
                    fill="url(#k-gold-grad)"
                    className="cadence-pearl-stroke"
                    strokeWidth="1.5"
                />
            </g>
        </svg>
    )
}
