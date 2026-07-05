import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createHash } from 'crypto'

function hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex')
}

export async function POST(req: NextRequest) {
    try {
        const { token } = await req.json()

        if (!token) {
            return NextResponse.json(
                { valid: false, message: 'Token is required' },
                { status: 400 }
            )
        }

        const hashedToken = hashToken(token)

        const user = await prisma.user.findFirst({
            where: {
                passwordResetToken: hashedToken,
                passwordResetExpires: {
                    gt: new Date(),
                },
                deletedAt: null,
            },
        })

        if (!user) {
            return NextResponse.json(
                { valid: false, message: 'Invalid or expired token' },
                { status: 400 }
            )
        }

        return NextResponse.json({ valid: true })
    } catch (error) {
        console.error('[TOKEN VALIDATION] Error:', error)
        return NextResponse.json(
            { valid: false, message: 'Something went wrong' },
            { status: 500 }
        )
    }
}
