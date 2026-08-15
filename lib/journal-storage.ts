import { put, del, get as blobGet } from '@vercel/blob'
import path from 'path'
import fs from 'fs/promises'
import os from 'os'

const BLOB_READ_WRITE_TOKEN = process.env.BLOB_READ_WRITE_TOKEN

export interface StorageAdapter {
  put(key: string, data: Buffer, contentType: string): Promise<{ url: string }>
  get(key: string): Promise<{ data: Buffer; contentType: string } | null>
  del(key: string): Promise<void>
}

class VercelBlobStorage implements StorageAdapter {
  async put(key: string, data: Buffer, contentType: string) {
    const blob = await put(key, data, {
      access: 'public',
      contentType,
      addRandomSuffix: false,
    })
    return { url: blob.url }
  }

  async get(key: string) {
    try {
      const result = await blobGet(key, { access: 'public', token: BLOB_READ_WRITE_TOKEN })
      if (!result?.blob?.url) return null
      const response = await fetch(result.blob.url)
      if (!response.ok) return null
      const arrayBuffer = await response.arrayBuffer()
      const data = Buffer.from(arrayBuffer)
      const contentType = response.headers.get('content-type') || 'application/octet-stream'
      return { data, contentType }
    } catch {
      return null
    }
  }

  async del(key: string) {
    await del(key)
  }
}

class LocalFileStorage implements StorageAdapter {
  private baseDir: string

  constructor() {
    this.baseDir = path.join(os.tmpdir(), 'kadence-journal-images')
  }

  private async ensureDir() {
    await fs.mkdir(this.baseDir, { recursive: true })
  }

  private filePath(key: string) {
    return path.join(this.baseDir, key)
  }

  async put(key: string, data: Buffer, contentType: string) {
    const filePath = this.filePath(key)
    await fs.mkdir(path.dirname(filePath), { recursive: true })
    await fs.writeFile(filePath, data)
    return { url: `/api/journal/images/${key}` }
  }

  async get(key: string) {
    try {
      const data = await fs.readFile(this.filePath(key))
      return { data, contentType: 'application/octet-stream' }
    } catch {
      return null
    }
  }

  async del(key: string) {
    try {
      await fs.unlink(this.filePath(key))
    } catch {
      // Ignore if file doesn't exist
    }
  }
}

export function getStorage(): StorageAdapter {
  if (BLOB_READ_WRITE_TOKEN) {
    return new VercelBlobStorage()
  }
  return new LocalFileStorage()
}
