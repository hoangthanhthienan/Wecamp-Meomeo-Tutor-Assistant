import { ApiError, apiRequest } from "../../services/api";
import { authClient } from "../../lib/supabase";
import type { StudentClassItem } from "./student-portal-service";

async function authHeaders(): Promise<HeadersInit> {
  const { data } = await authClient().auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` };
}

/** Classes the student is in, plus open classes of the tutors they already study with. */
export async function fetchStudentClasses(): Promise<StudentClassItem[]> {
  const result = await apiRequest<{ items: StudentClassItem[] }>("/api/student/classes", {
    headers: await authHeaders(),
  });
  return result.items;
}

export async function fetchClassByCode(code: string): Promise<StudentClassItem | null> {
  try {
    return await apiRequest<StudentClassItem>(`/api/student/classes/by-code?code=${encodeURIComponent(code)}`, {
      headers: await authHeaders(),
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function postEnrollment(classId: string): Promise<StudentClassItem> {
  return apiRequest<StudentClassItem>(`/api/student/classes/${encodeURIComponent(classId)}/enroll`, {
    method: "POST",
    headers: await authHeaders(),
  });
}
