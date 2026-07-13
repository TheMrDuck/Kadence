/**
 * Sound utility for audio feedback
 */

type SoundType = 'complete' | 'milestone' | 'achievement' | 'click' | 'error'

const SOUND_CONFIGS: Record<SoundType, { frequency: number; duration: number; type: OscillatorType }> = {
    complete: { frequency: 800, duration: 150, type: 'sine' },
    milestone: { frequency: 523, duration: 300, type: 'triangle' },
    achievement: { frequency: 659, duration: 400, type: 'sine' },
    click: { frequency: 1000, duration: 50, type: 'square' },
    error: { frequency: 200, duration: 200, type: 'sawtooth' },
}

export function playSound(soundType: SoundType = 'complete'): void {
    try {
        const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
        const config = SOUND_CONFIGS[soundType]

        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()

        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)

        oscillator.frequency.value = config.frequency
        oscillator.type = config.type
        gainNode.gain.value = 0.15

        // Fade out for smoother sound
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + config.duration / 1000)

        oscillator.start()
        setTimeout(() => {
            oscillator.stop()
            audioContext.close()
        }, config.duration)

        // For milestone/achievement, play a second note
        if (soundType === 'milestone' || soundType === 'achievement') {
            setTimeout(() => {
                const osc2 = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
                const oscillator2 = osc2.createOscillator()
                const gain2 = osc2.createGain()

                oscillator2.connect(gain2)
                gain2.connect(osc2.destination)

                oscillator2.frequency.value = config.frequency * 1.25
                oscillator2.type = config.type
                gain2.gain.value = 0.15

                oscillator2.start()
                setTimeout(() => {
                    oscillator2.stop()
                    osc2.close()
                }, config.duration / 2)
            }, config.duration / 2)
        }
    } catch (e) {
        // Audio playback failed - silently ignore
    }
}

// Check if sounds are enabled (stored in localStorage)
export function areSoundsEnabled(): boolean {
    if (typeof window === 'undefined') return false
    return localStorage.getItem('soundsEnabled') !== 'false'
}

export function toggleSounds(enabled: boolean): void {
    localStorage.setItem('soundsEnabled', enabled.toString())
}

// Play sound only if enabled
export function playSoundIfEnabled(soundType: SoundType = 'complete'): void {
    if (areSoundsEnabled()) {
        playSound(soundType)
    }
}
