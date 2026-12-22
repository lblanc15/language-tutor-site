export const PAYMENT_WINDOW_PRESETS = [
  { minutes: 10, label: "10 minutes" },
  { minutes: 30, label: "30 minutes" },
  { minutes: 60, label: "1 hour" },
  { minutes: 1440, label: "1 day" },
  { minutes: 2880, label: "2 days" },
  { minutes: 4320, label: "3 days" },
  { minutes: 10080, label: "1 week" },
  { minutes: 43200, label: "1 month" },
] as const;

export type PaymentWindowMinutes = (typeof PAYMENT_WINDOW_PRESETS)[number]["minutes"];

export const ALLOWED_PAYMENT_WINDOW_MINUTES: readonly number[] = PAYMENT_WINDOW_PRESETS.map(
  (preset) => preset.minutes,
);

export const DEFAULT_PAYMENT_WINDOW_MINUTES: PaymentWindowMinutes = 2880;
export const PHILIPPINES_TIME_ZONE = "Asia/Manila";

export function computeExpiresAt(from: Date, paymentWindowMinutes: number): Date {
  const safeMinutes = Math.max(1, Math.min(43200, Math.round(paymentWindowMinutes)));
  return new Date(from.getTime() + safeMinutes * 60 * 1000);
}

export function isPaymentLinkExpired(
  link: { isPaid: boolean; expiresAt: Date | null; expiredAt?: Date | null },
  now: Date = new Date(),
): boolean {
  if (link.isPaid) return false;
  if (link.expiredAt) return true;
  if (!link.expiresAt) return false;
  return now.getTime() >= link.expiresAt.getTime();
}

export function formatDeadlinePht(date: Date): string {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: PHILIPPINES_TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  return `${formatted} PHT (UTC+8)`;
}
