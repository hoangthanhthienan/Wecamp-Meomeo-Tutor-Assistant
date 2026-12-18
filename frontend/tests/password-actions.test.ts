import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { changeAccountPassword, resetRecoveredPassword, passwordConfirmation, hasPasswordIdentity, recoveryToken, EMAIL_COOLDOWN_MS } from "../src/auth/password-actions.ts";
function mockAuth() {
  const calls: string[] = [];
  return { calls,
    async getUser() { calls.push("getUser"); return { data: { user: { id: "user-1" } }, error: null }; },
    async signInWithPassword() { calls.push("reauth"); return { data: { user: { id: "user-1" } }, error: null }; },
    async updateUser() { calls.push("update"); return { error: null }; },
  };
}
test("password confirmation reuses all password policy checks", () => {
  assert.ok(passwordConfirmation("weak", "weak"));
  assert.ok(passwordConfirmation("ValidPass1!", "OtherPass1!"));
  assert.equal(passwordConfirmation("ValidPass1!", "ValidPass1!"), "");
  assert.equal(EMAIL_COOLDOWN_MS, 60000);
});
test("recovery token requires the recovery type", () => {
  assert.equal(recoveryToken("https://app.test/reset-password?token_hash=abc&type=recovery"), "abc");
  assert.equal(recoveryToken("https://app.test/reset-password?token_hash=abc&type=signup"), null);
  assert.equal(recoveryToken("https://app.test/reset-password"), null);
});
test("recovery validates an authenticated recovery identity before updating", async () => {
  const auth = mockAuth();
  await assert.rejects(resetRecoveredPassword(auth, "user-1", false, "ValidPass1!", "ValidPass1!"));
  assert.deepEqual(auth.calls, []);
  await assert.rejects(resetRecoveredPassword(auth, "other-user", true, "ValidPass1!", "ValidPass1!"));
  assert.deepEqual(auth.calls, ["getUser"]);
  await resetRecoveredPassword(auth, "user-1", true, "ValidPass1!", "ValidPass1!");
  assert.deepEqual(auth.calls, ["getUser", "getUser", "update"]);
});
test("expired recovery sessions and update failures do not report success", async () => {
  const auth = mockAuth();
  await assert.rejects(resetRecoveredPassword({ ...auth, async getUser() { return { data: { user: null }, error: new Error("expired") }; } }, "user-1", true, "ValidPass1!", "ValidPass1!"));
  assert.deepEqual(auth.calls, []);
  await assert.rejects(resetRecoveredPassword({ ...auth, async updateUser() { return { error: new Error("consumed") }; } }, "user-1", true, "ValidPass1!", "ValidPass1!"), /consumed/);
});
test("change password reauthenticates and rejects Google-only users", async () => {
  const auth = mockAuth();
  const user = { id: "user-1", email: "test@example.com", identities: [{ provider: "email" }, { provider: "google" }] };
  assert.equal(hasPasswordIdentity(user.identities), true);
  assert.equal(hasPasswordIdentity([{ provider: "google" }]), false);
  await changeAccountPassword(auth, user, "OldPass1!", "ValidPass1!", "ValidPass1!");
  assert.deepEqual(auth.calls, ["reauth", "update"]);
  auth.calls.length = 0;
  await assert.rejects(changeAccountPassword(auth, { ...user, identities: [{ provider: "google" }] }, "OldPass1!", "ValidPass1!", "ValidPass1!"));
  assert.deepEqual(auth.calls, []);
  await assert.rejects(changeAccountPassword({ ...auth, async signInWithPassword() { return { data: { user: null }, error: new Error("wrong") }; } }, user, "WrongPass1!", "ValidPass1!", "ValidPass1!"));
  assert.deepEqual(auth.calls, []);
});
test("branded email templates preserve Supabase verification variables", () => {
  const confirmation = readFileSync(new URL("../emails/generated/confirmation.html", import.meta.url), "utf8");
  const recovery = readFileSync(new URL("../emails/generated/recovery.html", import.meta.url), "utf8");
  assert.ok(confirmation.includes("{{ .ConfirmationURL }}"));
  assert.ok(recovery.includes("{{ .TokenHash }}"));
  assert.ok(recovery.includes("{{ .RedirectTo }}"));
  assert.ok(recovery.includes("type=recovery"));
  for (const html of [confirmation, recovery]) { assert.ok(html.includes('role="presentation"')); assert.ok(html.includes("MeoDesk")); assert.ok(!html.includes("<script")); }
  const tokens = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
  const paper = /--paper:\s*(#[0-9a-fA-F]+)\s*;/.exec(tokens)?.[1];
  assert.ok(paper);
  for (const html of [confirmation, recovery]) {
    assert.ok(html.includes("pw-card"), "Uses the shared Card component");
    assert.ok(html.includes(`background:${paper}`), "Uses current application theme colors");
    assert.ok(!html.includes("var(--"), "Email colors must be resolved before publishing");
  }
});
