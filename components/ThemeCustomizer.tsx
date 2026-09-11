'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'

// Primary accent colors with light/dark HSL channel values
const PRIMARY_COLORS = [
    { id: 'default', name: 'Default', preview: '#c45a1f', lightHsl: '24 72% 44%', darkHsl: '24 65% 47%' },
    { id: 'blue', name: 'Ocean', preview: '#3B82F6', lightHsl: '217 91% 60%', darkHsl: '217 91% 60%' },
    { id: 'green', name: 'Forest', preview: '#10B981', lightHsl: '160 84% 39%', darkHsl: '160 84% 45%' },
    { id: 'purple', name: 'Violet', preview: '#8B5CF6', lightHsl: '258 90% 66%', darkHsl: '258 90% 66%' },
    { id: 'orange', name: 'Sunset', preview: '#F97316', lightHsl: '25 95% 53%', darkHsl: '25 95% 53%' },
    { id: 'pink', name: 'Rose', preview: '#EC4899', lightHsl: '330 81% 60%', darkHsl: '330 81% 60%' },
    { id: 'teal', name: 'Teal', preview: '#14B8A6', lightHsl: '173 80% 40%', darkHsl: '173 80% 45%' },
    { id: 'red', name: 'Crimson', preview: '#EF4444', lightHsl: '0 84% 60%', darkHsl: '0 84% 60%' },
    { id: 'amber', name: 'Amber', preview: '#F59E0B', lightHsl: '43 96% 50%', darkHsl: '43 96% 56%' },
]

// Secondary colors - these affect cards, inputs, and subtle backgrounds
const SECONDARY_COLORS = [
    { id: 'default', name: 'Default', preview: '#e2e8f0', lightHsl: '210 40% 96.1%', darkHsl: '217 33% 17%' },
    { id: 'slate', name: 'Slate', preview: '#cbd5e1', lightHsl: '213 27% 84%', darkHsl: '217 33% 15%' },
    { id: 'warm', name: 'Warm', preview: '#e8e0d8', lightHsl: '30 25% 90%', darkHsl: '30 15% 15%' },
    { id: 'cool', name: 'Cool Blue', preview: '#dbeafe', lightHsl: '214 95% 93%', darkHsl: '217 50% 14%' },
    { id: 'rose', name: 'Rose', preview: '#ffe4e6', lightHsl: '356 100% 95%', darkHsl: '350 30% 14%' },
    { id: 'mint', name: 'Mint', preview: '#d1fae5', lightHsl: '152 76% 90%', darkHsl: '160 30% 13%' },
    { id: 'purple', name: 'Lavender', preview: '#ede9fe', lightHsl: '250 100% 95%', darkHsl: '250 30% 15%' },
    { id: 'amber', name: 'Sand', preview: '#fef3c7', lightHsl: '48 96% 89%', darkHsl: '40 25% 14%' },
]

interface ThemeCustomizerProps {
    compact?: boolean
    embedded?: boolean
}

function parseHsl(hslString: string) {
    const parts = hslString.split(/\s+/)
    if (parts.length < 3) return null
    const h = parseFloat(parts[0])
    const s = parseFloat(parts[1].replace('%', ''))
    const l = parseFloat(parts[2].replace('%', ''))
    return { h, s, l }
}

/**
 * Builds and injects the full accent <style> tag with both primary + secondary overrides.
 */
