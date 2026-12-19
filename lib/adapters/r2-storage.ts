import "server-only";

import type { ObjectStoragePort, PutObjectInput, StoredObject } from "@/lib/ports/storage";
import { getBucket } from "@/lib/r2";

export class R2StorageAdapter implements ObjectStoragePort {
  async get(key: string): Promise<StoredObject | null> {
    const bucket = await getBucket();
    const object = await bucket.get(key);
    if (!object) {
      return null;
    }

    return {
      body: object.body,
      contentType: object.httpMetadata?.contentType,
    };
  }

  async put(input: PutObjectInput): Promise<void> {
    const bucket = await getBucket();
    await bucket.put(input.key, input.body, {
      httpMetadata: input.contentType ? { contentType: input.contentType } : undefined,
    });
  }

  async delete(key: string): Promise<void> {
    const bucket = await getBucket();
    await bucket.delete(key);
  }
}
