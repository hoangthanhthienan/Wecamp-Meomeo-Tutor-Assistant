import { test } from "node:test";
import assert from "node:assert/strict";
import { callbackError, googleOAuthOptions, validateOnboarding, oauthDestination, shouldOfferOnboarding } from "../src/auth/oauth.ts";
test("Google requests only identity scopes and uses the current origin callback", () => {
  assert.deepEqual(googleOAuthOptions("http://localhost:5173"), { provider: "google", options: { scopes: "openid email profile", redirectTo: "http://localhost:5173/auth/callback?intent=signin", queryParams: { prompt: "select_account" } } });
  assert.equal(googleOAuthOptions("https://meodesk.example").options.redirectTo, "https://meodesk.example/auth/callback?intent=signin");
  assert.equal(googleOAuthOptions("https://meodesk.example", true).options.redirectTo, "https://meodesk.example/auth/callback?intent=signup");
});
test("callback handles cancelled authorization and failures without exposing provider details", () => {
  assert.match(callbackError("http://localhost/auth/callback?error=access_denied&error_description=private"), /cancelled/);
  assert.match(callbackError("http://localhost/auth/callback#error=server_error&error_description=private"), /failed/);
  assert.ok(!callbackError("http://localhost/auth/callback?error_description=private").includes("private"));
  assert.equal(callbackError("http://localhost/auth/callback?code=one-use-code"), "");
  assert.equal(callbackError("http://localhost/auth/callback"), "");
});
test("onboarding requires a name and an explicit supported account type", () => {
  assert.ok(validateOnboarding("", "TUTOR"));
  assert.ok(validateOnboarding("x".repeat(101), "STUDENT"));
  assert.ok(validateOnboarding("User", ""));
  assert.ok(validateOnboarding("User", "ADMIN"));
  assert.equal(validateOnboarding(" User ", "TUTOR"), "");
  assert.equal(validateOnboarding("User", "STUDENT"), "");
});

test("first-time OAuth users must choose a role before reaching a workspace", () => {
  const state = { loading: false, failed: false, hasSession: true, hasProfile: false, needsOnboarding: true };
  assert.equal(oauthDestination(state), "onboarding");
  assert.equal(oauthDestination({ ...state, loading: true }), "loading");
  assert.equal(oauthDestination({ ...state, needsOnboarding: false }), "error");
  assert.equal(oauthDestination({ ...state, hasSession: false }), "error");
  assert.equal(oauthDestination({ ...state, failed: true }), "error");
  assert.equal(oauthDestination({ ...state, hasProfile: true, needsOnboarding: false }), "workspace");
});

test("a missing Google login account shows an error, while explicit signup offers onboarding", () => {
  assert.equal(shouldOfferOnboarding(404, false), false);
  assert.equal(shouldOfferOnboarding(404, true), true);
  assert.equal(shouldOfferOnboarding(403, true), false);
  assert.equal(shouldOfferOnboarding(503, true), false);
});
