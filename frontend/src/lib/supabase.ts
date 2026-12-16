import { createClient } from "@supabase/supabase-js";
import { callbackError } from "../auth/oauth";
// Capture provider errors before SDK initialization cleans the callback URL.
export const oauthCallbackError = callbackError(window.location.href);
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const supabase = url && key ? createClient(url, key, {
  auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
}) : null;
export function authClient() {
  if (!supabase) throw new Error("Authentication is not configured. Set the Supabase environment variables.");
  return supabase;
}
