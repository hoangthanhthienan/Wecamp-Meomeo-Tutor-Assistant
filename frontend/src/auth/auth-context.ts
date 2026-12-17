import { createContext, useContext } from "react";
import type { Session } from "@supabase/supabase-js";
export type Profile = { id: string; fullName: string; role: "TUTOR" | "STUDENT" };
export const AuthContext = createContext<{
  session: Session | null; profile: Profile | null; loading: boolean; error: string; needsOnboarding: boolean; callbackFailure: string; recovering: boolean; initialized: boolean;
  retry: () => void; beginRegistration: () => void; signOut: (scope?: "local" | "global") => Promise<void>;
} | null>(null);
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthProvider is required.");
  return context;
}
export function homeFor(role: Profile["role"]) { return role === "TUTOR" ? "/tutor/dashboard" : "/student/schedule"; }
