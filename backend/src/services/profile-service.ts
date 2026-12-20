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
export async function ensureProfile(user: User, store: ProfileStore, initialize = true, knownProfile?: Profile | null): Promise<Profile> {
  if (!user.email || !user.email_confirmed_at || user.is_anonymous) {
    throw new AccessError(403, "Verify your email before accessing the application.");
  }
  const existing = knownProfile === undefined
    ? await store.findUnique({ where: { id: user.id } })
    : knownProfile;
  if (existing) return existing;
  // New Google users choose a role in onboarding before profile creation,
  // including when stale metadata exists from an abandoned attempt.
  // Verified email registrations already supplied these fields at sign-up.
  if (!initialize && user.app_metadata.provider !== "email") {
    throw new AccessError(422, "Choose Tutor or Student to finish setting up your MeoDesk account.");
  }
  const fullName = typeof user.user_metadata.full_name === "string" ? user.user_metadata.full_name.trim() : "";
  const role = user.user_metadata.account_type;
  if (!fullName || fullName.length > 100 || (role !== "TUTOR" && role !== "STUDENT")) {
    throw new AccessError(422, "Complete your full name and choose Tutor or Student to continue.");
  }
  // Empty update preserves the authoritative database role, including concurrent first requests.
  return store.upsert({ where: { id: user.id }, create: { id: user.id, fullName, role }, update: {} });
}
