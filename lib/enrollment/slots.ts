import "server-only";

import { render } from "@react-email/render";
import { and, asc, eq, isNull, lte, sql } from "drizzle-orm";
import {
  AdminSlotsAvailableEmail,
  EnrollmentPaymentExpiredEmail,
  type AdminSlotAlertItem,
} from "@/app/email-templates/slot-emails";
import type { getDb } from "@/lib/db";
import {
  enrollmentBatches,
  enrollmentPaymentLinks,
  enrollmentRequests,
  enrollmentSchedules,
  enrollmentSlotSettings,
  type EnrollmentSlotStatus,
} from "@/lib/db/schema";
import { emailPort } from "@/lib/ports";
import { DEFAULT_PAYMENT_WINDOW_MINUTES, formatDeadlinePht } from "./slot-helpers";
import type {
  NextWaitlistedStudent,
  ScheduleSlotSummary,
  SlotAllocationInput,
  SlotAllocationResult,
} from "./slot-types";

export {
  ALLOWED_PAYMENT_WINDOW_MINUTES,
  DEFAULT_PAYMENT_WINDOW_MINUTES,
  PAYMENT_WINDOW_PRESETS,
  PHILIPPINES_TIME_ZONE,
  computeExpiresAt,
  formatDeadlinePht,
  isPaymentLinkExpired,
} from "./slot-helpers";
export type {
  NextWaitlistedStudent,
  ScheduleSlotSummary,
  SlotAllocationInput,
  SlotAllocationResult,
} from "./slot-types";

type DbInstance = Awaited<ReturnType<typeof getDb>>;

export async function getPaymentWindowMinutes(db: DbInstance): Promise<number> {
  const [row] = await db
    .select({ paymentWindowMinutes: enrollmentSlotSettings.paymentWindowMinutes })
    .from(enrollmentSlotSettings)
    .limit(1);
  return row?.paymentWindowMinutes ?? DEFAULT_PAYMENT_WINDOW_MINUTES;
}

export async function getAcceptingEnrollments(db: DbInstance): Promise<boolean> {
  const [row] = await db
    .select({ acceptingEnrollments: enrollmentSlotSettings.acceptingEnrollments })
    .from(enrollmentSlotSettings)
    .limit(1);
  return row?.acceptingEnrollments ?? true;
}

export async function getScheduleSlotSummaries(
  db: DbInstance,
  batchId: number | null,
): Promise<ScheduleSlotSummary[]> {
  const schedules = await db
    .select({
      id: enrollmentSchedules.id,
      name: enrollmentSchedules.name,
      maxSlots: enrollmentSchedules.maxSlots,
    })
    .from(enrollmentSchedules)
    .orderBy(asc(enrollmentSchedules.sortOrder), asc(enrollmentSchedules.id));

  const counts = batchId
    ? await db
        .select({
          scheduleId: enrollmentRequests.scheduleId,
          slotStatus: enrollmentRequests.slotStatus,
          total: sql<number>`count(*)`,
        })
        .from(enrollmentRequests)
        .where(eq(enrollmentRequests.batchId, batchId))
        .groupBy(enrollmentRequests.scheduleId, enrollmentRequests.slotStatus)
    : [];

  const bySchedule = new Map<number, Record<EnrollmentSlotStatus, number>>();
  for (const row of counts) {
    if (row.scheduleId === null) continue;
    const entry = bySchedule.get(row.scheduleId) ?? {
      HELD: 0,
      WAITLISTED: 0,
      CONFIRMED: 0,
      EXPIRED: 0,
      RELEASED: 0,
    };
    entry[row.slotStatus] = Number(row.total);
    bySchedule.set(row.scheduleId, entry);
  }

  return schedules.map((schedule) => {
    const entry = bySchedule.get(schedule.id) ?? {
      HELD: 0,
      WAITLISTED: 0,
      CONFIRMED: 0,
      EXPIRED: 0,
      RELEASED: 0,
    };
    const occupied = entry.HELD + entry.CONFIRMED;
    return {
      scheduleId: schedule.id,
      name: schedule.name,
      maxSlots: schedule.maxSlots,
      held: entry.HELD,
      confirmed: entry.CONFIRMED,
      waitlisted: entry.WAITLISTED,
      expired: entry.EXPIRED,
      occupied,
      available: Math.max(0, schedule.maxSlots - occupied),
      overCapacity: occupied > schedule.maxSlots,
    };
  });
}

