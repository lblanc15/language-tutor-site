import "server-only";

import { asc, desc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  enrollmentLearningReasons,
  enrollmentBatches,
  enrollmentProficiencyOptions,
  enrollmentSchedules,
  enrollmentTuitionPlans,
} from "@/lib/db/schema";

export type EnrollmentOptionSetting = {
  id: number;
  name: string;
  active: boolean;
  sortOrder: number;
};

export type EnrollmentTuitionPlanSetting = {
  id: number;
  name: string;
  rate: number;
  numberOfPayments: number;
  active: boolean;
  sortOrder: number;
};

export type EnrollmentScheduleSetting = {
  id: number;
  name: string;
  days: number;
  startTime: string;
  endTime: string;
  active: boolean;
  sortOrder: number;
};

export async function getEnrollmentSettings() {
  const db = await getDb();
  const [tuitionPlans, schedules, proficiencyLevels, learningReasons, batches] = await Promise.all([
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
  ]);
  const activeBatch = batches.find((batch) => batch.active);

  return {
    tuitionPlans: tuitionPlans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      rate: plan.rate,
      numberOfPayments: plan.numberOfPayments,
      active: plan.active,
      sortOrder: plan.sortOrder,
    })) satisfies EnrollmentTuitionPlanSetting[],
    schedules: schedules.map((schedule) => ({
      id: schedule.id,
      name: schedule.name,
      days: schedule.days,
      startTime: schedule.startTime ?? "",
      endTime: schedule.endTime ?? "",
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
      active: batch.active,
    })),
    currentBatch: activeBatch ? { id: activeBatch.id, name: activeBatch.name } : null,
  };
}

export async function getActiveEnrollmentSettings() {
  const settings = await getEnrollmentSettings();
  return {
    tuitionPlans: settings.tuitionPlans.filter((plan) => plan.active),
    schedules: settings.schedules.filter((schedule) =>
      schedule.active && schedule.days > 0 && schedule.startTime && schedule.endTime),
    proficiencyLevels: settings.proficiencyLevels.filter((option) => option.active),
    learningReasons: settings.learningReasons.filter((option) => option.active),
    currentBatch: settings.currentBatch,
  };
}
