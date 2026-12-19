export interface StoredObject {
  body: ReadableStream;
  contentType?: string;
}

export interface PutObjectInput {
  key: string;
  body: ArrayBuffer | Uint8Array | string;
  contentType?: string;
}

/**
 * Contract for binary object storage providers.
 * Adapters must implement all methods to be wired into the API layer.
 */
export interface ObjectStoragePort {
  get(key: string): Promise<StoredObject | null>;
  put(input: PutObjectInput): Promise<void>;
  delete(key: string): Promise<void>;
}
