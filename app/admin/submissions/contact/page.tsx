import { asc, desc, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  contactInquiryTopics,
  contactSubmissionReplies,
  contactSubmissions,
  type ContactInquiryTopic,
  type ContactSubmission,
  type ContactSubmissionReplyRecord,
} from "@/lib/db/schema";
import { AdminBusyProvider } from "../../_components/AdminBusyContext";
import { ADMIN_CARD_CLASS, ADMIN_ERROR_BANNER_CLASS } from "../../_components/AdminUI";
import { ContactInquiryTopicManager } from "./ContactInquiryTopicManager";
import { ContactSubmissionDelete } from "./ContactSubmissionDelete";
import { ContactSubmissionReply } from "./ContactSubmissionReply";

export default async function ContactSubmissionsPage() {
  let submissions: ContactSubmission[] = [];
  let replies: ContactSubmissionReplyRecord[] = [];
  let topics: ContactInquiryTopic[] = [];
  let databaseError = false;

  try {
    const db = await getDb();
    submissions = await db
      .select()
      .from(contactSubmissions)
      .orderBy(desc(contactSubmissions.createdAt))
      .limit(50);
    topics = await db
      .select()
      .from(contactInquiryTopics)
      .orderBy(asc(contactInquiryTopics.topic));

    if (submissions.length > 0) {
      replies = await db
        .select()
        .from(contactSubmissionReplies)
        .where(inArray(contactSubmissionReplies.submissionId, submissions.map(({ id }) => id)))
        .orderBy(asc(contactSubmissionReplies.sentAt));
    }
  } catch {
    databaseError = true;
  }

  const repliesBySubmission = new Map<number, ContactSubmissionReplyRecord[]>();
  for (const reply of replies) {
    const submissionReplies = repliesBySubmission.get(reply.submissionId) ?? [];
    submissionReplies.push(reply);
    repliesBySubmission.set(reply.submissionId, submissionReplies);
  }

  return (
    <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        {databaseError ? (
          <p className={ADMIN_ERROR_BANNER_CLASS}>
            Contact messages are temporarily unavailable.
          </p>
        ) : submissions.length === 0 ? (
          <div className={`${ADMIN_CARD_CLASS} p-6`}>
            <h2 className="font-heading text-base font-bold text-blue-950">Contact messages</h2>
            <p className="mt-2 font-body text-sm text-slate-600">
              No contact messages yet.
            </p>
          </div>
        ) : (
          <div className={`${ADMIN_CARD_CLASS} overflow-hidden`}>
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h2 className="font-heading text-base font-bold text-blue-950">Contact messages</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Send a one-off reply here; continue follow-up threads from your personal email.
                </p>
              </div>
              <span className="inline-flex shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                {submissions.length} {submissions.length === 1 ? "message" : "messages"}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left font-body text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3.5 font-semibold">Received</th>
                    <th className="px-4 py-3.5 font-semibold">Topic</th>
                    <th className="px-4 py-3.5 font-semibold">Sender</th>
                    <th className="px-4 py-3.5 font-semibold">Message</th>
                    <th className="px-4 py-3.5 font-semibold">Sent reply</th>
                    <th className="px-4 py-3.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {submissions.map((submission) => {
                    const submissionReplies = repliesBySubmission.get(submission.id) ?? [];
                    const hasReplied = submissionReplies.length > 0;

                    return (
                      <tr key={submission.id} className="transition-colors hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-4 align-top text-xs text-slate-500">
                          <p className="font-medium text-slate-700">
                            {submission.createdAt.toLocaleDateString(undefined, {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </p>
                          <p>
                            {submission.createdAt.toLocaleTimeString(undefined, {
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 align-top">
                          <span className="inline-flex rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-900">
                            {submission.inquiryTopic}
                          </span>
                        </td>
                        <td className="px-4 py-4 align-top">
                          <p className="font-semibold text-blue-950">{submission.name}</p>
                          <p className="text-xs text-slate-500">{submission.email}</p>
                        </td>
                        <td className="min-w-56 max-w-md whitespace-pre-wrap px-4 py-4 align-top">
                          {submission.message}
                        </td>
                        <td className="min-w-52 max-w-md px-4 py-4 align-top">
                          {hasReplied ? (
                            <div className="space-y-3">
                              {submissionReplies.map((reply) => (
                                <article key={reply.id}>
                                  <p className="mb-1 text-xs font-semibold text-slate-500">
                                    Sent {reply.sentAt.toLocaleString(undefined, {
                                      year: "numeric",
                                      month: "numeric",
                                      day: "numeric",
                                      hour: "numeric",
                                      minute: "2-digit",
                                    })}
                                  </p>
                                  <p className="whitespace-pre-wrap">{reply.message}</p>
                                </article>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500">No reply sent</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 align-top">
                          <AdminBusyProvider>
                            <div className="flex items-center justify-end gap-1">
                              <ContactSubmissionReply
                                submissionId={submission.id}
                                name={submission.name}
                                email={submission.email}
                                hasReplied={hasReplied}
                              />
                              <ContactSubmissionDelete
                                submissionId={submission.id}
                                name={submission.name}
                              />
                            </div>
                          </AdminBusyProvider>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      {!databaseError && (
        <div className="lg:sticky lg:top-6">
          <ContactInquiryTopicManager initialTopics={topics} />
        </div>
      )}
    </div>
  );
}
