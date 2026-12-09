import "server-only";

import { asc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { enrollmentSchedules, enrollmentTuitionPlans } from "@/lib/db/schema";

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
  const [tuitionPlans, schedules] = await Promise.all([
    db
      .select()
      .from(enrollmentTuitionPlans)
      .orderBy(asc(enrollmentTuitionPlans.sortOrder), asc(enrollmentTuitionPlans.id)),
    db
      .select()
      .from(enrollmentSchedules)
      .orderBy(asc(enrollmentSchedules.sortOrder), asc(enrollmentSchedules.id)),
  ]);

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
  };
}

export async function getActiveEnrollmentSettings() {
  const settings = await getEnrollmentSettings();
  return {
    tuitionPlans: settings.tuitionPlans.filter((plan) => plan.active),
    schedules: settings.schedules.filter((schedule) =>
      schedule.active && schedule.days > 0 && schedule.startTime && schedule.endTime),
  };
}
