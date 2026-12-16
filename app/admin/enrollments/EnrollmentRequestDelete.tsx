"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { readJsonResponse } from "@/lib/utils";
import { AdminDialog, AdminDialogFooterActions } from "../_components/AdminDialog";

interface EnrollmentRequestDeleteProps {
  uuid: string;
  fullName: string;
  retentionDays: number;
}

export function EnrollmentRequestDelete({
  uuid,
  fullName,
  retentionDays,
}: EnrollmentRequestDeleteProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setError("");
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/admin/enrollments/${uuid}`, {
        method: "DELETE",
      });
      const result = await readJsonResponse<{ error?: string }>(response);

      if (!response.ok) {
        setError(result?.error ?? "The record could not be deleted. Please try again.");
        return;
      }

      setIsOpen(false);
      toast.success("Expired enrollment record deleted.");
      router.refresh();
    } catch {
      setError("The record could not be deleted. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => {
          setError("");
          setIsOpen(true);
        }}
        aria-label={`Delete expired record for ${fullName}`}
        title={`Delete record (past ${retentionDays}-day retention)`}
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
        title="Delete expired enrollment record"
        description={
          <>
            Permanently remove the record and payment history for{" "}
            <span className="font-semibold text-blue-950">{fullName}</span> (past the{" "}
            {retentionDays}-day retention period). This action cannot be undone.
          </>
        }
        error={error}
        busy={isDeleting}
        footer={
          <AdminDialogFooterActions
            busy={isDeleting}
            confirmLabel="Delete record"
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
