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
