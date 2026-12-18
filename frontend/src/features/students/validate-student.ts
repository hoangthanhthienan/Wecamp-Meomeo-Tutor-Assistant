import type { Student, StudentInput } from "./student-service";

export type StudentFormValues = Record<keyof StudentInput, string>;
export type StudentFormErrors = Partial<Record<keyof StudentInput, string>>;

// Length limits follow the `students` table in the database schema design.
const MAX_LENGTH: Partial<Record<keyof StudentInput, number>> = {
  fullName: 100,
  phone: 30,
  parentName: 100,
  parentPhone: 30,
  parentEmail: 254,
};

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
  }

  const email = values.parentEmail.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.parentEmail = "Enter a valid email, e.g. name@example.com.";
  }

  return errors;
}

/** Trim every field; empty optional fields become null, as in the database. */
export function toStudentInput(values: StudentFormValues): StudentInput {
  const optional = (value: string) => value.trim() || null;
  return {
    fullName: values.fullName.trim(),
    phone: optional(values.phone),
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
