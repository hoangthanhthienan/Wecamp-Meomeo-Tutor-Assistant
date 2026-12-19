import { isValidEmail } from "./invitation-rules.js";

export type StudentFields = {
  fullName: string;
  phone: string | null;
  parentName: string | null;
  parentPhone: string | null;
  parentEmail: string | null;
  notes: string | null;
};

const LIMITS = { fullName: 100, phone: 30, parentName: 100, parentPhone: 30, parentEmail: 254, notes: 2000 } as const;

function optional(value: unknown, field: keyof typeof LIMITS, errors: Record<string, string>): string | null {
  if (value == null) return null;
  if (typeof value !== "string") {
    errors[field] = "Must be text.";
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > LIMITS[field]) errors[field] = `Use ${LIMITS[field]} characters or fewer.`;
  return trimmed;
}

/** Returns the cleaned fields, or the per-field errors. Fields not sent are left out of a patch. */
export function parseStudentInput(
  body: Record<string, unknown>,
  partial: boolean,
): { value: Partial<StudentFields>; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const value: Partial<StudentFields> = {};

  if (!partial || "fullName" in body) {
    const name = typeof body.fullName === "string" ? body.fullName.trim() : "";
    if (!name) errors.fullName = "Enter the student's name.";
    else if (name.length > LIMITS.fullName) errors.fullName = `Use ${LIMITS.fullName} characters or fewer.`;
    value.fullName = name;
  }
  for (const field of ["phone", "parentName", "parentPhone", "parentEmail", "notes"] as const) {
    if (!partial || field in body) value[field] = optional(body[field], field, errors);
  }
  if (value.parentEmail && !isValidEmail(value.parentEmail)) errors.parentEmail = "Enter a valid email.";
  return { value, errors };
}
