import "server-only";

import { asc, desc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  enrollmentLearningReasons,
  enrollmentBatches,
  enrollmentProficiencyOptions,
  enrollmentScheduleDays,
  enrollmentSchedules,
  enrollmentSlotSettings,
  enrollmentTuitionPlans,
} from "@/lib/db/schema";
import { normalizeEnrollmentDayIds } from "@/lib/settings/enrollment-days";
import { parseInstallmentDueSessions } from "@/lib/enrollment/payment-links";
import { getActivePaymentMethods } from "@/lib/settings/payment-methods";
import type {
  EnrollmentOptionSetting,
  EnrollmentScheduleSetting,
  EnrollmentTuitionPlanSetting,
} from "@/lib/settings/enrollment-types";

export type {
  EnrollmentOptionSetting,
  EnrollmentScheduleSetting,
  EnrollmentTuitionPlanSetting,
} from "@/lib/settings/enrollment-types";

export async function getEnrollmentSettings() {
  const db = await getDb();
  const [tuitionPlans, schedules, scheduleDays, proficiencyLevels, learningReasons, batches, slotSettingsRows] = await Promise.all([
    db
      .select()
      .from(enrollmentTuitionPlans)
      .orderBy(asc(enrollmentTuitionPlans.sortOrder), asc(enrollmentTuitionPlans.id)),
    db
      .select()
      .from(enrollmentSchedules)
      .orderBy(asc(enrollmentSchedules.sortOrder), asc(enrollmentSchedules.id)),
    db
      .select()
      .from(enrollmentScheduleDays)
      .orderBy(asc(enrollmentScheduleDays.dayId)),
    db
      .select()
      .from(enrollmentProficiencyOptions)
      .orderBy(asc(enrollmentProficiencyOptions.sortOrder), asc(enrollmentProficiencyOptions.id)),
    db
      .select()
      .from(enrollmentLearningReasons)
      .orderBy(asc(enrollmentLearningReasons.sortOrder), asc(enrollmentLearningReasons.id)),
    db
      .select()
      .from(enrollmentBatches)
      .orderBy(desc(enrollmentBatches.id)),
    db
      .select({
        paymentWindowMinutes: enrollmentSlotSettings.paymentWindowMinutes,
        acceptingEnrollments: enrollmentSlotSettings.acceptingEnrollments,
      })
      .from(enrollmentSlotSettings)
      .limit(1),
  ]);
  const paymentWindowMinutes = slotSettingsRows[0]?.paymentWindowMinutes ?? 2880;
  const acceptingEnrollments = slotSettingsRows[0]?.acceptingEnrollments ?? true;
  const activeBatch = batches.find((batch) => batch.active);
  const daysBySchedule = new Map<number, number[]>();
  for (const row of scheduleDays) {
    const existing = daysBySchedule.get(row.scheduleId) ?? [];
    existing.push(row.dayId);
    daysBySchedule.set(row.scheduleId, existing);
  }

  return {
    tuitionPlans: tuitionPlans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      rate: plan.rate,
      numberOfPayments: plan.numberOfPayments,
      downPayment: plan.numberOfPayments > 1 ? plan.downPayment : 0,
      installmentDueSessions: parseInstallmentDueSessions(plan.installmentDueSessions, plan.numberOfPayments),
      featured: plan.featured,
      active: plan.active,
      sortOrder: plan.sortOrder,
    })) satisfies EnrollmentTuitionPlanSetting[],
    schedules: schedules.map((schedule) => ({
      id: schedule.id,
      name: schedule.name,
      dayIds: normalizeEnrollmentDayIds(daysBySchedule.get(schedule.id) ?? []),
      startTime: schedule.startTime ?? "",
      endTime: schedule.endTime ?? "",
      maxSlots: schedule.maxSlots,
      active: schedule.active,
      sortOrder: schedule.sortOrder,
    })) satisfies EnrollmentScheduleSetting[],
    proficiencyLevels: proficiencyLevels.map((option) => ({
      id: option.id,
      name: option.name,
      active: option.active,
      sortOrder: option.sortOrder,
    })) satisfies EnrollmentOptionSetting[],
    learningReasons: learningReasons.map((option) => ({
      id: option.id,
      name: option.name,
      active: option.active,
      sortOrder: option.sortOrder,
    })) satisfies EnrollmentOptionSetting[],
    batches: batches.map((batch) => ({
      id: batch.id,
      name: batch.name,
      startDate: batch.startDate ?? "",
      active: batch.active,
    })),
    currentBatch: activeBatch
      ? { id: activeBatch.id, name: activeBatch.name, startDate: activeBatch.startDate ?? "" }
      : null,
    paymentWindowMinutes,
    acceptingEnrollments,
  };
}

export async function getActiveEnrollmentSettings() {
  const [settings, paymentMethods] = await Promise.all([
    getEnrollmentSettings(),
    getActivePaymentMethods(),
  ]);
  return {
    tuitionPlans: settings.tuitionPlans
      .filter((plan) => plan.active)
      .map((plan) => ({
        id: plan.id,
        name: plan.name,
        rate: plan.rate,
        numberOfPayments: plan.numberOfPayments,
        featured: plan.featured,
        active: plan.active,
        sortOrder: plan.sortOrder,
      })),
    schedules: settings.schedules.filter((schedule) =>
      schedule.active && schedule.dayIds.length > 0 && schedule.startTime && schedule.endTime),
    proficiencyLevels: settings.proficiencyLevels.filter((option) => option.active),
    learningReasons: settings.learningReasons.filter((option) => option.active),
    paymentMethods,
    currentBatch: settings.currentBatch,
    acceptingEnrollments: settings.acceptingEnrollments,
  };
}
