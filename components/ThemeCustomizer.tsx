'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'

const ACCENT_COLORS = [
    { id: 'blue', name: 'Ocean', primary: '#3B82F6', secondary: '#60A5FA' },
    { id: 'green', name: 'Forest', primary: '#10B981', secondary: '#34D399' },
    { id: 'purple', name: 'Violet', primary: '#8B5CF6', secondary: '#A78BFA' },
    { id: 'orange', name: 'Sunset', primary: '#F97316', secondary: '#FB923C' },
    { id: 'pink', name: 'Rose', primary: '#EC4899', secondary: '#F472B6' },
    { id: 'teal', name: 'Teal', primary: '#14B8A6', secondary: '#2DD4BF' },
    { id: 'red', name: 'Crimson', primary: '#EF4444', secondary: '#F87171' },
    { id: 'amber', name: 'Amber', primary: '#F59E0B', secondary: '#FBBF24' },
]

interface ThemeCustomizerProps {
    compact?: boolean
}

export default function ThemeCustomizer({ compact = false }: ThemeCustomizerProps) {
    const [selectedColor, setSelectedColor] = useState('blue')
    const [customHue, setCustomHue] = useState(220)
    const [useCustom, setUseCustom] = useState(false)

    useEffect(() => {
        const savedColor = localStorage.getItem('theme-accent') || 'blue'
        const savedCustom = localStorage.getItem('theme-use-custom') === 'true'
        const savedHue = parseInt(localStorage.getItem('theme-custom-hue') || '220')
        
        setSelectedColor(savedColor)
        setUseCustom(savedCustom)
        setCustomHue(savedHue)
    }, [])

    const applyTheme = (colorId: string, hue?: number) => {
        const root = document.documentElement
        
        if (colorId === 'custom' && hue !== undefined) {
            root.style.setProperty('--primary', `hsl(${hue}, 70%, 50%)`)
            root.style.setProperty('--primary-foreground', `hsl(${hue}, 70%, 95%)`)
            root.style.setProperty('--ring', `hsl(${hue}, 70%, 50%)`)
            localStorage.setItem('theme-use-custom', 'true')
            localStorage.setItem('theme-custom-hue', hue.toString())
            localStorage.setItem('theme-accent', 'custom')
        } else {
            const color = ACCENT_COLORS.find(c => c.id === colorId)
            if (color) {
                root.style.setProperty('--primary', color.primary)
                root.style.setProperty('--primary-foreground', '#ffffff')
                root.style.setProperty('--ring', color.primary)
                localStorage.setItem('theme-accent', colorId)
                localStorage.setItem('theme-use-custom', 'false')
            }
        }
        
        setSelectedColor(colorId)
        toast.success('Theme updated!')
    }

    const handleCustomHueChange = (hue: number) => {
        setCustomHue(hue)
        applyTheme('custom', hue)
    }

    if (compact) {
        return (
            <div className="flex gap-2">
                {ACCENT_COLORS.slice(0, 4).map(color => (
                    <button
                        key={color.id}
                        onClick={() => applyTheme(color.id)}
                        className={`w-6 h-6 rounded-full border-2 transition-transform ${
                            selectedColor === color.id ? 'border-foreground scale-110' : 'border-transparent'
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
                <p className="text-sm text-muted-foreground mb-3">Accent Color</p>
                <div className="flex flex-wrap gap-3">
                    {ACCENT_COLORS.map(color => (
                        <button
                            key={color.id}
                            onClick={() => applyTheme(color.id)}
                            className={`w-10 h-10 rounded-full border-2 transition-all ${
                                selectedColor === color.id 
                                    ? 'border-foreground scale-110 shadow-lg' 
                                    : 'border-transparent hover:scale-105'
                            }`}
                            style={{ backgroundColor: color.primary }}
                            title={color.name}
                        />
                    ))}
                </div>
            </div>

            {/* Custom Hue Slider */}
            <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-muted-foreground">Custom Hue</p>
                    <button
                        onClick={() => setUseCustom(!useCustom)}
                        className={`text-xs px-2 py-1 rounded ${
                            useCustom ? 'bg-primary text-primary-foreground' : 'bg-secondary'
                        }`}
                    >
                        {useCustom ? 'Active' : 'Enable'}
                    </button>
                </div>
                {useCustom && (
                    <div className="space-y-2">
                        <input
                            type="range"
                            min="0"
                            max="360"
                            value={customHue}
                            onChange={(e) => handleCustomHueChange(parseInt(e.target.value))}
                            className="w-full h-3 rounded-full appearance-none cursor-pointer"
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
                        <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Red</span>
                            <span>Green</span>
                            <span>Blue</span>
                            <span>Purple</span>
                        </div>
                        <div 
                            className="h-8 rounded-lg mt-2"
                            style={{ backgroundColor: `hsl(${customHue}, 70%, 50%)` }}
                        />
                    </div>
                )}
            </div>

            {/* Preview */}
            <div className="border-t border-border pt-4">
                <p className="text-sm text-muted-foreground mb-2">Preview</p>
                <div className="flex gap-2">
                    <button className="flex-1 py-2 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium">
                        Primary
                    </button>
                    <button className="flex-1 py-2 px-4 rounded-lg bg-secondary text-secondary-foreground text-sm font-medium">
                        Secondary
                    </button>
                </div>
            </div>
        </div>
    )
}
