import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { getStorage } from '@/lib/journal-storage'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ filename: string | string[] }> }
) {
  try {
    const userId = await requireAuth(req)
    const rawParams = await params
    const filename = Array.isArray(rawParams.filename)
      ? rawParams.filename.join('/')
      : rawParams.filename

    if (!filename) {
      return NextResponse.json({ error: 'Missing filename' }, { status: 400 })
    }

    // Security: ensure the filename path starts with the user's ID
    if (!filename.startsWith(`${userId}/`)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const storage = getStorage()
    const result = await storage.get(filename)

    if (!result) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    return new NextResponse(new Uint8Array(result.data), {
      headers: {
        'Content-Type': result.contentType,
        'Cache-Control': 'private, max-age=31536000',
      },
    })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
