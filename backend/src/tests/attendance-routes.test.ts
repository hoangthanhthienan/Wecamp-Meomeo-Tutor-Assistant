import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import type { User } from "@supabase/supabase-js";
import { authenticate } from "../middleware/auth.js";
import { ServiceError } from "../services/service-error.js";

process.env.PORT ??= "4000";
process.env.CLIENT_ORIGIN ??= "http://localhost:5173";
process.env.DATABASE_URL ??= "postgresql://localhost/unused";
process.env.SUPABASE_URL ??= "https://example.invalid";
process.env.SUPABASE_PUBLISHABLE_KEY ??= "test-key";
const { createAttendanceRouter } = await import("../routes/attendance-routes.js");

test("all attendance endpoints authenticate, require Tutor and use the verified profile", async t => {
  const app = express();
  const auth = authenticate(async token => ({
    data: {
      user: token === "bad" ? null : { email: "test@example.invalid", email_confirmed_at: "yes", id: "actor" } as User,
      profile: { id: "actor", fullName: "Tutor", role: token === "student" ? "STUDENT" : "TUTOR" },
    }, error: null,
  }), { findUnique: async () => null, upsert: async () => { throw Error(); } });
  const actors: string[] = [];
  app.use(createAttendanceRouter({
    async list(id) { actors.push(id); return { items: [] }; },
    async detail(id) { actors.push(id); throw new ServiceError(404, "NOT_FOUND", "Lesson not found."); },
    async save(id) { actors.push(id); throw Error("private SQL"); },
  }, auth));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => { server.close(); });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  for (const [method, route, expected] of [["GET", "attendance", 200], ["GET", "sessions/id/attendance", 404],
    ["PUT", "sessions/id/attendance", 500]] as const) {
    for (const [token, status] of [["", 401], ["bad", 401], ["student", 403], ["tutor", expected]] as const) {
      const response: Response = await fetch(`http://127.0.0.1:${address.port}/api/${route}`, {
        method, headers: token ? { Authorization: "Bearer " + token } : {},
      });
      assert.equal(response.status, status);
      assert.doesNotMatch(await response.text(), /private SQL/);
    }
  }
  const malformed = await fetch(`http://127.0.0.1:${address.port}/api/sessions/id/attendance`, {
    method: "PUT", headers: { Authorization: "Bearer tutor", "Content-Type": "application/json" }, body: "{",
  });
  assert.equal(malformed.status, 400);
  assert.deepEqual(await malformed.json(), { error: { code: "VALIDATION_ERROR", message: "Invalid or oversized JSON roster." } });
  assert.deepEqual(actors, ["actor", "actor", "actor"]);
});
