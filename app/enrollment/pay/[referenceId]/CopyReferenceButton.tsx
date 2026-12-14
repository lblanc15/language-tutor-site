"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CopyReferenceButton({ referenceId }: { referenceId: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referenceId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in insecure contexts
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => void handleCopy()}
      className="h-8 shrink-0 gap-1.5 rounded-lg border-red-200 bg-white px-3 text-xs font-semibold text-red-800 hover:bg-red-50 hover:text-red-900"
    >
      {copied ? (
        <>
          <Check className="size-3.5 text-emerald-700" aria-hidden="true" />
          Copied
        </>
      ) : (
        <>
          <Copy className="size-3.5" aria-hidden="true" />
          Copy ID
        </>
      )}
    </Button>
  );
}
