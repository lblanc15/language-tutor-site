"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { readJsonResponse } from "@/lib/utils";
import { useAdminBusy } from "../../_components/AdminBusyContext";
import { AdminDialog, AdminDialogFooterActions } from "../../_components/AdminDialog";

interface ContactSubmissionDeleteProps {
  submissionId: number;
  name: string;
}

export function ContactSubmissionDelete({ submissionId, name }: ContactSubmissionDeleteProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const { isAnyBusy, setBusy } = useAdminBusy(`delete-${submissionId}`);

  const handleDelete = async () => {
    if (isDeleting || isAnyBusy) return;
    setError("");
    setIsDeleting(true);
    setBusy(true);

    try {
      const response = await fetch("/api/admin/contact-submissions/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId }),
      });
      const result = await readJsonResponse<{ error?: string }>(response);

      if (!response.ok) {
        setError(result?.error ?? "The inquiry could not be deleted. Please try again.");
        return;
      }

      setIsOpen(false);
      toast.success("Inquiry and reply history deleted.");
      router.refresh();
    } catch {
      setError("The inquiry could not be deleted. Please try again.");
    } finally {
      setIsDeleting(false);
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={isAnyBusy}
        onClick={() => {
          setError("");
          setIsOpen(true);
        }}
        aria-label={`Delete inquiry from ${name}`}
        title={`Delete inquiry from ${name}`}
        className="text-slate-500 hover:bg-red-50 hover:text-red-800"
      >
        <Trash2 aria-hidden="true" />
      </Button>
      <AdminDialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) setError("");
          setIsOpen(open);
        }}
        title="Delete inquiry"
        description={
          <>
            Permanently remove the inquiry from{" "}
            <span className="font-semibold text-blue-950">{name}</span> and its sent reply history.
            This action cannot be undone.
          </>
        }
        error={error}
        busy={isDeleting}
        footer={
          <AdminDialogFooterActions
            busy={isDeleting}
            confirmLabel="Delete inquiry"
            busyLabel="Deleting..."
            onCancel={() => {
              setError("");
              setIsOpen(false);
            }}
            onConfirm={() => void handleDelete()}
          />
        }
      />
    </>
  );
}