export async function getNextWaitlistedForSchedule(
  db: DbInstance,
  batchId: number,
  scheduleId: number,
): Promise<NextWaitlistedStudent | null> {
  const [next] = await db
    .select({
      id: enrollmentRequests.id,
      uuid: enrollmentRequests.uuid,
      fullName: enrollmentRequests.fullName,
      email: enrollmentRequests.email,
    })
    .from(enrollmentRequests)
    .where(
      and(
        eq(enrollmentRequests.batchId, batchId),
        eq(enrollmentRequests.scheduleId, scheduleId),
        eq(enrollmentRequests.slotStatus, "WAITLISTED"),
      ),
    )
    .orderBy(asc(enrollmentRequests.waitlistedAt), asc(enrollmentRequests.id))
    .limit(1);

  return next ?? null;
}

export async function insertEnrollmentWithSlot(
  db: DbInstance,
  values: SlotAllocationInput,
): Promise<SlotAllocationResult> {
  const now = new Date();
  const canHoldSlot = sql`(
    SELECT COUNT(*)
    FROM enrollment_requests
    WHERE batch_id = ${values.batchId}
      AND schedule_id = ${values.scheduleId}
      AND slot_status IN ('HELD', 'CONFIRMED')
  ) < (
    SELECT max_slots
    FROM enrollment_schedules
    WHERE id = ${values.scheduleId}
  )
  AND (
    SELECT COUNT(*)
    FROM enrollment_requests
    WHERE batch_id = ${values.batchId}
      AND schedule_id = ${values.scheduleId}
      AND slot_status = 'WAITLISTED'
  ) = 0`;

  const [inserted] = await db
    .insert(enrollmentRequests)
    .values({
      ...values,
      slotStatus: sql`CASE WHEN ${canHoldSlot} THEN 'HELD' ELSE 'WAITLISTED' END`,
      waitlistedAt: sql`CASE WHEN ${canHoldSlot} THEN NULL ELSE ${now.getTime()} END`,
      createdAt: now,
      updatedAt: now,
    })
    .returning({
      id: enrollmentRequests.id,
      slotStatus: enrollmentRequests.slotStatus,
    });

  return {
    id: inserted.id,
    slotStatus: inserted.slotStatus === "WAITLISTED" ? "WAITLISTED" : "HELD",
  };
}

/**
 * Atomically claims overdue unpaid payment links, marks their enrollment request
 * as EXPIRED (freeing the slot), and sends student + admin emails via emailPort.
 * Safe to invoke concurrently: only the caller that sets `expired_at` sends emails.
 */
