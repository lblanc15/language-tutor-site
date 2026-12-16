import type { PaymentMethodQrKind } from "@/lib/db/schema";

export function getExpectedPaymentStageKeys(numberOfPayments: number): string[] {
  const totalPayments = Math.max(1, numberOfPayments);
  if (totalPayments > 1) {
    return [
      "down_payment-1",
      ...Array.from({ length: totalPayments }, (_, idx) => `installment-${idx + 1}`),
    ];
  }
  return ["installment-1"];
}

export function hasUnpaidPreviousStage(
  expectedKeys: string[],
  links: Array<{ kind: PaymentMethodQrKind; sequence: number; isPaid: boolean }>,
  kind: PaymentMethodQrKind,
  sequence: number,
): boolean {
  const targetIndex = expectedKeys.indexOf(`${kind}-${sequence}`);
  if (targetIndex === -1) return true;
  if (targetIndex === 0) return false;

  const paidKeys = new Set(
    links.filter((link) => link.isPaid).map((link) => `${link.kind}-${link.sequence}`),
  );
  return expectedKeys.slice(0, targetIndex).some((prevKey) => !paidKeys.has(prevKey));
}

export function parseInstallmentDueSessions(
  raw: string | null | undefined,
  numberOfPayments: number,
): (number | null)[] {
  if (numberOfPayments <= 1) return [];
  let parsed: unknown = [];
  if (raw) {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = [];
    }
  }
  const items = Array.isArray(parsed) ? parsed : [];
  return Array.from({ length: numberOfPayments }, (_, idx) => {
    const value = items[idx];
    return typeof value === "number" && Number.isInteger(value) && value >= 1 ? value : null;
  });
}

export function computeInstallmentAmounts(
  rate: number,
  downPayment: number,
  numberOfPayments: number,
): number[] {
  const count = Math.max(1, numberOfPayments);
  if (count <= 1) return [rate];
  const remaining = Math.max(0, rate - Math.max(0, downPayment));
  const base = Math.floor(remaining / count);
  const remainder = remaining % count;
  return Array.from({ length: count }, (_, idx) =>
    base + (idx === count - 1 ? remainder : 0),
  );
}
