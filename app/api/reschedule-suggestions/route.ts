import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { generateRescheduleSuggestions } from '@/lib/planner/smart-rescheduler'

// GET /api/reschedule-suggestions - Get smart reschedule suggestions
export async function GET(request: NextRequest) {
    try {
        const userId = await requireAuth(request)

        const suggestions = await generateRescheduleSuggestions(userId)

        return NextResponse.json({
            success: true,
            data: suggestions,
        })
    } catch (error) {
        console.error('Error generating reschedule suggestions:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to generate suggestions' },
            { status: 500 }
        )
    }
}
