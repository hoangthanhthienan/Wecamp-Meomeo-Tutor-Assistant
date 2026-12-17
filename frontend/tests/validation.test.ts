import { test } from "node:test";
import assert from "node:assert/strict";
import { validatePassword, validateRegistration } from "../src/auth/validation.ts";
test("registration validates full name, password length and confirmation", () => {
  assert.ok(validateRegistration("   ", "password", "password"));
  assert.ok(validateRegistration("x".repeat(101), "password", "password"));
  assert.ok(validateRegistration("User", "short", "short"));
  assert.equal(validateRegistration("User", "Password1!", "different"), "Passwords do not match.");
  assert.equal(validateRegistration(" User ", " Password1! ", " Password1! "), "");
});

test("passwords require 8 characters and all four character types", () => {
  assert.match(validatePassword("Ab1!xyz"), /8 characters/);
  assert.match(validatePassword("abcdef1!"), /uppercase/);
  assert.match(validatePassword("ABCDEF1!"), /lowercase/);
  assert.match(validatePassword("Abcdefg!"), /number/);
  assert.match(validatePassword("Abcdefg1"), /special character/);
  assert.match(validatePassword("Abcdef1 "), /special character/);
  assert.equal(validatePassword("Abcdef1!"), "");
  assert.equal(validatePassword("LongerPass123@"), "");
});
