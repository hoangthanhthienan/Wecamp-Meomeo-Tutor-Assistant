export type DateRange = { startsOn: string; endsOn: string | null };

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** "yyyy-mm-dd" that is a real calendar day. */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function toDbDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function fromDbDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

/** Both ends inclusive; no end date means the enrollment is still going. */
export function rangesOverlap(a: DateRange, b: DateRange): boolean {
  return (!b.endsOn || a.startsOn <= b.endsOn) && (!a.endsOn || b.startsOn <= a.endsOn);
}

export function validateDates(input: { startsOn: unknown; endsOn: unknown }): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!isIsoDate(input.startsOn)) errors.startsOn = "Choose a start date.";
  if (input.endsOn != null && !isIsoDate(input.endsOn)) errors.endsOn = "Choose a valid end date.";
  if (Object.keys(errors).length === 0 && input.endsOn != null && (input.endsOn as string) < (input.startsOn as string)) {
    errors.endsOn = "The end date can't be before the start date.";
  }
  return errors;
}

export const FIXED_FEE_POLICIES = ["FIXED_COURSE_FEE", "ONE_TIME_WORKSHOP_FEE"];
