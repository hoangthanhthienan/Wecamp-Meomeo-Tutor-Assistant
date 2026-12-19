import type { Student, StudentInput } from "./student-service";

export type StudentFormValues = Record<keyof StudentInput, string>;
export type StudentFormErrors = Partial<Record<keyof StudentInput, string>>;

// Length limits follow the `students` table in the database schema design.
const MAX_LENGTH: Partial<Record<keyof StudentInput, number>> = {
  fullName: 100,
  phone: 30,
  email: 254,
  parentName: 100,
  parentPhone: 30,
  parentEmail: 254,
};

export const PHONE_REQUIRED = "Enter at least one phone number: the student's or a parent's.";

/** Only digits, spaces, +, - and . are allowed in a phone number. */
const PHONE_CHARS = /^[\d\s+\-.]+$/;
/** A Vietnamese number: 0 plus 9 digits, or +84 plus 9 digits. */
const VN_PHONE = /^(0\d{9}|\+84\d{9})$/;

export function isValidPhone(phone: string): boolean {
  const value = phone.trim();
  return PHONE_CHARS.test(value) && VN_PHONE.test(value.replace(/[\s.-]/g, ""));
}

/** Digits only, so "0901 234 567" and "0901234567" search the same. */
export function phoneDigits(text: string): string {
  return text.replace(/\D/g, "");
}

/** A name needs at least 2 characters and at least one letter, so "B" or "123" is rejected. */
export function isValidName(name: string): boolean {
  const value = name.trim();
  return value.length >= 2 && /\p{L}/u.test(value);
}

export function validateStudent(values: StudentFormValues): StudentFormErrors {
  const errors: StudentFormErrors = {};

  for (const [field, max] of Object.entries(MAX_LENGTH)) {
    const key = field as keyof StudentInput;
    if (values[key].trim().length > max) {
      errors[key] = `Use ${max} characters or fewer.`;
    }
  }

  if (!values.fullName.trim()) {
    errors.fullName = "Enter the student's name.";
  } else if (!isValidName(values.fullName)) {
    errors.fullName = "Use at least 2 characters, including a letter.";
  }

  for (const key of ["phone", "parentPhone"] as const) {
    const value = values[key].trim();
    if (value && !errors[key] && !isValidPhone(value)) {
      errors[key] = "Enter a phone number like 0901 234 567 or +84 901 234 567.";
    }
  }

  for (const key of ["email", "parentEmail"] as const) {
    const email = values[key].trim();
    if (email && !errors[key] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors[key] = "Enter a valid email, e.g. name@example.com.";
    }
  }

  // The tutor needs some way to reach the student or a parent.
  if (!values.phone.trim() && !values.parentPhone.trim()) {
    errors.phone = PHONE_REQUIRED;
    errors.parentPhone = PHONE_REQUIRED;
  }

  return errors;
}

/** Trim every field; empty optional fields become null, as in the database. */
export function toStudentInput(values: StudentFormValues): StudentInput {
  const optional = (value: string) => value.trim() || null;
  return {
    fullName: values.fullName.trim(),
    phone: optional(values.phone),
    email: optional(values.email),
    parentName: optional(values.parentName),
    parentPhone: optional(values.parentPhone),
    parentEmail: optional(values.parentEmail),
    notes: optional(values.notes),
  };
}

/** Lowercase and strip Vietnamese accents, so "duc" matches "Đức". */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d");
}

/** Students whose name equals the typed name, ignoring case, accents and extra spaces. */
export function findSameName(fullName: string, students: Student[]): Student[] {
  const wanted = normalizeText(fullName).replace(/\s+/g, " ").trim();
  if (!wanted) return [];
  return students.filter(
    (student) => normalizeText(student.fullName).replace(/\s+/g, " ").trim() === wanted,
  );
}

/**
 * Vietnamese names put the given name last ("Nguyễn Văn An" is "An"), so a class list
 * reads in the order tutors call students. Ties fall back to the full name.
 */
export function compareByGivenName(a: { fullName: string }, b: { fullName: string }): number {
  const given = (name: string) => name.trim().split(/\s+/).at(-1) ?? "";
  return (
    given(a.fullName).localeCompare(given(b.fullName), "vi") || a.fullName.localeCompare(b.fullName, "vi")
  );
}