function injectThemeStyle(
    primaryLight: string | null, primaryDark: string | null,
    secondaryLight: string | null, secondaryDark: string | null,
) {
    let styleEl = document.getElementById('accent-theme-style') as HTMLStyleElement | null
    if (!styleEl) {
        styleEl = document.createElement('style')
        styleEl.id = 'accent-theme-style'
        document.head.appendChild(styleEl)
    }

    const rootRules: string[] = []
    const darkRules: string[] = []

    if (primaryLight) {
        rootRules.push(`--primary: ${primaryLight} !important;`)
        rootRules.push(`--ring: ${primaryLight} !important;`)
    }
    if (primaryDark) {
        darkRules.push(`--primary: ${primaryDark} !important;`)
        darkRules.push(`--ring: ${primaryDark} !important;`)
    }
    if (secondaryLight) {
        rootRules.push(`--secondary: ${secondaryLight} !important;`)
        rootRules.push(`--muted: ${secondaryLight} !important;`)
        rootRules.push(`--accent: ${secondaryLight} !important;`)
        
        const hsl = parseHsl(secondaryLight)
        if (hsl) {
            const { h, s, l } = hsl
            const bgL = Math.max(90, Math.min(97, l))
            const cardL = Math.min(99, bgL + 4)
            const popoverL = cardL
            const borderL = Math.max(65, l - 12)
            const inputL = Math.max(70, l - 8)
            
            rootRules.push(`--background: ${h} ${s}% ${bgL}% !important;`)
            rootRules.push(`--card: ${h} ${s}% ${cardL}% !important;`)
            rootRules.push(`--popover: ${h} ${s}% ${popoverL}% !important;`)
            rootRules.push(`--border: ${h} ${s}% ${borderL}% !important;`)
            rootRules.push(`--input: ${h} ${s}% ${inputL}% !important;`)

            const fgL = cardL > 55 ? 12 : 95
            rootRules.push(`--foreground: ${h} 15% ${fgL}% !important;`)
            rootRules.push(`--card-foreground: ${h} 15% ${fgL}% !important;`)
            rootRules.push(`--popover-foreground: ${h} 15% ${fgL}% !important;`)
            rootRules.push(`--muted-foreground: ${h} 10% ${fgL > 50 ? fgL - 25 : fgL + 25}% !important;`)
        }
    }
    if (secondaryDark) {
        darkRules.push(`--secondary: ${secondaryDark} !important;`)
        darkRules.push(`--muted: ${secondaryDark} !important;`)
        darkRules.push(`--accent: ${secondaryDark} !important;`)
        
        const hsl = parseHsl(secondaryDark)
        if (hsl) {
            const { h, s, l } = hsl
            const bgL = Math.max(8, l - 5)
            const cardL = l
            const popoverL = Math.max(6, l - 3)
            const borderL = Math.min(30, l + 8)
            const inputL = Math.min(25, l + 3)
            
            darkRules.push(`--background: ${h} ${s}% ${bgL}% !important;`)
            darkRules.push(`--card: ${h} ${s}% ${cardL}% !important;`)
            darkRules.push(`--popover: ${h} ${s}% ${popoverL}% !important;`)
            darkRules.push(`--border: ${h} ${s}% ${borderL}% !important;`)
            darkRules.push(`--input: ${h} ${s}% ${inputL}% !important;`)

            const fgL = cardL > 45 ? 10 : 93
            darkRules.push(`--foreground: ${h} 12% ${fgL}% !important;`)
            darkRules.push(`--card-foreground: ${h} 12% ${fgL}% !important;`)
            darkRules.push(`--popover-foreground: ${h} 12% ${fgL}% !important;`)
            darkRules.push(`--muted-foreground: ${h} 8% ${fgL > 50 ? fgL - 20 : fgL + 20}% !important;`)
        }
    }

    if (rootRules.length === 0 && darkRules.length === 0) {
        styleEl.remove()
        return
    }

    styleEl.textContent = `
        ${rootRules.length ? `:root { ${rootRules.join('\n            ')} }` : ''}
        ${darkRules.length ? `.dark { ${darkRules.join('\n            ')} }` : ''}
    `
}

