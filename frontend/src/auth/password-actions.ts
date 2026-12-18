import { validatePassword } from "./validation.ts";
export const EMAIL_CONFIRMATION = "If this address is eligible, an email will arrive shortly. Check your inbox and spam folder.";
export const EMAIL_COOLDOWN_MS = 60_000;
export function passwordConfirmation(password: string, confirmation: string) {
  return validatePassword(password) || (password !== confirmation ? "Passwords do not match." : "");
}
export function hasPasswordIdentity(identities?: { provider: string }[]) {
  return identities?.some((identity) => identity.provider === "email") ?? false;
}
export function recoveryToken(url: string) {
  const params = new URL(url).searchParams;
  return params.get("type") === "recovery" ? params.get("token_hash") : null;
}

type AuthResult = { error: unknown };
type IdentityResult = AuthResult & { data: { user: { id: string } | null } };
interface PasswordAuth {
  getUser(): Promise<IdentityResult>;
  updateUser(attributes: { password: string; current_password?: string }): Promise<AuthResult>;
  signInWithPassword(credentials: { email: string; password: string }): Promise<IdentityResult>;
}
export class RecoverySessionError extends Error {}
export async function resetRecoveredPassword(auth: Pick<PasswordAuth, "getUser" | "updateUser">, userId: string | undefined, recovering: boolean, password: string, confirmation: string) {
  if (!recovering || !userId) throw new RecoverySessionError("A valid recovery session is required. Request a new link.");
  const validation = passwordConfirmation(password, confirmation);
  if (validation) throw new Error(validation);
  const verified = await auth.getUser();
  if (verified.error || verified.data.user?.id !== userId) throw new RecoverySessionError("Your recovery session has expired. Request a new link.");
  const result = await auth.updateUser({ password });
  if (result.error) throw result.error;
}
export async function changeAccountPassword(auth: PasswordAuth, user: { id: string; email?: string; identities?: { provider: string }[] }, current: string, password: string, confirmation: string) {
  if (!user.email || !hasPasswordIdentity(user.identities)) throw new Error("Use your Google Account to manage your password.");
  const validation = passwordConfirmation(password, confirmation);
  if (validation) throw new Error(validation);
  if (!current) throw new Error("Enter your current password.");
  if (current === password) throw new Error("Choose a different password from your current password.");
  const reauth = await auth.signInWithPassword({ email: user.email, password: current });
  if (reauth.error || reauth.data.user?.id !== user.id) throw new Error("Could not verify your current password. Please try again.");
  const result = await auth.updateUser({ password, current_password: current });
  if (result.error) throw result.error;
}