export async function expireOverduePaymentLinks(
  db: DbInstance,
  baseUrl: string,
): Promise<{ expiredCount: number }> {
  const now = new Date();
  const overdueLinks = await db
    .select({
      id: enrollmentPaymentLinks.id,
      enrollmentRequestId: enrollmentPaymentLinks.enrollmentRequestId,
    })
    .from(enrollmentPaymentLinks)
    .where(
      and(
        eq(enrollmentPaymentLinks.isPaid, false),
        isNull(enrollmentPaymentLinks.expiredAt),
        lte(enrollmentPaymentLinks.expiresAt, now),
      ),
    )
    .limit(50);

  if (overdueLinks.length === 0) return { expiredCount: 0 };

  let expiredCount = 0;
  const emailConfig = await emailPort.getConfig();

  for (const candidate of overdueLinks) {
    const [claimed] = await db
      .update(enrollmentPaymentLinks)
      .set({ expiredAt: now })
      .where(
        and(
          eq(enrollmentPaymentLinks.id, candidate.id),
          eq(enrollmentPaymentLinks.isPaid, false),
          isNull(enrollmentPaymentLinks.expiredAt),
        ),
      )
      .returning({
        id: enrollmentPaymentLinks.id,
        enrollmentRequestId: enrollmentPaymentLinks.enrollmentRequestId,
      });

    if (!claimed) continue;

    const [requestRow] = await db
      .select({
        id: enrollmentRequests.id,
        uuid: enrollmentRequests.uuid,
        fullName: enrollmentRequests.fullName,
        email: enrollmentRequests.email,
        schedule: enrollmentRequests.schedule,
        scheduleId: enrollmentRequests.scheduleId,
        batchId: enrollmentRequests.batchId,
        slotStatus: enrollmentRequests.slotStatus,
        batchName: enrollmentBatches.name,
      })
      .from(enrollmentRequests)
      .leftJoin(enrollmentBatches, eq(enrollmentRequests.batchId, enrollmentBatches.id))
      .where(eq(enrollmentRequests.id, claimed.enrollmentRequestId))
      .limit(1);

    if (!requestRow) continue;

    if (requestRow.slotStatus === "HELD") {
      await db
        .update(enrollmentRequests)
        .set({ slotStatus: "EXPIRED", updatedAt: now })
        .where(
          and(
            eq(enrollmentRequests.id, requestRow.id),
            eq(enrollmentRequests.slotStatus, "HELD"),
          ),
        );
    }

    expiredCount += 1;
    if (!emailConfig.ok) continue;

    try {
      const firstName = requestRow.fullName.trim().split(/\s+/)[0] || "Student";
      const expiredHtml = await render(
        EnrollmentPaymentExpiredEmail({
          firstName,
          fullName: requestRow.fullName,
          batchName: requestRow.batchName ?? "Spanish Cohort",
          schedule: requestRow.schedule,
        }),
      );
      await emailPort.send({
        to: requestRow.email,
        subject: "Payment Window Expired | Academia de Español Rico",
        body: expiredHtml,
        reply: emailConfig.adminEmail,
      });
    } catch (error) {
      console.error("Unable to send payment expired email:", error);
    }

    if (requestRow.batchId && requestRow.scheduleId && requestRow.slotStatus === "HELD") {
      try {
        await sendSlotReleasedAdminEmail({
          db,
          baseUrl,
          batchId: requestRow.batchId,
          batchName: requestRow.batchName ?? "Active Batch",
          scheduleId: requestRow.scheduleId,
          releasedStudentName: requestRow.fullName,
          releasedStudentUuid: requestRow.uuid,
          reasonPrefix: "Payment window expired for",
        });
      } catch (error) {
        console.error("Unable to send admin slot freed email:", error);
      }
    }
  }

  return { expiredCount };
}

function buildWaitlistManageUrl(baseUrl: string, scheduleName?: string): string {
  const url = new URL("/admin/submissions/enrollments", baseUrl);
  url.searchParams.set("slotStatus", "WAITLISTED");
  url.searchParams.set("sort", "oldest");
  if (scheduleName) {
    url.searchParams.set("schedule", scheduleName);
  }
  return url.toString();
}

/**
 * Sends a single aggregated admin email when one or more schedules gain capacity
 * while waitlisted students are queued.
 */
