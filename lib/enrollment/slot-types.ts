export type ScheduleSlotSummary = {
  scheduleId: number;
  name: string;
  maxSlots: number;
  held: number;
  confirmed: number;
  waitlisted: number;
  expired: number;
  occupied: number;
  available: number;
  overCapacity: boolean;
};

export type NextWaitlistedStudent = {
  id: number;
  uuid: string;
  fullName: string;
  email: string;
};

export type SlotAllocationInput = {
  uuid: string;
  fullName: string;
  email: string;
  mobile: string;
  viberWhatsapp: string | null;
  country: string;
  province: string;
  cityMunicipality: string;
  facebook: string;
  currentStatus: "student" | "working" | "others";
  otherStatusDetails: string | null;
  occupation: string | null;
  course: string | null;
  proficiency: string;
  learningGoal: string;
  studiedSpanish: boolean;
  studyDetails: string | null;
  schedule: string;
  tuitionPlan: string;
  tuitionRate: number;
  paymentMethod: string;
  leadSource: string;
  contactMethod: string;
  notes: string | null;
  batchId: number;
  scheduleId: number;
};

export type SlotAllocationResult = {
  id: number;
  slotStatus: "HELD" | "WAITLISTED";
};
