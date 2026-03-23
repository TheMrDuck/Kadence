'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'

// Colors defined with HSL channels (H S% L%) to match Tailwind's hsl(var(--primary)) format
const ACCENT_COLORS = [
    { id: 'blue', name: 'Ocean Blue', hsl: '217 91% 60%', preview: '#3B82F6' },
    { id: 'green', name: 'Forest Green', hsl: '160 84% 39%', preview: '#10B981' },
    { id: 'purple', name: 'Violet Purple', hsl: '258 90% 66%', preview: '#8B5CF6' },
    { id: 'orange', name: 'Sunset Orange', hsl: '25 95% 53%', preview: '#F97316' },
    { id: 'pink', name: 'Rose Pink', hsl: '330 81% 60%', preview: '#EC4899' },
    { id: 'teal', name: 'Teal', hsl: '173 80% 40%', preview: '#14B8A6' },
    { id: 'red', name: 'Crimson Red', hsl: '0 84% 60%', preview: '#EF4444' },
    { id: 'amber', name: 'Amber', hsl: '43 96% 56%', preview: '#F59E0B' },
]

interface ThemeCustomizerProps {
    compact?: boolean
}

function applyThemeToDOM(colorId: string, hue?: number) {
    const html = document.documentElement
    
    // Remove all existing theme classes
    ACCENT_COLORS.forEach(c => html.classList.remove(`theme-${c.id}`))
    html.classList.remove('theme-custom')
    
    if (colorId === 'custom' && hue !== undefined) {
        // Set HSL channels (without the hsl() wrapper) so Tailwind's hsl(var(--primary)) works
        html.style.setProperty('--primary', `${hue} 70% 50%`)
        html.style.setProperty('--primary-foreground', `${hue} 70% 95%`)
        html.style.setProperty('--ring', `${hue} 70% 50%`)
        html.classList.add('theme-custom')
        localStorage.setItem('theme-use-custom', 'true')
        localStorage.setItem('theme-custom-hue', hue.toString())
        localStorage.setItem('theme-accent', 'custom')
    } else {
        const color = ACCENT_COLORS.find(c => c.id === colorId)
        if (color) {
            html.style.setProperty('--primary', color.hsl)
            html.style.setProperty('--primary-foreground', '210 40% 98%')
            html.style.setProperty('--ring', color.hsl)
            html.classList.add(`theme-${color.id}`)
            localStorage.setItem('theme-accent', colorId)
            localStorage.setItem('theme-use-custom', 'false')
        }
    }
}

// Re-apply saved theme on page load (called from layout or _app)
export function initTheme() {
    if (typeof window === 'undefined') return
    const savedColor = localStorage.getItem('theme-accent')
    if (!savedColor || savedColor === 'blue') return // default, no override needed
    
    const savedCustom = localStorage.getItem('theme-use-custom') === 'true'
    const savedHue = parseInt(localStorage.getItem('theme-custom-hue') || '220')
    applyThemeToDOM(savedColor, savedCustom ? savedHue : undefined)
}

export default function ThemeCustomizer({ compact = false }: ThemeCustomizerProps) {
    const [selectedColor, setSelectedColor] = useState('blue')
    const [customHue, setCustomHue] = useState(220)
    const [customEnabled, setCustomEnabled] = useState(false)

    useEffect(() => {
        const savedColor = localStorage.getItem('theme-accent') || 'blue'
        const savedCustom = localStorage.getItem('theme-use-custom') === 'true'
        const savedHue = parseInt(localStorage.getItem('theme-custom-hue') || '220')
        
        setSelectedColor(savedColor)
        setCustomEnabled(savedCustom)
        setCustomHue(savedHue)
        
        applyThemeToDOM(savedColor, savedCustom ? savedHue : undefined)
    }, [])

    const handleCustomHueChange = (hue: number) => {
        setCustomHue(hue)
        setCustomEnabled(true)
        applyThemeToDOM('custom', hue)
    }

    const handlePresetClick = (colorId: string) => {
        setCustomEnabled(false)
        applyThemeToDOM(colorId)
        setSelectedColor(colorId)
        toast.success(`${ACCENT_COLORS.find(c => c.id === colorId)?.name} theme applied!`)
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
                <div className="grid grid-cols-4 gap-3">
                    {ACCENT_COLORS.map(color => (
                        <button
                            key={color.id}
                            onClick={() => handlePresetClick(color.id)}
                            className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
                                selectedColor === color.id && !customEnabled
                                    ? 'bg-muted border-2 border-primary' 
                                    : 'bg-muted/50 border-2 border-transparent hover:border-primary/50'
                            }`}
                            title={color.name}
                        >
                            <div 
                                className="w-8 h-8 rounded-full shadow-md"
                                style={{ backgroundColor: color.preview }} 
                            />
                            <span className="text-[10px] text-muted-foreground">{color.name.split(' ')[0]}</span>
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
                                applyThemeToDOM('custom', customHue)
                            } else {
                                setCustomEnabled(false)
                                handlePresetClick(selectedColor === 'custom' ? 'blue' : selectedColor)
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
                        <div className="flex items-center gap-3">
                            <input
                                type="range"
                                min="0"
                                max="360"
                                value={customHue}
                                onChange={(e) => handleCustomHueChange(parseInt(e.target.value))}
                                className="flex-1 h-3 rounded-full appearance-none cursor-pointer"
                                style={{
                                    background: `linear-gradient(to right, 
                                        hsl(0, 70%, 50%), 
                                        hsl(60, 70%, 50%), 
                                        hsl(120, 70%, 50%), 
                                        hsl(180, 70%, 50%), 
                                        hsl(240, 70%, 50%), 
                                        hsl(300, 70%, 50%), 
                                        hsl(360, 70%, 50%)
                                    )`,
                                }}
                            />
                        </div>
                        <div className="flex justify-between text-[10px] text-muted-foreground px-1">
                            <span>Red</span>
                            <span>Green</span>
                            <span>Blue</span>
                            <span>Purple</span>
                            <span>Red</span>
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
                    <button 
                        className="py-3 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-semibold shadow-md"
                    >
                        Primary Button
                    </button>
                    <button 
                        className="py-3 px-4 rounded-lg bg-secondary text-secondary-foreground text-sm font-semibold shadow-md border border-border"
                    >
                        Secondary
                    </button>
                </div>
            </div>
        </div>
    )
}
