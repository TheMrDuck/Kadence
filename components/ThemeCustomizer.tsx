'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'

// Colors defined with HSL channels (H S% L%) to match Tailwind's hsl(var(--primary)) format
// Each color has light and dark variants for proper theming
const ACCENT_COLORS = [
    { id: 'default', name: 'Default', preview: '#6366f1', lightHsl: '221.2 83.2% 53.3%', darkHsl: '243 75% 59%' },
    { id: 'blue', name: 'Ocean Blue', preview: '#3B82F6', lightHsl: '217 91% 60%', darkHsl: '217 91% 60%' },
    { id: 'green', name: 'Forest Green', preview: '#10B981', lightHsl: '160 84% 39%', darkHsl: '160 84% 45%' },
    { id: 'purple', name: 'Violet', preview: '#8B5CF6', lightHsl: '258 90% 66%', darkHsl: '258 90% 66%' },
    { id: 'orange', name: 'Sunset', preview: '#F97316', lightHsl: '25 95% 53%', darkHsl: '25 95% 53%' },
    { id: 'pink', name: 'Rose Pink', preview: '#EC4899', lightHsl: '330 81% 60%', darkHsl: '330 81% 60%' },
    { id: 'teal', name: 'Teal', preview: '#14B8A6', lightHsl: '173 80% 40%', darkHsl: '173 80% 45%' },
    { id: 'red', name: 'Crimson', preview: '#EF4444', lightHsl: '0 84% 60%', darkHsl: '0 84% 60%' },
    { id: 'amber', name: 'Amber', preview: '#F59E0B', lightHsl: '43 96% 50%', darkHsl: '43 96% 56%' },
]

interface ThemeCustomizerProps {
    compact?: boolean
}

/**
 * Injects or updates a <style> tag with CSS custom properties for the selected accent.
 * Uses :root and .dark selectors so it layers correctly with the theme toggle.
 */
function injectThemeStyle(lightHsl: string, darkHsl: string) {
    let styleEl = document.getElementById('accent-theme-style') as HTMLStyleElement | null
    if (!styleEl) {
        styleEl = document.createElement('style')
        styleEl.id = 'accent-theme-style'
        document.head.appendChild(styleEl)
    }
    styleEl.textContent = `
        :root {
            --primary: ${lightHsl} !important;
            --ring: ${lightHsl} !important;
        }
        .dark {
            --primary: ${darkHsl} !important;
            --ring: ${darkHsl} !important;
        }
    `
}

function removeThemeStyle() {
    const styleEl = document.getElementById('accent-theme-style')
    if (styleEl) styleEl.remove()
}

function applyTheme(colorId: string, customHue?: number) {
    if (colorId === 'default') {
        removeThemeStyle()
        localStorage.removeItem('theme-accent')
        localStorage.removeItem('theme-use-custom')
        return
    }

    if (colorId === 'custom' && customHue !== undefined) {
        injectThemeStyle(`${customHue} 70% 50%`, `${customHue} 70% 55%`)
        localStorage.setItem('theme-accent', 'custom')
        localStorage.setItem('theme-use-custom', 'true')
        localStorage.setItem('theme-custom-hue', customHue.toString())
    } else {
        const color = ACCENT_COLORS.find(c => c.id === colorId)
        if (color) {
            injectThemeStyle(color.lightHsl, color.darkHsl)
            localStorage.setItem('theme-accent', colorId)
            localStorage.setItem('theme-use-custom', 'false')
        }
    }
}

/** Re-apply saved accent on page load. Called from ThemeInitializer. */
export function initTheme() {
    if (typeof window === 'undefined') return
    const savedColor = localStorage.getItem('theme-accent')
    if (!savedColor || savedColor === 'default') return

    const isCustom = localStorage.getItem('theme-use-custom') === 'true'
    if (isCustom) {
        const hue = parseInt(localStorage.getItem('theme-custom-hue') || '220')
        applyTheme('custom', hue)
    } else {
        applyTheme(savedColor)
    }
}