function applyFullTheme(primaryId: string, secondaryId: string, customHue?: number) {
    const primary = primaryId === 'custom' && customHue !== undefined
        ? { lightHsl: `${customHue} 70% 50%`, darkHsl: `${customHue} 70% 55%` }
        : PRIMARY_COLORS.find(c => c.id === primaryId)

    const secondary = SECONDARY_COLORS.find(c => c.id === secondaryId)

    const pLight = primaryId !== 'default' ? primary?.lightHsl || null : null
    const pDark = primaryId !== 'default' ? primary?.darkHsl || null : null
    const sLight = secondaryId !== 'default' ? secondary?.lightHsl || null : null
    const sDark = secondaryId !== 'default' ? secondary?.darkHsl || null : null

    injectThemeStyle(pLight, pDark, sLight, sDark)

    // Persist
    localStorage.setItem('theme-primary', primaryId)
    localStorage.setItem('theme-secondary', secondaryId)
    if (primaryId === 'custom' && customHue !== undefined) {
        localStorage.setItem('theme-use-custom', 'true')
        localStorage.setItem('theme-custom-hue', customHue.toString())
    } else {
        localStorage.setItem('theme-use-custom', 'false')
    }
    // Keep legacy key for backward compatibility
    localStorage.setItem('theme-accent', primaryId)
}

/** Re-apply saved accent on page load. Called from ThemeInitializer. */
export function initTheme() {
    if (typeof window === 'undefined') return
    const primaryId = localStorage.getItem('theme-primary') || localStorage.getItem('theme-accent') || 'default'
    const secondaryId = localStorage.getItem('theme-secondary') || 'default'
    if (primaryId === 'default' && secondaryId === 'default') return

    const isCustom = localStorage.getItem('theme-use-custom') === 'true'
    const hue = parseInt(localStorage.getItem('theme-custom-hue') || '220')
    applyFullTheme(isCustom ? 'custom' : primaryId, secondaryId, isCustom ? hue : undefined)
}

