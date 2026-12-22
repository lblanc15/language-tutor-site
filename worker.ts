// @ts-expect-error Generated at build time by `opennextjs-cloudflare build`.
import openNextWorker from "./.open-next/worker.js";

const DEFAULT_SITE_ORIGIN = "https://www.ricospanishacademy.com";
const CRON_ENDPOINT_PATH = "/api/internal/cron/expire-payment-links";
const CRON_SECRET_HEADER = "x-cron-secret";

interface CronEnv extends CloudflareEnv {
  CRON_SECRET?: string;
  SITE_URL?: string;
}

async function runExpiredPaymentLinksSweep(env: CronEnv): Promise<void> {
  if (!env.CRON_SECRET) {
    console.warn("Skipping scheduled expiration sweep: CRON_SECRET is not configured.");
    return;
  }

  if (!env.WORKER_SELF_REFERENCE) {
    console.warn("Skipping scheduled expiration sweep: WORKER_SELF_REFERENCE binding is missing.");
    return;
  }

  const origin = env.SITE_URL?.trim() || DEFAULT_SITE_ORIGIN;
  const targetUrl = new URL(CRON_ENDPOINT_PATH, origin).toString();

  const response = await env.WORKER_SELF_REFERENCE.fetch(
    new Request(targetUrl, {
      method: "POST",
      headers: {
        [CRON_SECRET_HEADER]: env.CRON_SECRET,
      },
    }),
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(
      `Scheduled expiration sweep failed (${response.status}): ${detail.slice(0, 300)}`,
    );
  }
}

const worker = {
  fetch: openNextWorker.fetch,
  async scheduled(_controller: ScheduledController, env: CronEnv, ctx: ExecutionContext) {
    ctx.waitUntil(runExpiredPaymentLinksSweep(env));
  },
};

export default worker;
