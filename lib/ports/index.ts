import "server-only";

import { PlunkEmailAdapter } from "@/lib/adapters/plunk-email";
import { R2StorageAdapter } from "@/lib/adapters/r2-storage";
import type { EmailPort } from "@/lib/ports/email";
import type { ObjectStoragePort } from "@/lib/ports/storage";

export type { EmailConfigResult, EmailMessage, EmailPort } from "@/lib/ports/email";
export type { ObjectStoragePort, PutObjectInput, StoredObject } from "@/lib/ports/storage";

/**
 * Composition root for server-side infrastructure ports.
 * Swap adapter implementations here without changing API route handlers.
 */
export const emailPort: EmailPort = new PlunkEmailAdapter();
export const storagePort: ObjectStoragePort = new R2StorageAdapter();
