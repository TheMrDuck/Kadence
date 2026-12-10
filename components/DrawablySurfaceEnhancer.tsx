'use client'

import { useEffect } from 'react'
import { drawablyCard, type Sketch } from 'drawably'

const SURFACE_SELECTOR = '.journal-card, .section-card, .dashboard-card, .compact-card'

/** Adds Drawably's SVG pen outline to the app's shared surface classes. */
export default function DrawablySurfaceEnhancer() {
    useEffect(() => {
        const sketches = new Map<HTMLElement, Sketch>()

        const attachWithin = (node: Node) => {
            if (!(node instanceof HTMLElement)) return

            const surfaces: HTMLElement[] = []
            if (node.matches(SURFACE_SELECTOR)) surfaces.push(node)
            surfaces.push(...node.querySelectorAll<HTMLElement>(SURFACE_SELECTOR))

            for (const surface of surfaces) {
                if (sketches.has(surface)) continue
                sketches.set(surface, drawablyCard(surface, {
                    roughness: 1.1,
                    boil: 0.28,
                    width: 1.7,
                }))
            }
        }

        attachWithin(document.body)

        const observer = new MutationObserver(records => {
            for (const record of records) {
                record.addedNodes.forEach(attachWithin)
            }

            for (const [surface, sketch] of sketches) {
                if (!surface.isConnected) {
                    sketch.destroy()
                    sketches.delete(surface)
                }
            }
        })

        observer.observe(document.body, { childList: true, subtree: true })

        return () => {
            observer.disconnect()
            for (const sketch of sketches.values()) sketch.destroy()
            sketches.clear()
        }
    }, [])

    return null
}
