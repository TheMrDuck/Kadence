import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface BlockOrder {
    id: string
    order: number
}

// POST - Reorder blocks
export async function POST(request: NextRequest) {
    try {
        const { blocks } = await request.json() as { blocks: BlockOrder[] }

        if (!blocks || !Array.isArray(blocks)) {
            return NextResponse.json({ success: false, error: 'Invalid blocks data' }, { status: 400 })
        }

        // Update all block orders in a transaction
        await prisma.$transaction(
            blocks.map(block =>
                prisma.dailyBlock.update({
                    where: { id: block.id },
                    data: { order: block.order },
                })
            )
        )

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error reordering blocks:', error)
        return NextResponse.json({ success: false, error: 'Failed to reorder blocks' }, { status: 500 })
    }
}
