'use client'

type ConfettiFn = (options?: Record<string, unknown>) => void

let confettiFn: ConfettiFn | null = null

export async function fireConfetti(options?: Record<string, unknown>) {
    if (!confettiFn) {
        const mod = await import('canvas-confetti')
        confettiFn = mod.default
    }
    return confettiFn(options)
}
