import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { getStorage } from '@/lib/journal-storage'
import { fileTypeFromBuffer } from 'file-type'
import sharp from 'sharp'

const MAX_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_DIMENSION = 1920

export async function POST(req: NextRequest) {
  try {
    const userId = await requireAuth(req)

    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File too large (max 5MB)' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Content sniffing — reject SVG
    const detected = await fileTypeFromBuffer(buffer)
    const mimeType = detected?.mime || file.type

    if (!ALLOWED_TYPES.includes(mimeType)) {
      return NextResponse.json({ error: 'Invalid file type. Allowed: JPEG, PNG, WebP' }, { status: 400 })
    }

    if (mimeType === 'image/svg+xml') {
      return NextResponse.json({ error: 'SVG files are not allowed for security' }, { status: 400 })
    }

    // Process with Sharp: resize, convert to WebP, strip metadata
    const processed = await sharp(buffer)
      .resize(MAX_DIMENSION, MAX_DIMENSION, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer()

    // Generate safe filename
    const timestamp = Date.now()
    const filename = `${userId}/${timestamp}.webp`

    const storage = getStorage()
    const { url } = await storage.put(filename, processed, 'image/webp')

    return NextResponse.json({ success: true, data: { url, filename } }, { status: 201 })
  } catch (error) {
    console.error('Image upload error:', error)
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json({ error: 'Internal server error', detail: message }, { status: 500 })
  }
}
