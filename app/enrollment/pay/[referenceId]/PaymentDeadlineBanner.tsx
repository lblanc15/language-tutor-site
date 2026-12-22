"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { useRouter } from "next/navigation";

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m remaining`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s remaining`;
  if (minutes > 0) return `${minutes}m ${seconds}s remaining`;
  return `${seconds}s remaining`;
}

export function PaymentDeadlineBanner({
  expiresAtIso,
  deadlineText,
}: {
  expiresAtIso: string;
  deadlineText: string;
}) {
  const router = useRouter();
  const expiresAtMs = new Date(expiresAtIso).getTime();
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  useEffect(() => {
    let refreshed = false;

    const tick = () => {
      const next = expiresAtMs - Date.now();
      setRemainingMs(Math.max(0, next));
      if (next <= 0 && !refreshed) {
        refreshed = true;
        router.refresh();
      }
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [expiresAtMs, router]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
      <div className="flex items-center gap-2 font-semibold">
        <Clock className="size-4 shrink-0 text-amber-700" aria-hidden="true" />
        <span>Payment deadline: {deadlineText}</span>
      </div>
      {remainingMs !== null && (
        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-amber-800 ring-1 ring-amber-200">
          {remainingMs > 0 ? formatRemaining(remainingMs) : "Expired — refreshing..."}
        </span>
      )}
    </div>
  );
}
