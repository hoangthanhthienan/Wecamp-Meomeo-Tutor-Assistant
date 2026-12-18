import { apiRequest } from "./api";
import { authClient } from "../lib/supabase";

export type ClassType = "FIXED_GROUP" | "FIXED_PRIVATE" | "FLEXIBLE_PRIVATE" | "COURSE" | "WORKSHOP";
export type TuitionPolicy = "FIXED_MONTHLY" | "PER_SCHEDULED_SESSION" | "PER_ATTENDED_SESSION" | "PER_SESSION" | "HOURLY" | "PER_BOOKED_SESSION" | "FIXED_COURSE_FEE" | "ONE_TIME_WORKSHOP_FEE";
export type ClassStatus = "DRAFT" | "PUBLISHED" | "COMPLETED" | "ARCHIVED";

export type ClassItem = {
  id: string;
  tutorId: string;
  name: string;
  subject: string | null;
  classType: ClassType;
  tuitionPolicy: TuitionPolicy;
  tuitionAmount: number;
  capacity: number | null;
  totalSessions: number | null;
  status: ClassStatus;
  publishedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateClassPayload = {
  name: string;
  subject?: string;
  classType: ClassType;
  tuitionPolicy: TuitionPolicy;
  tuitionAmount: number;
  capacity?: number | null;
  totalSessions?: number | null;
};

export type UpdateClassPayload = {
  name?: string;
  subject?: string | null;
  tuitionAmount?: number;
  capacity?: number | null;
  status?: ClassStatus;
};

export const CLASS_TYPE_LABELS: Record<ClassType, string> = {
  FIXED_GROUP: "Fixed Group",
  FIXED_PRIVATE: "Fixed Private",
  FLEXIBLE_PRIVATE: "Flexible Private",
  COURSE: "Fixed Course",
  WORKSHOP: "Workshop",
};

export const TUITION_POLICY_LABELS: Record<TuitionPolicy, string> = {
  FIXED_MONTHLY: "Fixed monthly",
  PER_SCHEDULED_SESSION: "Per scheduled session",
  PER_ATTENDED_SESSION: "Per attended session",
  PER_SESSION: "Per session",
  HOURLY: "Hourly",
  PER_BOOKED_SESSION: "Per booked session",
  FIXED_COURSE_FEE: "Fixed course fee",
  ONE_TIME_WORKSHOP_FEE: "One-time fee",
};

export const ALLOWED_POLICIES: Record<ClassType, TuitionPolicy[]> = {
  FIXED_GROUP: ["FIXED_MONTHLY", "PER_SCHEDULED_SESSION", "PER_ATTENDED_SESSION"],
  FIXED_PRIVATE: ["FIXED_MONTHLY", "PER_SCHEDULED_SESSION", "PER_SESSION", "HOURLY"],
  FLEXIBLE_PRIVATE: ["PER_BOOKED_SESSION", "PER_SESSION", "HOURLY"],
  COURSE: ["FIXED_COURSE_FEE", "PER_SCHEDULED_SESSION"],
  WORKSHOP: ["ONE_TIME_WORKSHOP_FEE"],
};

async function authHeaders(): Promise<HeadersInit> {
  const { data } = await authClient().auth.getSession();
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${data.session?.access_token}`,
  };
}

export async function fetchClasses(status?: ClassStatus): Promise<ClassItem[]> {
  const query = status ? `?status=${status}` : "";
  const headers = await authHeaders();
  const result = await apiRequest<{ items: ClassItem[] }>(`/api/classes${query}`, { headers });
  return result.items;
}

export async function fetchClass(id: string): Promise<ClassItem> {
  const headers = await authHeaders();
  return apiRequest<ClassItem>(`/api/classes/${id}`, { headers });
}

export async function createClass(payload: CreateClassPayload): Promise<ClassItem> {
  const headers = await authHeaders();
  return apiRequest<ClassItem>("/api/classes", { method: "POST", headers, body: JSON.stringify(payload) });
}

export async function updateClass(id: string, payload: UpdateClassPayload): Promise<ClassItem> {
  const headers = await authHeaders();
  return apiRequest<ClassItem>(`/api/classes/${id}`, { method: "PATCH", headers, body: JSON.stringify(payload) });
}

export async function archiveClass(id: string): Promise<ClassItem> {
  const headers = await authHeaders();
  return apiRequest<ClassItem>(`/api/classes/${id}/archive`, { method: "POST", headers });
}
