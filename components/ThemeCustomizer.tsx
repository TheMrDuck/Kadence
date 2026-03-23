'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'

const ACCENT_COLORS = [
    { id: 'blue', name: 'Ocean Blue', primary: '#3B82F6', class: 'theme-ocean' },
    { id: 'green', name: 'Forest Green', primary: '#10B981', class: 'theme-forest' },
    { id: 'purple', name: 'Violet Purple', primary: '#8B5CF6', class: 'theme-violet' },
    { id: 'orange', name: 'Sunset Orange', primary: '#F97316', class: 'theme-sunset' },
    { id: 'pink', name: 'Rose Pink', primary: '#EC4899', class: 'theme-rose' },
    { id: 'teal', name: 'Teal', primary: '#14B8A6', class: 'theme-teal' },
    { id: 'red', name: 'Crimson Red', primary: '#EF4444', class: 'theme-crimson' },
    { id: 'amber', name: 'Amber', primary: '#F59E0B', class: 'theme-amber' },
]

interface ThemeCustomizerProps {
    compact?: boolean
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
        
        // Apply saved theme on load
        applyTheme(savedColor, savedCustom ? savedHue : undefined)
    }, [])

    const applyTheme = useCallback((colorId: string, hue?: number) => {
        const html = document.documentElement
        
        // Remove all existing theme classes
        ACCENT_COLORS.forEach(c => html.classList.remove(c.class))
        html.classList.remove('theme-custom')
        
        if (colorId === 'custom' && hue !== undefined) {
            // Apply custom HSL color
            html.style.setProperty('--primary', `hsl(${hue}, 70%, 50%)`)
            html.style.setProperty('--primary-foreground', `hsl(${hue}, 70%, 95%)`)
            html.style.setProperty('--ring', `hsl(${hue}, 70%, 50%)`)
            html.style.setProperty('--accent', `hsl(${hue}, 70%, 50%)`)
            html.style.setProperty('--accent-foreground', `hsl(${hue}, 70%, 95%)`)
            html.classList.add('theme-custom')
            localStorage.setItem('theme-use-custom', 'true')
            localStorage.setItem('theme-custom-hue', hue.toString())
            localStorage.setItem('theme-accent', 'custom')
        } else {
            const color = ACCENT_COLORS.find(c => c.id === colorId)
            if (color) {
                html.style.setProperty('--primary', color.primary)
                html.style.setProperty('--primary-foreground', '#ffffff')
                html.style.setProperty('--ring', color.primary)
                html.style.setProperty('--accent', color.primary)
                html.style.setProperty('--accent-foreground', '#ffffff')
                html.classList.add(color.class)
                localStorage.setItem('theme-accent', colorId)
                localStorage.setItem('theme-use-custom', 'false')
            }
        }
        
        setSelectedColor(colorId)
    }, [])

    const handleCustomHueChange = (hue: number) => {
        setCustomHue(hue)
        applyTheme('custom', hue)
        toast.success('Custom color applied!')
    }

    const handlePresetClick = (colorId: string) => {
        applyTheme(colorId)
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
                        style={{ backgroundColor: color.primary }}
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
                                selectedColor === color.id 
                                    ? 'bg-muted border-2 border-primary' 
                                    : 'bg-muted/50 border-2 border-transparent hover:border-primary/50'
                            }`}
                            title={color.name}
                        >
                            <div 
                                className="w-8 h-8 rounded-full shadow-md"
                                style={{ backgroundColor: color.primary }} 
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
                                applyTheme('custom', customHue)
                            } else {
                                setCustomEnabled(false)
                                applyTheme('blue')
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
                        className="py-3 px-4 rounded-lg bg-accent text-accent-foreground text-sm font-semibold shadow-md"
                    >
                        Accent Button
                    </button>
                </div>
            </div>
        </div>
    )
}
