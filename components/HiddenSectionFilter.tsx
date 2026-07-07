'use client'

import { ReactNode } from 'react'
import { useOrder } from './ReorderProvider'

interface HiddenSectionFilterProps {
    id: string
    children: ReactNode
}

export default function HiddenSectionFilter({ id, children }: HiddenSectionFilterProps) {
    const { hiddenSections } = useOrder()

    if (hiddenSections.has(id)) {
        return null
    }

    return <>{children}</>
}
