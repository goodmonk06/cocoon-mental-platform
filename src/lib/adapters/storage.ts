/**
 * Storage Adapter Interface
 *
 * Abstraction for file storage (uploads, exports, backups, etc.)
 * Implementations can use local filesystem, S3, Google Cloud Storage, etc.
 */

export interface StorageMetadata {
  contentType?: string
  size?: number
  lastModified?: Date
  customMetadata?: Record<string, string>
}

export interface StorageObject {
  key: string
  url: string
  metadata: StorageMetadata
}

export interface IStorageAdapter {
  /**
   * Upload a file
   */
  upload(
    key: string,
    data: Buffer | string,
    metadata?: StorageMetadata
  ): Promise<StorageObject>

  /**
   * Download a file
   */
  download(key: string): Promise<Buffer>

  /**
   * Delete a file
   */
  delete(key: string): Promise<void>

  /**
   * Check if file exists
   */
  exists(key: string): Promise<boolean>

  /**
   * Get file metadata
   */
  getMetadata(key: string): Promise<StorageMetadata>

  /**
   * List files with optional prefix
   */
  list(prefix?: string): Promise<StorageObject[]>

  /**
   * Get a signed URL for temporary access
   */
  getSignedUrl(key: string, expiresIn?: number): Promise<string>
}

// ========================================
// Local Filesystem Adapter
// ========================================

import fs from 'fs/promises'
import path from 'path'

export class LocalStorageAdapter implements IStorageAdapter {
  constructor(private basePath: string = './storage') {}

  async upload(
    key: string,
    data: Buffer | string,
    metadata?: StorageMetadata
  ): Promise<StorageObject> {
    const filePath = path.join(this.basePath, key)
    const dirPath = path.dirname(filePath)

    // Ensure directory exists
    await fs.mkdir(dirPath, { recursive: true })

    // Write file
    await fs.writeFile(filePath, data)

    // Store metadata in a companion .meta file
    if (metadata) {
      await fs.writeFile(
        `${filePath}.meta`,
        JSON.stringify(metadata, null, 2)
      )
    }

    const stats = await fs.stat(filePath)

    return {
      key,
      url: `file://${filePath}`,
      metadata: {
        size: stats.size,
        lastModified: stats.mtime,
        ...metadata,
      },
    }
  }

  async download(key: string): Promise<Buffer> {
    const filePath = path.join(this.basePath, key)
    return await fs.readFile(filePath)
  }

  async delete(key: string): Promise<void> {
    const filePath = path.join(this.basePath, key)
    await fs.unlink(filePath)

    // Also delete metadata file if exists
    try {
      await fs.unlink(`${filePath}.meta`)
    } catch {
      // Ignore if meta file doesn't exist
    }
  }

  async exists(key: string): Promise<boolean> {
    const filePath = path.join(this.basePath, key)
    try {
      await fs.access(filePath)
      return true
    } catch {
      return false
    }
  }

  async getMetadata(key: string): Promise<StorageMetadata> {
    const filePath = path.join(this.basePath, key)
    const stats = await fs.stat(filePath)

    let customMetadata: Record<string, string> | undefined

    // Try to read .meta file
    try {
      const metaContent = await fs.readFile(`${filePath}.meta`, 'utf-8')
      const meta = JSON.parse(metaContent)
      customMetadata = meta.customMetadata
    } catch {
      // Ignore if meta file doesn't exist
    }

    return {
      size: stats.size,
      lastModified: stats.mtime,
      customMetadata,
    }
  }

  async list(prefix?: string): Promise<StorageObject[]> {
    const searchPath = prefix
      ? path.join(this.basePath, prefix)
      : this.basePath

    try {
      const files = await fs.readdir(searchPath, { recursive: true })

      const objects: StorageObject[] = []

      for (const file of files) {
        // Skip .meta files
        if (file.toString().endsWith('.meta')) continue

        const filePath = path.join(searchPath, file.toString())
        const stats = await fs.stat(filePath)

        if (stats.isFile()) {
          const key = prefix
            ? path.join(prefix, file.toString())
            : file.toString()

          objects.push({
            key,
            url: `file://${filePath}`,
            metadata: {
              size: stats.size,
              lastModified: stats.mtime,
            },
          })
        }
      }

      return objects
    } catch {
      return []
    }
  }

  async getSignedUrl(key: string, expiresIn?: number): Promise<string> {
    // Local files don't need signed URLs
    const filePath = path.join(this.basePath, key)
    return `file://${filePath}`
  }
}

// ========================================
// S3 Storage Adapter (stub)
// ========================================

export class S3StorageAdapter implements IStorageAdapter {
  constructor(
    private config: {
      bucket: string
      region: string
      accessKeyId: string
      secretAccessKey: string
    }
  ) {}

  async upload(
    key: string,
    data: Buffer | string,
    metadata?: StorageMetadata
  ): Promise<StorageObject> {
    // TODO: Implement with AWS SDK
    console.log('[S3] Would upload:', { bucket: this.config.bucket, key })

    return {
      key,
      url: `https://${this.config.bucket}.s3.${this.config.region}.amazonaws.com/${key}`,
      metadata: metadata || {},
    }
  }

  async download(key: string): Promise<Buffer> {
    // TODO: Implement with AWS SDK
    throw new Error('S3 download not implemented')
  }

  async delete(key: string): Promise<void> {
    // TODO: Implement with AWS SDK
    console.log('[S3] Would delete:', { bucket: this.config.bucket, key })
  }

  async exists(key: string): Promise<boolean> {
    // TODO: Implement with AWS SDK
    return false
  }

  async getMetadata(key: string): Promise<StorageMetadata> {
    // TODO: Implement with AWS SDK
    return {}
  }

  async list(prefix?: string): Promise<StorageObject[]> {
    // TODO: Implement with AWS SDK
    return []
  }

  async getSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    // TODO: Implement with AWS SDK
    return `https://${this.config.bucket}.s3.${this.config.region}.amazonaws.com/${key}?expires=${expiresIn}`
  }
}

// ========================================
// Storage Service
// ========================================

class StorageService {
  private adapter: IStorageAdapter

  constructor(adapter?: IStorageAdapter) {
    this.adapter = adapter || new LocalStorageAdapter()
  }

  /**
   * Set the storage adapter
   */
  setAdapter(adapter: IStorageAdapter) {
    this.adapter = adapter
  }

  /**
   * Upload a file
   */
  upload(
    key: string,
    data: Buffer | string,
    metadata?: StorageMetadata
  ): Promise<StorageObject> {
    return this.adapter.upload(key, data, metadata)
  }

  /**
   * Download a file
   */
  download(key: string): Promise<Buffer> {
    return this.adapter.download(key)
  }

  /**
   * Delete a file
   */
  delete(key: string): Promise<void> {
    return this.adapter.delete(key)
  }

  /**
   * Check if file exists
   */
  exists(key: string): Promise<boolean> {
    return this.adapter.exists(key)
  }

  /**
   * Get file metadata
   */
  getMetadata(key: string): Promise<StorageMetadata> {
    return this.adapter.getMetadata(key)
  }

  /**
   * List files
   */
  list(prefix?: string): Promise<StorageObject[]> {
    return this.adapter.list(prefix)
  }

  /**
   * Get signed URL
   */
  getSignedUrl(key: string, expiresIn?: number): Promise<string> {
    return this.adapter.getSignedUrl(key, expiresIn)
  }
}

// Export singleton
export const storageService = new StorageService()
