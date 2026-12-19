"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ContactInquiryTopic } from "@/lib/db/schema";
import { readJsonResponse } from "@/lib/utils";
import { AdminDialog, AdminDialogFooterActions } from "../../_components/AdminDialog";
import {
  ADMIN_CARD_CLASS,
  ADMIN_ERROR_BANNER_CLASS,
  ADMIN_INPUT_CLASS,
  ADMIN_PRIMARY_BUTTON_CLASS,
} from "../../_components/AdminUI";

const createdTopicResponseSchema = z.object({
  topic: z.object({
    id: z.number().int(),
    topic: z.string(),
  }),
});
const topicErrorResponseSchema = z.object({ error: z.string() });

function getErrorMessage(body: unknown, fallback: string) {
  const parsed = topicErrorResponseSchema.safeParse(body);
  return parsed.success ? parsed.data.error : fallback;
}

interface ContactInquiryTopicManagerProps {
  initialTopics: ContactInquiryTopic[];
}

export function ContactInquiryTopicManager({ initialTopics }: ContactInquiryTopicManagerProps) {
  const router = useRouter();
  const [topics, setTopics] = useState(initialTopics);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [topic, setTopic] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [removeError, setRemoveError] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isAdding) return;
    const trimmedTopic = topic.trim();
    if (!trimmedTopic) {
      setDialogError("Enter a topic before adding it.");
      return;
    }

    setDialogError("");
    setIsAdding(true);

    try {
      const response = await fetch("/api/admin/contact-submissions/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: trimmedTopic }),
      });
      const result = await readJsonResponse<unknown>(response);
      const parsedTopic = createdTopicResponseSchema.safeParse(result);

      if (!response.ok || !parsedTopic.success) {
        setDialogError(getErrorMessage(result, "The inquiry topic could not be added. Please try again."));
        return;
      }

      const addedTopic = parsedTopic.data.topic;
      setTopics((currentTopics) =>
        [...currentTopics, addedTopic].sort((a, b) => a.topic.localeCompare(b.topic)),
      );
      setTopic("");
      setDialogOpen(false);
      toast.success("Topic added to the contact form.");
      router.refresh();
    } catch {
      setDialogError("The inquiry topic could not be added. Please try again.");
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemove = async (topicId: number) => {
    setRemoveError("");
    setRemovingId(topicId);

    try {
      const response = await fetch("/api/admin/contact-submissions/topics", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: topicId }),
      });
      const result = await readJsonResponse<unknown>(response);

      if (!response.ok) {
        setRemoveError(getErrorMessage(result, "The inquiry topic could not be removed. Please try again."));
        return;
      }

      setTopics((currentTopics) => currentTopics.filter(({ id }) => id !== topicId));
      toast.success("Topic removed. Existing inquiries keep their saved topic.");
      router.refresh();
    } catch {
      setRemoveError("The inquiry topic could not be removed. Please try again.");
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <section className={`${ADMIN_CARD_CLASS} p-5 font-body text-sm`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-bold text-blue-950">Inquiry topics</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Choices shown in the contact form.
          </p>
        </div>
        <Button
          type="button"
          className={`h-9 shrink-0 gap-1.5 px-3 text-xs ${ADMIN_PRIMARY_BUTTON_CLASS}`}
          disabled={isAdding || removingId !== null}
          onClick={() => {
            setTopic("");
            setDialogError("");
            setDialogOpen(true);
          }}
        >
          <Plus size={15} aria-hidden="true" />
          Add topic
        </Button>
      </div>
      {removeError && (
        <p role="alert" className={`mt-4 ${ADMIN_ERROR_BANNER_CLASS}`}>
          {removeError}
        </p>
      )}
      {topics.length > 0 ? (
        <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
          {topics.map(({ id, topic: topicLabel }) => (
            <li
              key={id}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-slate-50/70"
            >
              <span className="min-w-0 break-words text-xs font-semibold text-blue-950">{topicLabel}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${topicLabel}`}
                title={`Remove ${topicLabel}`}
                onClick={() => handleRemove(id)}
                disabled={isAdding || removingId !== null}
                className="shrink-0 text-slate-500 hover:bg-red-50 hover:text-red-800"
              >
                {removingId === id
                  ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                  : <Trash2 aria-hidden="true" />}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          No inquiry topics yet. Add at least one to enable the contact form.
        </p>
      )}
      <AdminDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) setDialogError("");
          setDialogOpen(open);
        }}
        title="Add inquiry topic"
        description="Add a topic choice to display in the public contact form."
        error={dialogError}
        busy={isAdding}
        onSubmit={handleAdd}
        footer={
          <AdminDialogFooterActions
            busy={isAdding}
            confirmLabel="Add topic"
            busyLabel="Adding..."
            confirmType="submit"
            confirmDisabled={!topic.trim()}
            confirmIcon={<Plus size={15} aria-hidden="true" />}
            onCancel={() => {
              setDialogError("");
              setDialogOpen(false);
            }}
          />
        }
      >
        <label htmlFor="new-inquiry-topic" className="block space-y-2 text-sm font-semibold text-slate-700">
          Topic name
          <Input
            id="new-inquiry-topic"
            name="topic"
            required
            maxLength={80}
            value={topic}
            onChange={(event) => {
              setTopic(event.target.value);
              setDialogError("");
            }}
            placeholder="e.g. Corporate Training"
            aria-invalid={Boolean(dialogError)}
            className={ADMIN_INPUT_CLASS}
            disabled={isAdding}
          />
        </label>
      </AdminDialog>
    </section>
  );
}
