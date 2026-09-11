import type { Config } from 'tailwindcss'

const config: Config = {
    darkMode: 'class',
    content: [
        './pages/**/*.{js,ts,jsx,tsx,mdx}',
        './components/**/*.{js,ts,jsx,tsx,mdx}',
        './app/**/*.{js,ts,jsx,tsx,mdx}',
    ],
    theme: {
        container: {
            center: true,
            padding: '2rem',
            screens: { '2xl': '1400px' },
        },
        extend: {
            fontFamily: {
                // V2 — Field Notes typography
                display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
                body:    ['"Lora"', 'Georgia', 'serif'],
                serif:   ['"Cormorant Garamond"', 'Georgia', 'serif'],  // compat alias
                sans:    ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
                ui:      ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
                mono:    ['"Fira Code"', '"JetBrains Mono"', 'monospace'],
            },
            colors: {
                border:     'hsl(var(--border))',
                input:      'hsl(var(--input))',
                ring:       'hsl(var(--ring))',
                background: 'hsl(var(--background))',
                foreground: 'hsl(var(--foreground))',
                primary: {
                    DEFAULT:    'hsl(var(--primary))',
                    foreground: 'hsl(var(--primary-foreground))',
                },
                secondary: {
                    DEFAULT:    'hsl(var(--secondary))',
                    foreground: 'hsl(var(--secondary-foreground))',
                },
                destructive: {
                    DEFAULT:    'hsl(var(--destructive))',
                    foreground: 'hsl(var(--destructive-foreground))',
                },
                muted: {
                    DEFAULT:    'hsl(var(--muted))',
                    foreground: 'hsl(var(--muted-foreground))',
                },
                accent: {
                    DEFAULT:    'hsl(var(--accent))',
                    foreground: 'hsl(var(--accent-foreground))',
                },
                popover: {
                    DEFAULT:    'hsl(var(--popover))',
                    foreground: 'hsl(var(--popover-foreground))',
                },
                card: {
                    DEFAULT:    'hsl(var(--card))',
                    foreground: 'hsl(var(--card-foreground))',
                },
                // V2 semantic palette tokens
                sienna:    'hsl(var(--sienna))',
                verdigris: {
                    DEFAULT: 'hsl(var(--verdigris))',
                    foreground: 'hsl(var(--verdigris-foreground))',
                },
                ochre:     'hsl(var(--ochre))',
                madder:    'hsl(var(--madder))',
                scrim:     'hsl(var(--scrim) / <alpha-value>)',
            },
            borderRadius: {
                xs:  '2px',
                sm:  '6px',
                DEFAULT: '10px',
                md:  '10px',
                lg:  '16px',
                xl:  '24px',
                '2xl': '32px',
                full: '9999px',
                // Legacy compat
                'tailwind-lg': 'var(--radius)',
                'tailwind-md': 'calc(var(--radius) - 2px)',
                'tailwind-sm': 'calc(var(--radius) - 4px)',
            },
            spacing: {
                '18': '4.5rem',
                '22': '5.5rem',
            },
            boxShadow: {
                'xs':      'var(--shadow-xs)',
                'resting': 'var(--shadow-resting)',
                'hover':   'var(--shadow-hover)',
                'modal':   'var(--shadow-modal)',
                'note':    'var(--shadow-note)',
                'fab':     'var(--shadow-fab)',
            },
            keyframes: {
                // Accordion (for Radix UI)
                'accordion-down': {
                    from: { height: '0', opacity: '0' },
                    to:   { height: 'var(--radix-accordion-content-height)', opacity: '1' },
                },
                'accordion-up': {
                    from: { height: 'var(--radix-accordion-content-height)', opacity: '1' },
                    to:   { height: '0', opacity: '0' },
                },
                // Entrance
                fadeIn:       { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
                fadeInUp:     { '0%': { opacity: '0', transform: 'translateY(12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
                slideUp:      { '0%': { transform: 'translateY(20px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
                slideDown:    { '0%': { transform: 'translateY(-20px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
                scaleIn:      { '0%': { transform: 'scale(0.95)', opacity: '0' }, '100%': { transform: 'scale(1)', opacity: '1' } },
                bounceIn:     { '0%': { transform: 'scale(0.3)', opacity: '0' }, '50%': { transform: 'scale(1.04)' }, '70%': { transform: 'scale(0.96)' }, '100%': { transform: 'scale(1)', opacity: '1' } },
                // Loading
                shimmer:      { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
                // Ambient
                float:        { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
                pulseGlow:    { '0%, 100%': { boxShadow: '0 0 8px -2px hsl(var(--primary) / 0.25)' }, '50%': { boxShadow: '0 0 20px -4px hsl(var(--primary) / 0.5)' } },
                fireGlow:     { '0%, 100%': { textShadow: '0 0 8px hsl(24 80% 50% / 0.6), 0 0 12px hsl(15 70% 45% / 0.4)' }, '50%': { textShadow: '0 0 16px hsl(24 80% 55% / 0.7), 0 0 28px hsl(24 80% 50% / 0.5)' } },
                // Ink
                inkDraw:      { 'from': { transform: 'scaleX(0)' }, 'to': { transform: 'scaleX(1)' } },
                arcDraw:      { 'from': { strokeDashoffset: '1000' }, 'to': { strokeDashoffset: '0' } },
                // Achievement
                achievementBurst: { '0%': { transform: 'scale(0.5) rotate(-8deg)', opacity: '0' }, '40%': { transform: 'scale(1.12) rotate(2deg)', opacity: '1' }, '70%': { transform: 'scale(0.96) rotate(-1deg)' }, '100%': { transform: 'scale(1) rotate(0deg)', opacity: '1' } },
            },
            animation: {
                'accordion-down': 'accordion-down 0.2s ease-out',
                'accordion-up':   'accordion-up 0.2s ease-out',
                'fade-in':        'fadeIn 300ms ease',
                'fade-in-up':     'fadeInUp 480ms cubic-bezier(0.16, 1, 0.3, 1)',
                'slide-up':       'slideUp 350ms cubic-bezier(0.16, 1, 0.3, 1)',
                'slide-down':     'slideDown 350ms ease-out',
                'scale-in':       'scaleIn 280ms cubic-bezier(0.16, 1, 0.3, 1)',
                'bounce-in':      'bounceIn 450ms cubic-bezier(0.16, 1, 0.3, 1)',
                'shimmer':        'shimmer 1.8s infinite linear',
                'float':          'float 3s ease-in-out infinite',
                'pulse-glow':     'pulseGlow 2.5s ease-in-out infinite',
                'pulse-slow':     'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'fire':           'fireGlow 1.8s ease-in-out infinite',
                'ink-draw':       'inkDraw 600ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                'arc-draw':       'arcDraw 1100ms cubic-bezier(0.4, 0, 0.2, 1) forwards',
                'achievement':    'achievementBurst 600ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                // Legacy compat
                'wiggle':         'float 1s ease-in-out infinite',
            },
        },
    },
    plugins: [],
}

export default config
