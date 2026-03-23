import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface BlockOrder {
    id: string
    order: number
}

// POST - Reorder blocks (bulk reorder)
export async function POST(request: NextRequest) {
    try {
        const { blocks } = await request.json() as { blocks: BlockOrder[] }

        if (!blocks || !Array.isArray(blocks)) {
            return NextResponse.json({ success: false, error: 'Invalid blocks data' }, { status: 400 })
        }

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

// PATCH - Reorder single block relative to another
export async function PATCH(request: NextRequest) {
    try {
        const { blockId, targetBlockId } = await request.json()

        if (!blockId || !targetBlockId) {
            return NextResponse.json({ success: false, error: 'Missing blockId or targetBlockId' }, { status: 400 })
        }

        const sourceBlock = await prisma.dailyBlock.findUnique({ where: { id: blockId } })
        const targetBlock = await prisma.dailyBlock.findUnique({ where: { id: targetBlockId } })

        if (!sourceBlock || !targetBlock) {
            return NextResponse.json({ success: false, error: 'Block not found' }, { status: 404 })
        }

        if (sourceBlock.dayOfWeek !== targetBlock.dayOfWeek) {
            return NextResponse.json({ success: false, error: 'Cannot move blocks between days' }, { status: 400 })
        }

        const dayBlocks = await prisma.dailyBlock.findMany({
            where: { dayOfWeek: sourceBlock.dayOfWeek, weeklyPlanId: sourceBlock.weeklyPlanId },
            orderBy: { order: 'asc' },
        })

        const sourceIndex = dayBlocks.findIndex(b => b.id === blockId)
        const targetIndex = dayBlocks.findIndex(b => b.id === targetBlockId)

        if (sourceIndex === -1 || targetIndex === -1) {
            return NextResponse.json({ success: false, error: 'Block not in day list' }, { status: 404 })
        }

        const reordered = [...dayBlocks]
        const [moved] = reordered.splice(sourceIndex, 1)
        reordered.splice(targetIndex, 0, moved)

        await prisma.$transaction(
            reordered.map((block, index) =>
                prisma.dailyBlock.update({
                    where: { id: block.id },
                    data: { order: index },
                })
            )
        )

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error reordering blocks:', error)
        return NextResponse.json({ success: false, error: 'Failed to reorder blocks' }, { status: 500 })
    }
}
