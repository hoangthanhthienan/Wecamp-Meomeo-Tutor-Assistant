import { test } from "node:test";
import assert from "node:assert/strict";
import { accountView } from "../src/auth/profile-state.ts";

const profile = { id: "student-1", role: "STUDENT" };
const state = { userId: profile.id, profile, initialized: true, pending: false, error: "", needsOnboarding: false };

test("refocusing or refreshing a session keeps the loaded workspace visible", () => {
  const view = accountView({ ...state, pending: true });
  assert.equal(view.profile, profile);
  assert.equal(view.loading, false);
});

test("temporary background failures retain an existing profile", () => {
  const view = accountView({ ...state, error: "Network unavailable" });
  assert.equal(view.profile, profile);
  assert.equal(view.error, "");
});

test("initial loads and account switches still block access pending a profile", () => {
  assert.equal(accountView({ ...state, initialized: false }).loading, true);
  assert.equal(accountView({ ...state, profile: null, pending: true }).loading, true);
  const switched = accountView({ ...state, userId: "tutor-2", pending: true });
  assert.equal(switched.profile, null);
  assert.equal(switched.loading, true);
});

test("sign-out, access denial and incomplete onboarding cannot use a cached profile", () => {
  assert.equal(accountView({ ...state, userId: undefined }).profile, null);
  const denied = accountView({ ...state, profile: null, error: "Access denied" });
  assert.equal(denied.profile, null);
  assert.equal(denied.error, "Access denied");
  const incomplete = accountView({ ...state, profile: null, needsOnboarding: true });
  assert.equal(incomplete.needsOnboarding, true);
});
