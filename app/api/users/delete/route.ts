import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserIdFromCookies } from '@/lib/auth'
import { sendAccountDeletionEmail } from '@/lib/email-service'

export async function DELETE(request: NextRequest) {
    try {
        // Verify authentication
        const { userId, authenticated } = await getUserIdFromCookies()

        if (!authenticated || !userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 401 }
            )
        }

        // Get request body to confirm deletion
        const body = await request.json()
        if (!body.confirmDelete) {
            return NextResponse.json(
                { success: false, error: 'Deletion not confirmed' },
                { status: 400 }
            )
        }

        // Get user email and name before deletion for email notification
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { email: true, name: true },
        })

        if (!user) {
            return NextResponse.json(
                { success: false, error: 'User not found' },
                { status: 404 }
            )
        }

        // Soft delete: mark user as deleted with timestamp (30-day grace period)
        // During grace period, user can attempt to re-login which will show recovery message
        // After 30 days, the delete cleanup can run to permanently remove old deleted accounts
        await prisma.user.update({
            where: { id: userId },
            data: {
                deletedAt: new Date(),
            },
        })

        // Send deletion confirmation email - await to ensure it completes and logs
        try {
            const emailResult = await sendAccountDeletionEmail(user.email, user.name || 'User')
            console.log('[EMAIL] Account deletion notification sent to:', user.email, 'Result:', emailResult)
        } catch (emailError) {
            console.error('Failed to send deletion email:', emailError)
            // Don't block account deletion if email fails
        }

        // Clear auth cookie
        const response = NextResponse.json(
            { 
                success: true, 
                message: 'Account deleted successfully. You have 30 days to recover it by logging in again. Check your email for details.' 
            },
            { status: 200 }
        )

        response.cookies.set('auth_token', '', {
            maxAge: 0,
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            path: '/',
        })

        return response
    } catch (error) {
        console.error('Error deleting account:', error)
        return NextResponse.json(
            { success: false, error: 'Failed to delete account' },
            { status: 500 }
        )
    }
}