export default function ThemeCustomizer({ compact = false }: ThemeCustomizerProps) {
    const [selectedColor, setSelectedColor] = useState('default')
    const [customHue, setCustomHue] = useState(220)
    const [customEnabled, setCustomEnabled] = useState(false)

    useEffect(() => {
        const savedColor = localStorage.getItem('theme-accent') || 'default'
        const savedCustom = localStorage.getItem('theme-use-custom') === 'true'
        const savedHue = parseInt(localStorage.getItem('theme-custom-hue') || '220')

        setSelectedColor(savedCustom ? 'custom' : savedColor)
        setCustomEnabled(savedCustom)
        setCustomHue(savedHue)
    }, [])

    const handlePresetClick = (colorId: string) => {
        setCustomEnabled(false)
        setSelectedColor(colorId)
        applyTheme(colorId)
        const name = ACCENT_COLORS.find(c => c.id === colorId)?.name || 'Default'
        toast.success(`${name} theme applied!`)
    }

    const handleCustomHueChange = (hue: number) => {
        setCustomHue(hue)
        setCustomEnabled(true)
        setSelectedColor('custom')
        applyTheme('custom', hue)
    }

    if (compact) {
        return (
            <div className="flex gap-2">
                {ACCENT_COLORS.slice(0, 4).map(color => (
                    <button
                        key={color.id}
                        onClick={() => handlePresetClick(color.id)}
                        className={`w-7 h-7 rounded-full border-2 transition-all ${
                            selectedColor === color.id ? 'border-foreground scale-125' : 'border-transparent hover:scale-110'
                        }`}
                        style={{ backgroundColor: color.preview }}
                        title={color.name}
                    />
                ))}
            </div>
        )
    }

    return (
        <div className="bg-card rounded-2xl p-5 border border-border">
            <h3 className="font-bold text-lg flex items-center gap-2 mb-4">
                <span>🎨</span> Theme Customizer
            </h3>

            {/* Preset Colors */}
            <div className="mb-6">
                <p className="text-sm text-muted-foreground mb-3">Accent Colors</p>
                <div className="grid grid-cols-3 gap-3">
                    {ACCENT_COLORS.map(color => (
                        <button
                            key={color.id}
                            onClick={() => handlePresetClick(color.id)}
                            className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl transition-all ${
                                selectedColor === color.id && !customEnabled
                                    ? 'bg-muted ring-2 ring-primary' 
                                    : 'bg-muted/50 hover:bg-muted'
                            }`}
                            title={color.name}
                        >
                            <div 
                                className={`w-8 h-8 rounded-full shadow-md ${color.id === 'default' ? 'bg-gradient-to-br from-indigo-500 to-purple-600' : ''}`}
                                style={color.id !== 'default' ? { backgroundColor: color.preview } : undefined} 
                            />
                            <span className="text-[10px] text-muted-foreground leading-tight">{color.name}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Custom Hue Slider */}
            <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                    <p className="text-sm text-muted-foreground">Custom Color</p>
                    <button
                        onClick={() => {
                            if (!customEnabled) {
                                setCustomEnabled(true)
                                setSelectedColor('custom')
                                applyTheme('custom', customHue)
                            } else {
                                setCustomEnabled(false)
                                handlePresetClick('default')
                            }
                        }}
                        className={`text-xs px-3 py-1.5 rounded-full transition-colors ${
                            customEnabled 
                                ? 'bg-primary text-primary-foreground' 
                                : 'bg-secondary hover:bg-secondary/80'
                        }`}
                    >
                        {customEnabled ? 'Custom Active ✓' : 'Enable Custom'}
                    </button>
                </div>
                
                {customEnabled && (
                    <div className="space-y-3 animate-fade-in">
                        <input
                            type="range"
                            min="0"
                            max="360"
                            value={customHue}
                            onChange={(e) => handleCustomHueChange(parseInt(e.target.value))}
                            className="w-full h-3 rounded-full appearance-none cursor-pointer"
                            style={{
                                background: `linear-gradient(to right, 
                                    hsl(0, 70%, 50%), hsl(60, 70%, 50%), 
                                    hsl(120, 70%, 50%), hsl(180, 70%, 50%), 
                                    hsl(240, 70%, 50%), hsl(300, 70%, 50%), hsl(360, 70%, 50%))`,
                            }}
                        />
                        <div className="flex justify-between text-[10px] text-muted-foreground px-1">
                            <span>Red</span><span>Green</span><span>Blue</span><span>Purple</span><span>Red</span>
                        </div>
                        <div 
                            className="h-10 rounded-lg shadow-inner"
                            style={{ backgroundColor: `hsl(${customHue}, 70%, 50%)` }}
                        />
                    </div>
                )}
            </div>

            {/* Preview */}
            <div className="border-t border-border pt-4">
                <p className="text-sm text-muted-foreground mb-3">Preview</p>
                <div className="grid grid-cols-2 gap-2">
                    <button className="py-3 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-semibold shadow-md">
                        Primary
                    </button>
                    <button className="py-3 px-4 rounded-lg bg-secondary text-secondary-foreground text-sm font-semibold shadow-md border border-border">
                        Secondary
                    </button>
                </div>
            </div>
        </div>
    )
}
