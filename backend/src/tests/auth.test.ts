import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import type { User } from "@supabase/supabase-js";
import { ensureProfile, type Profile, type ProfileStore } from "../services/profile-service.js";
import { authenticate, requireRole } from "../middleware/auth.js";
const user: User = { app_metadata: { provider: "email" }, aud: "authenticated", created_at: "2026-12-17", id: "0de5d97d-7ee6-4321-8b91-17b68a966146", email: "test@example.com", email_confirmed_at: "2026-12-17", user_metadata: { full_name: "Test User", account_type: "STUDENT" } };
function store() {
  let profile: Profile | null = null;
  return {
    async findUnique() { return profile; },
    async upsert(args: { create: Profile }) { profile ??= args.create; return profile; },
  } satisfies ProfileStore;
}
test("profile creation is idempotent and metadata cannot change an existing role", async () => {
  const db = store();
  const results = await Promise.all([ensureProfile(user, db), ensureProfile(user, db)]);
  assert.equal(results[0], results[1]);
  const changed = await ensureProfile({ ...user, user_metadata: { account_type: "TUTOR" } }, db);
  assert.equal(changed.role, "STUDENT");
  assert.equal(changed.id, user.id);
});
test("unverified users and invalid registration metadata cannot create profiles", async () => {
  await assert.rejects(ensureProfile({ ...user, email_confirmed_at: undefined }, store()), { status: 403 });
  await assert.rejects(ensureProfile({ ...user, user_metadata: { full_name: "Test", account_type: "ADMIN" } }, store()), { status: 422 });
});
test("HTTP authentication and database role authorization", async () => {
  const app = express();
  const db = store();
  app.use(authenticate(async (token) => ({ data: { user: token === "valid" ? user : token === "unverified" ? { ...user, email_confirmed_at: undefined } : null }, error: token === "bad" ? new Error() : null }), db));
  app.get("/me", (_req, res) => res.json(res.locals.profile));
  app.get("/tutor", requireRole("TUTOR"), (_req, res) => res.sendStatus(200));
  app.get("/student", requireRole("STUDENT"), (_req, res) => res.sendStatus(200));
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.on("listening", resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}`;
    const request = (path: string, token?: string) => fetch(base + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    assert.equal((await request("/me")).status, 401);
    assert.equal((await request("/me", "bad")).status, 401);
    assert.equal((await request("/me", "unverified")).status, 403);
    const response = await request("/me", "valid");
    assert.equal(response.status, 200);
    assert.equal((await response.json()).id, user.id);
    const ownership = await request("/me?userId=another-user", "valid");
    assert.equal((await ownership.json()).id, user.id);
    assert.equal((await request("/tutor", "valid")).status, 403);
    assert.equal((await request("/student", "valid")).status, 200);
  } finally { await new Promise<void>((resolve, reject) => server.close((e) => e ? reject(e) : resolve())); }
});

test("Google onboarding reuses profile initialization and linked identities preserve the database role", async () => {
  const db = store();
  const googleUser: User = { ...user, app_metadata: { provider: "google", providers: ["google"] }, user_metadata: { full_name: "Google User" } };
  await assert.rejects(ensureProfile(googleUser, db), { status: 422 });
  assert.equal(await db.findUnique(), null);
  const onboarded = await ensureProfile({ ...googleUser, user_metadata: { full_name: "Completed Name", account_type: "TUTOR" } }, db);
  const returning = await ensureProfile({ ...googleUser, app_metadata: { providers: ["email", "google"] }, user_metadata: { full_name: "Changed Name", account_type: "STUDENT" } }, db);
  assert.equal(returning, onboarded);
  assert.equal(returning.role, "TUTOR");
  assert.equal(returning.fullName, "Completed Name");
  assert.equal(returning.id, user.id);
});
test("incomplete Google accounts cannot reach business routes until onboarding completes", async () => {
  const db = store();
  let identity: User = { ...user, user_metadata: { full_name: "Google User" } };
  const app = express();
  app.use(authenticate(async () => ({ data: { user: identity }, error: null }), db));
  app.get("/business", requireRole("STUDENT"), (_req, res) => res.sendStatus(200));
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.on("listening", resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const request = () => fetch(`http://127.0.0.1:${address.port}/business`, { headers: { Authorization: "Bearer valid" } });
    assert.equal((await request()).status, 422);
    assert.equal(await db.findUnique(), null);
    identity = { ...identity, user_metadata: { full_name: "Google User", account_type: "STUDENT" } };
    assert.equal((await request()).status, 200);
    identity = { ...identity, user_metadata: { account_type: "TUTOR" } };
    assert.equal((await request()).status, 200);
  } finally { await new Promise<void>((resolve, reject) => server.close((e) => e ? reject(e) : resolve())); }
});

test("Google sign-in never creates a profile, including with stale Tutor metadata", async () => {
  const db = store();
  const google = { ...user, app_metadata: { provider: "google", providers: ["google"] }, user_metadata: { full_name: "Google User", account_type: "TUTOR" } };
  await assert.rejects(ensureProfile(google, db, false), { status: 422 });
  assert.equal(await db.findUnique(), null);
  const created = await ensureProfile({ ...google, user_metadata: { full_name: "Google User", account_type: "STUDENT" } }, db, true);
  assert.equal(created.role, "STUDENT");
  const returning = await ensureProfile(google, db, false);
  assert.equal(returning.role, "STUDENT");
  assert.equal(returning.id, user.id);
});
test("HTTP Google continuation requests role selection before creating a profile", async () => {
  const db = store();
  let identity = { ...user, app_metadata: { provider: "google" }, user_metadata: { full_name: "Google User", account_type: "" } };
  const app = express();
  const getUser = async () => ({ data: { user: identity }, error: null });
  app.get("/me", authenticate(getUser, db), (_req, res) => res.json(res.locals.profile));
  app.post("/me/profile", authenticate(getUser, db, true), (_req, res) => res.json(res.locals.profile));
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.on("listening", resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const request = (path: string, method = "GET") => fetch(`http://127.0.0.1:${address.port}${path}`, { method, headers: { Authorization: "Bearer valid" } });
    const missing = await request("/me");
    assert.equal(missing.status, 422);
    assert.match((await missing.json()).error, /Choose Tutor or Student/);
    assert.equal(await db.findUnique(), null);
    assert.equal((await request("/me/profile", "POST")).status, 422);
    identity = { ...identity, user_metadata: { full_name: "Google User", account_type: "STUDENT" } };
    assert.equal((await request("/me")).status, 422);
    assert.equal((await request("/me/profile", "POST")).status, 200);
    assert.equal((await (await request("/me")).json()).role, "STUDENT");
  } finally { await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
});


test("temporary identity failures return 503 without loading the profile", async () => {
  const failures = [{ status: 503 }, { status: 429 }, { status: 0 }, { name: "AuthRetryableFetchError" }, new TypeError("Network failure")];
  let failure: unknown;
  let lookedUp = false;
  const db = store();
  db.findUnique = async () => { lookedUp = true; return null; };
  const app = express();
  app.use(authenticate(async () => {
    if (failure instanceof TypeError) throw failure;
    return { data: { user: null }, error: failure };
  }, db));
  app.get("/me", (_req, res) => res.sendStatus(200));
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.on("listening", resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    for (const currentFailure of failures) {
      failure = currentFailure;
      const response: Response = await fetch(`http://127.0.0.1:${address.port}/me`, { headers: { Authorization: "Bearer valid" } });
      assert.equal(response.status, 503);
    }
    assert.equal(lookedUp, false);
  } finally { await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
});
