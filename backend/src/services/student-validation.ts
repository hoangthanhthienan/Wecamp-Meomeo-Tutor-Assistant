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

const PHONE_CHARS = /^[\d\s+\-.]+$/;
const VN_PHONE = /^(0\d{9}|\+84\d{9})$/;

/** A Vietnamese number: 0 plus 9 digits, or +84 plus 9 digits. Spaces, dots and dashes are allowed. */
export function isValidPhone(phone: string): boolean {
  return PHONE_CHARS.test(phone) && VN_PHONE.test(phone.replace(/[\s.-]/g, ""));
}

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
    else if (name.length < 2 || !/\p{L}/u.test(name)) errors.fullName = "Use at least 2 characters, including a letter.";
    value.fullName = name;
  }
  for (const field of ["phone", "parentName", "parentPhone", "parentEmail", "notes"] as const) {
    if (!partial || field in body) value[field] = optional(body[field], field, errors);
  }
  for (const field of ["phone", "parentPhone"] as const) {
    const phone = value[field];
    if (phone && !errors[field] && !isValidPhone(phone)) {
      errors[field] = "Enter a phone number like 0901 234 567 or +84 901 234 567.";
    }
  }
  if (value.parentEmail && !isValidEmail(value.parentEmail)) errors.parentEmail = "Enter a valid email.";
  return { value, errors };
}