export async function sendAggregatedSlotsOpenedEmail({
  db,
  baseUrl,
  batchId,
  batchName,
  raisedScheduleIds,
}: {
  db: DbInstance;
  baseUrl: string;
  batchId: number;
  batchName: string;
  raisedScheduleIds: number[];
}): Promise<void> {
  if (raisedScheduleIds.length === 0) return;

  const emailConfig = await emailPort.getConfig();
  if (!emailConfig.ok) return;

  const summaries = await getScheduleSlotSummaries(db, batchId);
  const asOfText = formatDeadlinePht(new Date());
  const items: AdminSlotAlertItem[] = [];

  for (const scheduleId of raisedScheduleIds) {
    const summary = summaries.find((s) => s.scheduleId === scheduleId);
    if (!summary || summary.waitlisted === 0 || summary.available <= 0) continue;

    const nextStudent = await getNextWaitlistedForSchedule(db, batchId, scheduleId);
    items.push({
      scheduleName: summary.name,
      batchName,
      occupied: summary.occupied,
      maxSlots: summary.maxSlots,
      available: summary.available,
      waitlistedCount: summary.waitlisted,
      reason: `Slot capacity raised (${summary.available} ${summary.available === 1 ? "spot" : "spots"} open)`,
      asOfText,
      manageUrl: buildWaitlistManageUrl(baseUrl, summary.name),
      nextWaitlistedName: nextStudent?.fullName,
      nextWaitlistedEmail: nextStudent?.email,
    });
  }

  if (items.length === 0) return;

  const totalWaiting = items.reduce((sum, item) => sum + item.waitlistedCount, 0);
  const html = await render(
    AdminSlotsAvailableEmail({
      heading: "New slots opened with waitlisted students.",
      intro: `You increased slot capacity on ${items.length} ${items.length === 1 ? "schedule" : "schedules"} that currently ${totalWaiting === 1 ? "has a student" : "have students"} on the waitlist. Review and promote the next students in line below.`,
      items,
    }),
  );

  await emailPort.send({
    to: emailConfig.adminEmail,
    subject: `[Slots Opened] ${items.length} ${items.length === 1 ? "schedule" : "schedules"} — ${totalWaiting} waiting`,
    body: html,
  });
}

/**
 * Notifies admin when a slot frees up (expired or manually released) and students are waiting.
 */
export async function sendSlotReleasedAdminEmail({
  db,
  baseUrl,
  batchId,
  batchName,
  scheduleId,
  releasedStudentName,
  releasedStudentUuid,
  reasonPrefix = "Manually released from",
}: {
  db: DbInstance;
  baseUrl: string;
  batchId: number;
  batchName: string;
  scheduleId: number;
  releasedStudentName: string;
  releasedStudentUuid: string;
  reasonPrefix?: string;
}): Promise<void> {
  const emailConfig = await emailPort.getConfig();
  if (!emailConfig.ok) return;

  const summaries = await getScheduleSlotSummaries(db, batchId);
  const summary = summaries.find((s) => s.scheduleId === scheduleId);
  if (!summary || summary.waitlisted === 0) return;

  const nextStudent = await getNextWaitlistedForSchedule(db, batchId, scheduleId);
  const manageUrl = buildWaitlistManageUrl(baseUrl, summary.name);
  const asOfText = formatDeadlinePht(new Date());
  const html = await render(
    AdminSlotsAvailableEmail({
      heading: reasonPrefix.startsWith("Payment") ? "A slot has opened up." : "A slot has been released.",
      intro: `${releasedStudentName}'s slot on ${summary.name} is now available. You have ${summary.waitlisted} waitlisted ${summary.waitlisted === 1 ? "student" : "students"} waiting.`,
      items: [
        {
          scheduleName: summary.name,
          batchName,
          occupied: summary.occupied,
          maxSlots: summary.maxSlots,
          available: summary.available,
          waitlistedCount: summary.waitlisted,
          reason: `${reasonPrefix} ${releasedStudentName}`,
          asOfText,
          manageUrl,
          expiredUrl: new URL(`/admin/enrollments/${releasedStudentUuid}`, baseUrl).toString(),
          nextWaitlistedName: nextStudent?.fullName,
          nextWaitlistedEmail: nextStudent?.email,
        },
      ],
    }),
  );

  await emailPort.send({
    to: emailConfig.adminEmail,
    subject: `[Slot Freed] ${summary.name} — ${summary.waitlisted} waiting`,
    body: html,
  });
}