export default function ThemeCustomizer({ compact = false, embedded = false }: ThemeCustomizerProps) {
    const [selectedPrimary, setSelectedPrimary] = useState('default')
    const [selectedSecondary, setSelectedSecondary] = useState('default')
    const [customHue, setCustomHue] = useState(220)
    const [customEnabled, setCustomEnabled] = useState(false)

    useEffect(() => {
        const primary = localStorage.getItem('theme-primary') || localStorage.getItem('theme-accent') || 'default'
        const secondary = localStorage.getItem('theme-secondary') || 'default'
        const isCustom = localStorage.getItem('theme-use-custom') === 'true'
        const hue = parseInt(localStorage.getItem('theme-custom-hue') || '220')

        setSelectedPrimary(isCustom ? 'custom' : primary)
        setSelectedSecondary(secondary)
        setCustomEnabled(isCustom)
        setCustomHue(hue)
    }, [])

    const handlePrimaryClick = (id: string) => {
        setCustomEnabled(false)
        setSelectedPrimary(id)
        applyFullTheme(id, selectedSecondary)
        toast.success(`${PRIMARY_COLORS.find(c => c.id === id)?.name || 'Default'} primary applied!`)
    }

    const handleSecondaryClick = (id: string) => {
        setSelectedSecondary(id)
        applyFullTheme(customEnabled ? 'custom' : selectedPrimary, id, customEnabled ? customHue : undefined)
        toast.success(`${SECONDARY_COLORS.find(c => c.id === id)?.name || 'Default'} secondary applied!`)
    }

    const handleCustomHueChange = (hue: number) => {
        setCustomHue(hue)
        setCustomEnabled(true)
        setSelectedPrimary('custom')
        applyFullTheme('custom', selectedSecondary, hue)
    }

    if (compact) {
        return (
            <div className="flex gap-2">
                {PRIMARY_COLORS.slice(0, 4).map(color => (
                    <button
                        key={color.id}
                        onClick={() => handlePrimaryClick(color.id)}
                        className={`w-11 h-11 rounded-full border-2 transition-[colors,transform] ${
                            selectedPrimary === color.id ? 'border-foreground scale-125' : 'border-transparent hover:scale-110'
                        }`}
                        style={{ backgroundColor: color.preview }}
                        title={color.name}
                        aria-label={color.name}
                    />
                ))}
            </div>
        )
    }

    const content = (
        <>
            <h3 className="font-bold text-lg flex items-center gap-2 mb-4">
                Theme Customizer
            </h3>

            {/* Primary Colors */}
            <div className="mb-5">
                <p className="text-sm text-muted-foreground mb-2 font-medium">Primary Color</p>
                <div className="grid grid-cols-3 gap-2">
                    {PRIMARY_COLORS.map(color => (
                        <button
                            key={color.id}
                            onClick={() => handlePrimaryClick(color.id)}
                            className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-colors ${
                                selectedPrimary === color.id && !customEnabled
                                    ? 'bg-muted ring-2 ring-primary' 
                                    : 'bg-muted/50 hover:bg-muted'
                            }`}
                            title={color.name}
                            aria-label={color.name}
                        >
                            <div 
                                className="w-7 h-7 rounded-full shadow-resting"
                                style={{ backgroundColor: color.preview }}
                            />
                            <span className="text-[10px] md:text-sm text-muted-foreground leading-tight">{color.name}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Secondary Colors */}
            <div className="mb-5">
                <p className="text-sm text-muted-foreground mb-2 font-medium">Secondary Color</p>
                <div className="grid grid-cols-4 gap-2">
                    {SECONDARY_COLORS.map(color => (
                        <button
                            key={color.id}
                            onClick={() => handleSecondaryClick(color.id)}
                            className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-colors ${
                                selectedSecondary === color.id
                                    ? 'ring-2 ring-primary bg-muted' 
                                    : 'hover:bg-muted/50'
                            }`}
                            title={color.name}
                            aria-label={color.name}
                        >
                            <div 
                                className="w-7 h-7 rounded-full shadow-resting border border-border"
                                style={{ backgroundColor: color.preview }} 
                            />
                            <span className="text-[10px] md:text-sm text-muted-foreground leading-tight">{color.name}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Custom Hue Slider */}
            <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-muted-foreground font-medium">Custom Primary</p>
                    <button
                        onClick={() => {
                            if (!customEnabled) {
                                setCustomEnabled(true)
                                setSelectedPrimary('custom')
                                applyFullTheme('custom', selectedSecondary, customHue)
                            } else {
                                setCustomEnabled(false)
                                handlePrimaryClick('default')
                            }
                        }}
                        className={`text-xs px-3 py-1.5 rounded-full transition-colors ${
                            customEnabled 
                                ? 'bg-primary text-primary-foreground' 
                                : 'bg-secondary hover:bg-secondary/80'
                        }`}
                    >
                        {customEnabled ? 'Active ✓' : 'Enable'}
                    </button>
                </div>
                
                {customEnabled && (
                    <div className="space-y-2 animate-fade-in">
                        <input
                            type="range"
                            min="0"
                            max="360"
                            value={customHue}
                            onChange={(e) => handleCustomHueChange(parseInt(e.target.value))}
                            aria-label="Custom hue"
                            className="w-full h-3 rounded-full appearance-none cursor-pointer"
                            style={{
                                background: `linear-gradient(to right, 
                                    hsl(0, 70%, 50%), hsl(60, 70%, 50%), 
                                    hsl(120, 70%, 50%), hsl(180, 70%, 50%), 
                                    hsl(240, 70%, 50%), hsl(300, 70%, 50%), hsl(360, 70%, 50%))`,
                            }}
                        />
                        <div 
                            className="h-8 rounded-lg shadow-inner"
                            style={{ backgroundColor: `hsl(${customHue}, 70%, 50%)` }}
                        />
                    </div>
                )}
            </div>

            {/* Live Preview */}
            <div className="border-t border-border pt-4">
                <p className="text-sm text-muted-foreground mb-2 font-medium">Live Preview</p>
                <div className="flex gap-2">
                    <div className="flex-1 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold text-center shadow-resting">
                        Primary
                    </div>
                    <div className="flex-1 py-2.5 rounded-lg bg-secondary text-secondary-foreground text-sm font-semibold text-center border border-border">
                        Secondary
                    </div>
                    <div className="flex-1 py-2.5 rounded-lg bg-muted text-muted-foreground text-sm font-semibold text-center">
                        Muted
                    </div>
                </div>
            </div>
        </>
    )

    if (embedded) {
        return <div className="space-y-1">{content}</div>
    }

    return (
        <div className="bg-card rounded-2xl p-5 border border-border">
            {content}
        </div>
    )
}
