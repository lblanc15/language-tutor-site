// One bit per weekday lets all selected days fit in the integer database column.
export const enrollmentWeekdays = [
  { label: "Monday", value: 1 },
  { label: "Tuesday", value: 2 },
  { label: "Wednesday", value: 4 },
  { label: "Thursday", value: 8 },
  { label: "Friday", value: 16 },
  { label: "Saturday", value: 32 },
  { label: "Sunday", value: 64 },
] as const;

export function formatEnrollmentWeekdays(days: number) {
  return enrollmentWeekdays
    .filter((day) => (days & day.value) !== 0)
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
