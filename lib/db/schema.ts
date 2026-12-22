import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const contactSubmissionStatus = ["NEW", "READ", "ARCHIVED"] as const;
export type ContactSubmissionStatus = (typeof contactSubmissionStatus)[number];

export const enrollmentSubmissionStatus = ["NEW", "CONTACTED", "ENROLLED", "ARCHIVED"] as const;
export type EnrollmentSubmissionStatus = (typeof enrollmentSubmissionStatus)[number];
export const enrollmentRequestStatus = enrollmentSubmissionStatus;
export type EnrollmentRequestStatus = EnrollmentSubmissionStatus;

export const enrollmentSlotStatus = ["HELD", "WAITLISTED", "CONFIRMED", "EXPIRED", "RELEASED"] as const;
export type EnrollmentSlotStatus = (typeof enrollmentSlotStatus)[number];

export const contactSubmissions = sqliteTable(
  "contact_submissions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    message: text("message").notNull(),
    inquiryTopic: text("inquiry_topic").notNull().default("Others"),
    status: text("status", { enum: contactSubmissionStatus }).notNull().default("NEW"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    index("contact_submissions_created_at_idx").on(table.createdAt),
    index("contact_submissions_status_idx").on(table.status),
  ],
);

export const contactInquiryTopics = sqliteTable(
  "contact_inquiry_topics",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    topic: text("topic").notNull(),
  },
  (table) => [uniqueIndex("contact_inquiry_topics_topic_idx").on(table.topic)],
);

export const contactSubmissionReplies = sqliteTable(
  "contact_submission_replies",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    submissionId: integer("submission_id")
      .notNull()
      .references(() => contactSubmissions.id, { onDelete: "cascade" }),
    message: text("message").notNull(),
    sentAt: integer("sent_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    index("contact_submission_replies_submission_id_idx").on(table.submissionId),
    index("contact_submission_replies_sent_at_idx").on(table.sentAt),
  ],
);

export const adminEmailSettings = sqliteTable("admin_email_settings", {
  id: integer("id").primaryKey(),
  activeEmail: text("active_email").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const enrollmentTuitionPlans = sqliteTable(
  "enrollment_tuition_plans",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    rate: integer("rate").notNull(),
    numberOfPayments: integer("number_of_payments").notNull().default(1),
    downPayment: integer("down_payment").notNull().default(0),
    installmentDueSessions: text("installment_due_sessions"),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    index("enrollment_tuition_plans_active_idx").on(table.active),
    uniqueIndex("enrollment_tuition_plans_single_featured_idx").on(table.featured).where(sql`${table.featured} = 1`),
  ],
);

export const enrollmentSchedules = sqliteTable(
  "enrollment_schedules",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    startTime: text("start_time"),
    endTime: text("end_time"),
    maxSlots: integer("max_slots").notNull().default(10),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("enrollment_schedules_active_idx").on(table.active)],
);

export const enrollmentScheduleDays = sqliteTable(
  "enrollment_schedule_days",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    scheduleId: integer("schedule_id")
      .notNull()
      .references(() => enrollmentSchedules.id, { onDelete: "cascade" }),
    dayId: integer("day_id").notNull(),
  },
  (table) => [
    uniqueIndex("enrollment_schedule_days_schedule_day_idx").on(table.scheduleId, table.dayId),
    index("enrollment_schedule_days_schedule_id_idx").on(table.scheduleId),
  ],
);

export const enrollmentProficiencyOptions = sqliteTable(
  "enrollment_proficiency_options",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    startDate: text("start_date"),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    uniqueIndex("enrollment_proficiency_options_name_idx").on(table.name),
    index("enrollment_proficiency_options_active_idx").on(table.active),
  ],
);

export const enrollmentLearningReasons = sqliteTable(
  "enrollment_learning_reasons",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    startDate: text("start_date"),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    uniqueIndex("enrollment_learning_reasons_name_idx").on(table.name),
    index("enrollment_learning_reasons_active_idx").on(table.active),
  ],
);

export const enrollmentBatches = sqliteTable(
  "enrollment_batches",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    startDate: text("start_date"),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    index("enrollment_batches_active_idx").on(table.active),
    uniqueIndex("enrollment_batches_single_active_idx").on(table.active).where(sql`${table.active} = 1`),
  ],
);

export const paymentMethodQrKind = ["down_payment", "installment"] as const;
export type PaymentMethodQrKind = (typeof paymentMethodQrKind)[number];

