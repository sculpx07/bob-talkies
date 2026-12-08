/** Admin → Settings → Storage (bob-admin GET /storage-settings). The secret key never comes back. */
export interface StorageSettings {
  /** where new uploads go */
  driver: 'local' | 's3'
  /** 'admin' once saved here, else the server's .env */
  source: 'admin' | 'env'
  s3: {
    bucket: string
    region: string
    accessKeyId: string
    hasSecret: boolean
    secretLast4: string
    /** CDN / CloudFront address for file URLs; '' = the bucket's own URL */
    publicUrl: string
    keyPrefix: string
    /** S3-compatible services only */
    endpoint: string
    forcePathStyle: boolean
  }
  /** the server can store secrets (SETTINGS_ENCRYPTION_KEY is set) */
  canStoreSecrets: boolean
  lastCheck: { at: string; ok: boolean; message: string } | null
  updatedAt: string | null
}

export interface StorageSettingsPatch {
  driver?: StorageSettings['driver']
  s3?: Partial<Omit<StorageSettings['s3'], 'hasSecret' | 'secretLast4'> & { secretAccessKey: string }>
}

export interface StorageTestResult {
  ok: boolean
  message: string
  steps: Array<{ step: 'upload' | 'public' | 'delete'; ok: boolean; message: string }>
}
