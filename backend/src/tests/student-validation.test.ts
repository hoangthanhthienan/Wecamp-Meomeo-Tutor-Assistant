import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidPhone, parseStudentInput } from "../services/student-validation.js";

test("Vietnamese phone numbers: 0 plus 9 digits or +84 plus 9 digits, with optional separators", () => {
  for (const ok of ["0901234567", "0901 234 567", "090-123-4567", "090.123.4567", "+84901234567", "+84 901 234 567"]) {
    assert.equal(isValidPhone(ok), true, ok);
  }
  for (const bad of ["dfsdf", "12345", "090123456", "09012345678", "+8490123456", "0901abc567", "(090) 1234567"]) {
    assert.equal(isValidPhone(bad), false, bad);
  }
});

test("a student phone and parent phone that are not valid numbers are rejected", () => {
  const { errors } = parseStudentInput({ fullName: "Lan", phone: "dfsdf", parentPhone: "123" }, false);
  assert.ok(errors.phone);
  assert.ok(errors.parentPhone);
});

test("empty phones are allowed and stored as null", () => {
  const { value, errors } = parseStudentInput({ fullName: "Lan", phone: "  ", parentPhone: null }, false);
  assert.deepEqual(errors, {});
  assert.equal(value.phone, null);
  assert.equal(value.parentPhone, null);
});

test("a name needs 2 characters and a letter, but accented and short real names pass", () => {
  for (const bad of ["B", "123", "!!!", "1 2"]) {
    assert.ok(parseStudentInput({ fullName: bad }, false).errors.fullName, bad);
  }
  for (const ok of ["Lê", "Nguyễn Văn An", "Mai 2"]) {
    assert.equal(parseStudentInput({ fullName: ok }, false).errors.fullName, undefined, ok);
  }
});
