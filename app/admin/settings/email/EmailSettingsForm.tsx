"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Pencil } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { readJsonResponse } from "@/lib/utils";
import {
  ADMIN_CANCEL_BUTTON_CLASS,
  ADMIN_CARD_CLASS,
  ADMIN_INPUT_CLASS,
  ADMIN_PRIMARY_BUTTON_CLASS,
} from "../../_components/AdminUI";

interface EmailSettingsFormProps {
  activeEmail: string | null;
}

export function EmailSettingsForm({ activeEmail }: EmailSettingsFormProps) {
  const router = useRouter();
  const [currentEmail, setCurrentEmail] = useState(activeEmail);
  const [email, setEmail] = useState(activeEmail ?? "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const trimmedEmail = email.trim();
  const hasEmail = trimmedEmail.length > 0;
  const isValidEmail = hasEmail && z.email().safeParse(trimmedEmail).success;
  const emailChanged = trimmedEmail !== (currentEmail?.trim() ?? "");
  const hasFormatError = hasEmail && !isValidEmail;

  const toggleEditor = () => {
    setError("");
    setSuccess("");
    if (!isEditing) {
      setEmail(currentEmail ?? "");
    }
    setIsEditing(!isEditing);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidEmail || !emailChanged) {
      return;
    }

    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      const response = await fetch("/api/admin/settings/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail }),
      });
      const result = await readJsonResponse<{ error?: string }>(response);

      if (!response.ok) {
        setError(result?.error ?? "The admin email address could not be updated.");
        return;
      }

      setCurrentEmail(trimmedEmail);
      setIsEditing(false);
      setSuccess("The admin email address was updated.");
      router.refresh();
    } catch {
      setError("The admin email address could not be updated. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className={`mt-6 max-w-xl ${ADMIN_CARD_CLASS} p-6`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Active notification address
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Used for contact notifications and as the reply-to address for admin replies.
      </p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <strong className="break-all font-body text-base font-bold text-blue-950">
          {currentEmail ?? <span className="font-normal text-slate-500">Not configured</span>}
        </strong>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={isSaving}
          aria-label={isEditing ? "Hide email editor" : "Edit email address"}
          title={isEditing ? "Hide email editor" : "Edit email address"}
          onClick={toggleEditor}
          className="shrink-0 text-blue-950 hover:bg-blue-50"
        >
          <Pencil aria-hidden="true" />
        </Button>
      </div>

      {isEditing && (
        <form className="mt-5 space-y-4 border-t border-slate-200 pt-5" onSubmit={handleSubmit}>
          <label htmlFor="admin-email" className="block space-y-2 text-sm font-semibold text-slate-700">
            Email address
            <Input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              disabled={isSaving}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError("");
              }}
              placeholder="admin@example.com"
              aria-invalid={Boolean(error) || hasFormatError}
              aria-describedby={
                hasFormatError
                  ? "admin-email-format-error"
                  : error
                    ? "admin-email-error"
                    : undefined
              }
              className={ADMIN_INPUT_CLASS}
            />
          </label>
          {hasFormatError ? (
            <p id="admin-email-format-error" role="alert" className="text-sm font-medium text-red-800">
              Enter a valid email address.
            </p>
          ) : error ? (
            <p id="admin-email-error" role="alert" className="text-sm font-medium text-red-800">
              {error}
            </p>
          ) : null}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={toggleEditor}
              className={ADMIN_CANCEL_BUTTON_CLASS}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving || !emailChanged || !isValidEmail}
              className={ADMIN_PRIMARY_BUTTON_CLASS}
            >
              {isSaving && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
              {isSaving ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </form>
      )}
      {!isEditing && success && (
        <p role="status" className="mt-3 text-sm font-medium text-emerald-700">
          {success}
        </p>
      )}
    </div>
  );
}
