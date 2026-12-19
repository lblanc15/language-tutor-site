import { eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminJson } from "@/lib/api/admin";
import { getDb } from "@/lib/db";
import {
  enrollmentLearningReasons,
  enrollmentProficiencyOptions,
  enrollmentTuitionPlans,
} from "@/lib/db/schema";
import { getEnrollmentSettings } from "@/lib/settings/enrollment";

const tuitionPlanSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(100),
  rate: z.number().int().positive(),
  numberOfPayments: z.number().int().min(1).max(12),
  downPayment: z.number().int().min(0).max(1_000_000).default(0),
  installmentDueSessions: z.array(z.number().int().min(1).max(200).nullable()).max(12).default([]),
  featured: z.boolean().default(false),
  active: z.boolean(),
  sortOrder: z.number().int().min(0),
});

const optionSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(150),
  active: z.boolean(),
  sortOrder: z.number().int().min(0),
});

function uniqueOptionNames(options: { name: string }[], context: z.RefinementCtx) {
  const seen = new Set<string>();
  options.forEach((option, index) => {
    const name = option.name.toLocaleLowerCase();
    if (seen.has(name)) {
      context.addIssue({
        code: "custom",
        path: [index, "name"],
        message: "Option names must be unique.",
      });
    }
    seen.add(name);
  });
}

const requestSchema = z.object({
  tuitionPlans: z.array(tuitionPlanSchema).max(20),
  proficiencyLevels: z.array(optionSchema).max(20).superRefine(uniqueOptionNames),
  learningReasons: z.array(optionSchema).max(30).superRefine(uniqueOptionNames),
});

export async function POST(request: Request) {
  const parsed = await requireAdminJson(request, requestSchema, "Please review the enrollment settings.");
  if (!parsed.success) return parsed.response;

  if (
    (parsed.data.proficiencyLevels.length > 0 && !parsed.data.proficiencyLevels.some((option) => option.active))
    || (parsed.data.learningReasons.length > 0 && !parsed.data.learningReasons.some((option) => option.active))
  ) {
    return NextResponse.json(
      { error: "Keep at least one Spanish level and one learning reason active." },
      { status: 400 },
    );
  }

  if (parsed.data.tuitionPlans.filter((plan) => plan.featured).length > 1) {
    return NextResponse.json(
      { error: "Only one tuition plan can be featured at a time." },
      { status: 400 },
    );
  }

  try {
    const db = await getDb();
    const [existingPlans, existingProficiency, existingReasons] = await Promise.all([
      db.select({ id: enrollmentTuitionPlans.id }).from(enrollmentTuitionPlans),
      db.select({ id: enrollmentProficiencyOptions.id }).from(enrollmentProficiencyOptions),
      db.select({ id: enrollmentLearningReasons.id }).from(enrollmentLearningReasons),
    ]);
    const existingPlanIds = new Set(existingPlans.map((plan) => plan.id));

    const keptPlanIds = new Set(
      parsed.data.tuitionPlans
        .map((plan) => plan.id)
        .filter((id): id is number => typeof id === "number" && existingPlanIds.has(id)),
    );
    const removedPlanIds = [...existingPlanIds].filter((id) => !keptPlanIds.has(id));

    const buildOptionStatements = (
      table: typeof enrollmentProficiencyOptions | typeof enrollmentLearningReasons,
      existingRows: { id: number }[],
      incoming: z.infer<typeof optionSchema>[],
    ) => {
      const existingIds = new Set(existingRows.map((row) => row.id));
      const keptIds = new Set(
        incoming
          .map((option) => option.id)
          .filter((id): id is number => typeof id === "number" && existingIds.has(id)),
      );
      const removedIds = [...existingIds].filter((id) => !keptIds.has(id));
      return [
        ...(removedIds.length > 0 ? [db.delete(table).where(inArray(table.id, removedIds))] : []),
        ...incoming.map((option) => {
          if (typeof option.id === "number" && existingIds.has(option.id)) {
            return db
              .update(table)
              .set({
                name: option.name,
                active: option.active,
                sortOrder: option.sortOrder,
              })
              .where(eq(table.id, option.id));
          }
          return db.insert(table).values({
            name: option.name,
            active: option.active,
            sortOrder: option.sortOrder,
          });
        }),
      ];
    };

    const planStatements = [
      ...(removedPlanIds.length > 0
        ? [db.delete(enrollmentTuitionPlans).where(inArray(enrollmentTuitionPlans.id, removedPlanIds))]
        : []),
      db.update(enrollmentTuitionPlans)
        .set({ featured: false })
        .where(eq(enrollmentTuitionPlans.featured, true)),
      ...parsed.data.tuitionPlans.map((plan) => {
        const downPayment = plan.numberOfPayments > 1 ? plan.downPayment : 0;
        const installmentDueSessions = plan.numberOfPayments > 1
          ? JSON.stringify(
              Array.from({ length: plan.numberOfPayments }, (_, idx) => {
                const val = plan.installmentDueSessions[idx];
                return typeof val === "number" && Number.isInteger(val) && val >= 1 ? val : null;
              }),
            )
          : null;
        if (typeof plan.id === "number" && existingPlanIds.has(plan.id)) {
          return db
            .update(enrollmentTuitionPlans)
            .set({
              name: plan.name,
              rate: plan.rate,
              numberOfPayments: plan.numberOfPayments,
              downPayment,
              installmentDueSessions,
              featured: plan.featured,
              active: plan.active,
              sortOrder: plan.sortOrder,
            })
            .where(eq(enrollmentTuitionPlans.id, plan.id));
        }
        return db.insert(enrollmentTuitionPlans).values({
          name: plan.name,
          rate: plan.rate,
          numberOfPayments: plan.numberOfPayments,
          downPayment,
          installmentDueSessions,
          featured: plan.featured,
          active: plan.active,
          sortOrder: plan.sortOrder,
        });
      }),
    ];

    const statements = [
      ...planStatements,
      ...buildOptionStatements(enrollmentProficiencyOptions, existingProficiency, parsed.data.proficiencyLevels),
      ...buildOptionStatements(enrollmentLearningReasons, existingReasons, parsed.data.learningReasons),
    ];
    if (statements.length > 0) {
      await db.batch(statements as [typeof statements[0], ...typeof statements]);
    }

    const updatedSettings = await getEnrollmentSettings();
    return NextResponse.json({
      success: true,
      tuitionPlans: updatedSettings.tuitionPlans,
      proficiencyLevels: updatedSettings.proficiencyLevels,
      learningReasons: updatedSettings.learningReasons,
    });
  } catch (error) {
    console.error("Unable to update enrollment settings:", error);
    return NextResponse.json(
      { error: "Unable to update enrollment settings." },
      { status: 500 },
    );
  }
}
