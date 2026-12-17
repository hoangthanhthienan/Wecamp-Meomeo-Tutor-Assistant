import type { User } from "@supabase/supabase-js";

export type Role = "TUTOR" | "STUDENT";
export type Profile = { id: string; fullName: string; role: Role };
export class AccessError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export interface ProfileStore {
  findUnique(args: { where: { id: string } }): Promise<Profile | null>;
  upsert(args: { where: { id: string }; create: Profile; update: Record<string, never> }): Promise<Profile>;
}
export async function ensureProfile(user: User, store: ProfileStore, initialize = true): Promise<Profile> {
  if (!user.email || !user.email_confirmed_at || user.is_anonymous) {
    throw new AccessError(403, "Verify your email before accessing the application.");
  }
  const existing = await store.findUnique({ where: { id: user.id } });
  if (existing) return existing;
  // A Google login must never turn into application registration, even when
  // old user metadata contains an account type from an abandoned attempt.
  // Verified email registrations already supplied these fields at sign-up.
  if (!initialize && user.app_metadata.provider !== "email") {
    throw new AccessError(404, "This account does not exist in MeoDesk. Please create an account first.");
  }
  const fullName = typeof user.user_metadata.full_name === "string" ? user.user_metadata.full_name.trim() : "";
  const role = user.user_metadata.account_type;
  if (!fullName || fullName.length > 100 || (role !== "TUTOR" && role !== "STUDENT")) {
    throw new AccessError(422, "Complete your full name and choose Tutor or Student to continue.");
  }
  // Empty update preserves the authoritative database role, including concurrent first requests.
  return store.upsert({ where: { id: user.id }, create: { id: user.id, fullName, role }, update: {} });
}