export const enrollmentDownPaymentSettings = sqliteTable("enrollment_down_payment_settings", {
  id: integer("id").primaryKey(),
  amount: integer("amount").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const enrollmentSlotSettings = sqliteTable("enrollment_slot_settings", {
  id: integer("id").primaryKey(),
  paymentWindowMinutes: integer("payment_window_minutes").notNull().default(2880),
  acceptingEnrollments: integer("accepting_enrollments", { mode: "boolean" }).notNull().default(true),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const paymentMethods = sqliteTable(
  "payment_methods",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    qrCodeKey: text("qr_code_key"),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("payment_methods_name_idx").on(table.name),
    index("payment_methods_active_idx").on(table.active),
  ],
);

export const paymentMethodQrs = sqliteTable(
  "payment_method_qrs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    paymentMethodId: integer("payment_method_id")
      .notNull()
      .references(() => paymentMethods.id, { onDelete: "cascade" }),
    tuitionPlanId: integer("tuition_plan_id").references(() => enrollmentTuitionPlans.id, {
      onDelete: "cascade",
    }),
    kind: text("kind", { enum: paymentMethodQrKind }).notNull(),
    sequence: integer("sequence").notNull().default(1),
    amount: integer("amount").notNull().default(0),
    qrCodeKey: text("qr_code_key").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    index("payment_method_qrs_method_idx").on(table.paymentMethodId),
    index("payment_method_qrs_plan_idx").on(table.tuitionPlanId),
  ],
);

export const enrollmentSubmissions = sqliteTable(
  "enrollment_submissions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    number: text("number").notNull(),
    province: text("province").notNull(),
    cityMunicipality: text("city_municipality").notNull(),
    facebook: text("facebook").notNull(),
    facebookUrl: text("facebook_url").notNull(),
    occupation: text("occupation"),
    course: text("course"),
    proficiency: text("proficiency").notNull(),
    hasStudySpanish: integer("has_study_spanish", { mode: "boolean" }).notNull(),
    studySpanishIn: text("study_spanish_in").notNull(),
    learningReason: text("learning_reason").notNull(),
    otherReason: text("other_reason").notNull(),
    status: text("status", { enum: enrollmentSubmissionStatus }).notNull().default("NEW"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    index("enrollment_submissions_created_at_idx").on(table.createdAt),
    index("enrollment_submissions_status_idx").on(table.status),
  ],
);

export const enrollmentRequests = sqliteTable(
  "enrollment_requests",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    uuid: text("uuid").notNull().$defaultFn(() => crypto.randomUUID()),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    mobile: text("mobile").notNull(),
    viberWhatsapp: text("viber_whatsapp"),
    country: text("country").notNull().default("Philippines"),
    province: text("province").notNull(),
    cityMunicipality: text("city_municipality").notNull(),
    facebook: text("facebook").notNull(),
    currentStatus: text("current_status", { enum: ["student", "working", "others"] }).notNull(),
    otherStatusDetails: text("other_status_details"),
    occupation: text("occupation"),
    course: text("course"),
    proficiency: text("proficiency").notNull(),
    learningGoal: text("learning_goal").notNull(),
    studiedSpanish: integer("studied_spanish", { mode: "boolean" }).notNull(),
    studyDetails: text("study_details"),
    schedule: text("schedule").notNull(),
    tuitionPlan: text("tuition_plan").notNull(),
    tuitionRate: integer("tuition_rate").notNull(),
    paymentMethod: text("payment_method").notNull(),
    leadSource: text("lead_source").notNull(),
    contactMethod: text("contact_method").notNull(),
    notes: text("notes"),
    batchId: integer("batch_id").references(() => enrollmentBatches.id),
    scheduleId: integer("schedule_id").references(() => enrollmentSchedules.id, { onDelete: "set null" }),
    slotStatus: text("slot_status", { enum: enrollmentSlotStatus }).notNull().default("HELD"),
    waitlistedAt: integer("waitlisted_at", { mode: "timestamp_ms" }),
    status: text("status", { enum: enrollmentRequestStatus }).notNull().default("NEW"),
    isFullyPaid: integer("is_fully_paid", { mode: "boolean" }).notNull().default(false),
    paidVerifiedAt: integer("paid_verified_at", { mode: "timestamp_ms" }),
    paidVerifiedBy: text("paid_verified_by"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("enrollment_requests_uuid_idx").on(table.uuid),
    index("enrollment_requests_created_at_idx").on(table.createdAt),
    index("enrollment_requests_status_idx").on(table.status),
    index("enrollment_requests_batch_schedule_slot_idx").on(table.batchId, table.scheduleId, table.slotStatus),
  ],
);

export const enrollmentPaymentLinks = sqliteTable(
  "enrollment_payment_links",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    enrollmentRequestId: integer("enrollment_request_id")
      .notNull()
      .references(() => enrollmentRequests.id, { onDelete: "cascade" }),
    referenceId: text("reference_id").notNull().$defaultFn(() => crypto.randomUUID()),
    kind: text("kind", { enum: paymentMethodQrKind }).notNull(),
    sequence: integer("sequence").notNull().default(1),
    amount: integer("amount").notNull().default(0),
    emailSentAt: integer("email_sent_at", { mode: "timestamp_ms" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
    expiredAt: integer("expired_at", { mode: "timestamp_ms" }),
    isPaid: integer("is_paid", { mode: "boolean" }).notNull().default(false),
    paidAt: integer("paid_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("enrollment_payment_links_ref_idx").on(table.referenceId),
    index("enrollment_payment_links_req_idx").on(table.enrollmentRequestId),
  ],
);

export type ContactSubmission = typeof contactSubmissions.$inferSelect;
export type NewContactSubmission = typeof contactSubmissions.$inferInsert;
export type ContactInquiryTopic = typeof contactInquiryTopics.$inferSelect;
export type ContactSubmissionReplyRecord = typeof contactSubmissionReplies.$inferSelect;
export type AdminEmailSettings = typeof adminEmailSettings.$inferSelect;
export type EnrollmentSubmission = typeof enrollmentSubmissions.$inferSelect;
export type NewEnrollmentSubmission = typeof enrollmentSubmissions.$inferInsert;
export type EnrollmentRequest = typeof enrollmentRequests.$inferSelect;
export type NewEnrollmentRequest = typeof enrollmentRequests.$inferInsert;