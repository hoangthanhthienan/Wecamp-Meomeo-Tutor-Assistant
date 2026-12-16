// Mock data for enrollments. When the backend is ready, replace the bodies of
// these functions with API calls; the UI only depends on the signatures.
import { validateEnrollment } from "./validate-enrollment";

/** Dates are "yyyy-mm-dd". Both ends are inclusive, as in the database schema design. */
export type EnrollmentInput = {
  classId: string;
  startsOn: string;
  endsOn: string | null;
};

export type Enrollment = EnrollmentInput & { id: string; studentId: string };

export type ClassOption = { id: string; name: string };

// Stands in for the classes API (WM-27).
const classes: ClassOption[] = [
  { id: "class-1", name: "Toán 9" },
  { id: "class-2", name: "English 7" },
  { id: "class-3", name: "IELTS Speaking" },
];

let enrollments: Enrollment[] = [
  { id: "enr-1", studentId: "mock-1", classId: "class-1", startsOn: "2026-09-07", endsOn: null },
  { id: "enr-2", studentId: "mock-1", classId: "class-2", startsOn: "2026-06-01", endsOn: "2026-08-31" },
  { id: "enr-3", studentId: "mock-2", classId: "class-2", startsOn: "2026-10-05", endsOn: null },
];

export async function listClassOptions(): Promise<ClassOption[]> {
  return [...classes];
}

export async function listEnrollments(studentId: string): Promise<Enrollment[]> {
  return enrollments.filter((enrollment) => enrollment.studentId === studentId);
}

// The real backend must recheck these rules too; the mock does it in the same place.
function assertValid(input: EnrollmentInput, studentId: string, ignoreId?: string) {
  const others = enrollments.filter((e) => e.studentId === studentId && e.id !== ignoreId);
  if (Object.keys(validateEnrollment(input, others)).length > 0) {
    throw new Error("Invalid enrollment.");
  }
}

export async function createEnrollment(
  studentId: string,
  input: EnrollmentInput,
): Promise<Enrollment> {
  assertValid(input, studentId);
  const enrollment = { ...input, studentId, id: crypto.randomUUID() };
  enrollments = [...enrollments, enrollment];
  return enrollment;
}

export async function updateEnrollment(id: string, input: EnrollmentInput): Promise<Enrollment> {
  const existing = enrollments.find((enrollment) => enrollment.id === id);
  if (!existing) throw new Error(`Enrollment ${id} not found.`);
  assertValid(input, existing.studentId, id);
  const updated = { ...existing, ...input };
  enrollments = enrollments.map((enrollment) => (enrollment.id === id ? updated : enrollment));
  return updated;
}
