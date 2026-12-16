// Weekday IDs follow 0-6 starting on Sunday (0 = Sunday .. 6 = Saturday).
export const enrollmentWeekdays = [
  { id: 0, label: "Sunday" },
  { id: 1, label: "Monday" },
  { id: 2, label: "Tuesday" },
  { id: 3, label: "Wednesday" },
  { id: 4, label: "Thursday" },
  { id: 5, label: "Friday" },
  { id: 6, label: "Saturday" },
] as const;

export function normalizeEnrollmentDayIds(dayIds: number[]) {
  const uniqueValid = new Set(
    dayIds.filter((dayId) => Number.isInteger(dayId) && dayId >= 0 && dayId <= 6),
  );
  return enrollmentWeekdays
    .filter((day) => uniqueValid.has(day.id))
    .map((day) => day.id);
}

export function formatEnrollmentWeekdays(dayIds: number[]) {
  const selected = new Set(dayIds);
  return enrollmentWeekdays
    .filter((day) => selected.has(day.id))
    .map((day) => day.label)
    .join(", ");
}

export function formatEnrollmentTimeRange(startTime: string, endTime: string) {
  const formatTime = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    const displayHour = hour % 12 || 12;
    const period = hour < 12 ? "AM" : "PM";
    return `${displayHour}:${String(minute).padStart(2, "0")} ${period}`;
  };

  return `${formatTime(startTime)}–${formatTime(endTime)}`;
}

export function formatEnrollmentScheduleLabel(schedule: {
  name: string;
  dayIds: number[];
  startTime: string;
  endTime: string;
}) {
  return `${schedule.name} — ${formatEnrollmentWeekdays(schedule.dayIds)} · ${formatEnrollmentTimeRange(schedule.startTime, schedule.endTime)}`;
}

export function formatEnrollmentStartDate(startDate: string) {
  const trimmed = startDate.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(date.getTime())) return trimmed;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
