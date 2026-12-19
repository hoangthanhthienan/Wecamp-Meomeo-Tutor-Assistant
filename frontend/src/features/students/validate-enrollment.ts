import type { EnrollmentInput } from "./enrollment-service";

export type EnrollmentErrors = Partial<Record<keyof EnrollmentInput, string>>;

// "yyyy-mm-dd" strings compare correctly as text. No end date means "still going".
function overlaps(a: EnrollmentInput, b: EnrollmentInput): boolean {
  return (!b.endsOn || a.startsOn <= b.endsOn) && (!a.endsOn || b.startsOn <= a.endsOn);
}

/** `others` are the same student's enrollments, excluding the one being edited. */
export function validateEnrollment(
  input: EnrollmentInput,
  others: EnrollmentInput[],
): EnrollmentErrors {
  const errors: EnrollmentErrors = {};

  if (!input.classId) errors.classId = "Choose a class.";
  if (!input.startsOn) errors.startsOn = "Choose a start date.";
  if (input.startsOn && input.endsOn && input.endsOn < input.startsOn) {
    errors.endsOn = "The end date can't be before the start date.";
  }
  if (Object.keys(errors).length > 0) return errors;

  if (others.some((other) => other.classId === input.classId && overlaps(input, other))) {
    errors.classId = "This student is already enrolled in this class during these dates.";
  }

  return errors;
}
