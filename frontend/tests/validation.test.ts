import { test } from "node:test";
import assert from "node:assert/strict";
import { validateRegistration } from "../src/auth/validation.ts";
test("registration validates full name, password length and confirmation", () => {
  assert.ok(validateRegistration("   ", "password", "password"));
  assert.ok(validateRegistration("x".repeat(101), "password", "password"));
  assert.ok(validateRegistration("User", "short", "short"));
  assert.ok(validateRegistration("User", "password", "different"));
  assert.equal(validateRegistration(" User ", " password ", " password "), "");
});
