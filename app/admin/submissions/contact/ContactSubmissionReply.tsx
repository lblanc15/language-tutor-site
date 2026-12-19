"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { readJsonResponse } from "@/lib/utils";
import { useAdminBusy } from "../../_components/AdminBusyContext";
import { AdminDialog, AdminDialogFooterActions } from "../../_components/AdminDialog";
import { ADMIN_TEXTAREA_CLASS } from "../../_components/AdminUI";

interface ContactSubmissionReplyProps {
  submissionId: number;
  name: string;
  email: string;
  hasReplied?: boolean;
}

export function ContactSubmissionReply({
  submissionId,
  name,
  email,
  hasReplied = false,
}: ContactSubmissionReplyProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const { isAnyBusy, setBusy } = useAdminBusy(`reply-${submissionId}`);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (hasReplied || isSending || isAnyBusy) return;
    const trimmedMessage = message.trim();

    if (!trimmedMessage) {
      setError("Write a message before sending.");
      return;
    }

    setError("");
    setIsSending(true);
    setBusy(true);

    try {
      const response = await fetch("/api/admin/contact-submissions/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId, message: trimmedMessage }),
      });
      const result = await readJsonResponse<{ error?: string }>(response);

      if (!response.ok) {
        setError(result?.error ?? "The reply could not be sent. Please try again.");
        return;
      }

      setMessage("");
      setIsOpen(false);
      toast.success("Reply email sent successfully.");
      router.refresh();
    } catch {
      setError("The reply could not be sent. Please try again.");
    } finally {
      setIsSending(false);
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={hasReplied || isAnyBusy}
        onClick={() => {
          setError("");
          setIsOpen(true);
        }}
        aria-label={hasReplied ? `Already replied to ${name}; continue via personal email` : `Reply to ${name}`}
        title={hasReplied ? "Already replied — continue via personal email" : `Reply to ${name}`}
        className="text-blue-950 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Send aria-hidden="true" />
      </Button>
      <AdminDialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) setError("");
          setIsOpen(open);
        }}
        title={`Reply to ${name}`}
        description={
          <>
            To: <span className="font-semibold text-blue-950">{email}</span>
          </>
        }
        error={error}
        busy={isSending}
        onSubmit={handleSubmit}
        footer={
          <AdminDialogFooterActions
            busy={isSending}
            confirmLabel="Send reply"
            busyLabel="Sending..."
            confirmType="submit"
            confirmDisabled={!message.trim()}
            confirmIcon={<Send size={15} aria-hidden="true" />}
            onCancel={() => {
              setError("");
              setIsOpen(false);
            }}
          />
        }
      >
        <label
          htmlFor={`reply-message-${submissionId}`}
          className="block space-y-2 text-sm font-semibold text-slate-700"
        >
          Message
          <textarea
            id={`reply-message-${submissionId}`}
            name="message"
            required
            maxLength={10000}
            rows={7}
            disabled={isSending}
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
              setError("");
            }}
            placeholder="Write your reply..."
            aria-invalid={Boolean(error)}
            className={`${ADMIN_TEXTAREA_CLASS} min-h-40 resize-none overflow-y-auto`}
          />
        </label>
      </AdminDialog>
    </>
  );
}
