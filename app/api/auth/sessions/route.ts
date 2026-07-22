import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, getUserFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const userId = await requireAuth(request)
    const currentUser = await getUserFromRequest(request)

    const sessions = await prisma.userSession.findMany({
      where: { userId, isActive: true },
      orderBy: { lastUsed: 'desc' },
      select: {
        id: true,
        tokenId: true,
        device: true,
        ip: true,
        lastUsed: true,
        createdAt: true,
        expiresAt: true,
        isActive: true,
      },
    })

    const formatted = sessions.map(s => ({
      id: s.id,
      device: s.device || 'Unknown device',
      ip: s.ip || null,
      lastUsed: s.lastUsed.toISOString(),
      createdAt: s.createdAt.toISOString(),
      expiresAt: s.expiresAt.toISOString(),
      isCurrent: s.tokenId === currentUser?.tokenId,
    }))

    return NextResponse.json({ success: true, data: formatted })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unauthorized'
    return NextResponse.json({ success: false, error: message }, { status: 401 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const userId = await requireAuth(request)
    const { sessionId } = await request.json()

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'sessionId is required' },
        { status: 400 }
      )
    }

    const session = await prisma.userSession.findFirst({
      where: { id: sessionId, userId },
    })

    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Session not found' },
        { status: 404 }
      )
    }

    await prisma.userSession.update({
      where: { id: sessionId },
      data: { isActive: false },
    })

    const isCurrentSession = session.tokenId === (await getUserFromRequest(request))?.tokenId

    return NextResponse.json({
      success: true,
      isCurrentSession,
      message: isCurrentSession ? 'Current session revoked' : 'Session revoked',
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unauthorized'
    return NextResponse.json({ success: false, error: message }, { status: 401 })
  }
}
