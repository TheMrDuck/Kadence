import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

interface BlockOrder {
    id: string
    order: number
}

// POST - Reorder blocks (bulk reorder)
export async function POST(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const { blocks } = await request.json() as { blocks: BlockOrder[] }

        if (!blocks || !Array.isArray(blocks)) {
            return NextResponse.json({ success: false, error: 'Invalid blocks data' }, { status: 400 })
        }

        // Verify ownership of all blocks
        const blockIds = blocks.map(b => b.id)
        const existingBlocks = await prisma.dailyBlock.findMany({
            where: { id: { in: blockIds } },
            include: { goal: true }
        })

        for (const block of existingBlocks) {
            if (block.goal?.userId !== userId) {
                return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 })
            }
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

// PATCH - Reorder single block relative to another (supports cross-day moves)
export async function PATCH(request: NextRequest) {
    try {
        const userId = await requireAuth(request)
        const { blockId, targetBlockId, targetDayOfWeek } = await request.json()

        if (!blockId || !targetBlockId) {
            return NextResponse.json({ success: false, error: 'Missing blockId or targetBlockId' }, { status: 400 })
        }

        const sourceBlock = await prisma.dailyBlock.findUnique({ 
            where: { id: blockId },
            include: { goal: true }
        })
        const targetBlock = await prisma.dailyBlock.findUnique({ 
            where: { id: targetBlockId },
            include: { goal: true }
        })

        if (!sourceBlock || !targetBlock) {
            return NextResponse.json({ success: false, error: 'Block not found' }, { status: 404 })
        }

        // Verify ownership
        if (sourceBlock.goal?.userId !== userId || targetBlock.goal?.userId !== userId) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 })
        }

        // Determine target day
        const destDay = targetDayOfWeek || targetBlock.dayOfWeek

        // If moving to a different day, update the block's day and date
        if (sourceBlock.dayOfWeek !== destDay) {
            // Get the date for the target day from the target block's date
            const targetDate = targetBlock.date

            await prisma.dailyBlock.update({
                where: { id: blockId },
                data: {
                    dayOfWeek: destDay,
                    date: targetDate,
                    order: targetBlock.order,
                },
            })

            // Reorder all blocks in the target day
            const targetDayBlocks = await prisma.dailyBlock.findMany({
                where: { dayOfWeek: destDay, weeklyPlanId: sourceBlock.weeklyPlanId },
                orderBy: { order: 'asc' },
            })

            // Insert the moved block at the target position
            const filtered = targetDayBlocks.filter(b => b.id !== blockId)
            const insertIndex = filtered.findIndex(b => b.id === targetBlockId)
            filtered.splice(insertIndex, 0, { ...sourceBlock, dayOfWeek: destDay, date: targetDate } as any)

            await prisma.$transaction(
                filtered.map((block, index) =>
                    prisma.dailyBlock.update({
                        where: { id: block.id },
                        data: { order: index },
                    })
                )
            )

            // Also reorder source day blocks
            const sourceDayBlocks = await prisma.dailyBlock.findMany({
                where: { dayOfWeek: sourceBlock.dayOfWeek, weeklyPlanId: sourceBlock.weeklyPlanId },
                orderBy: { order: 'asc' },
            })

            await prisma.$transaction(
                sourceDayBlocks.map((block, index) =>
                    prisma.dailyBlock.update({
                        where: { id: block.id },
                        data: { order: index },
                    })
                )
            )
        } else {
            // Same-day reorder (existing logic)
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
        }

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error reordering blocks:', error)
        return NextResponse.json({ success: false, error: 'Failed to reorder blocks' }, { status: 500 })
    }
}
