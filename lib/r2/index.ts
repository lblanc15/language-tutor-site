import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Returns the configured Cloudflare R2 bucket binding for the current environment.
 */
export async function getBucket() {
  const { env } = await getCloudflareContext({ async: true });

  if (!env.BUCKET) {
    throw new Error("Cloudflare R2 binding BUCKET is not configured.");
  }

  return env.BUCKET;
}
