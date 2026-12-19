import { test } from "node:test";
import assert from "node:assert/strict";
import {
  findSameName,
  isValidName,
  isValidPhone,
  phoneDigits,
  validateStudent,
} from "../src/features/students/validate-student.ts";

const blank = { fullName: "Lan", phone: "", parentName: "", parentPhone: "", parentEmail: "", notes: "" };

test("phone numbers must look like a Vietnamese number", () => {
  assert.equal(isValidPhone("0901 234 567"), true);
  assert.equal(isValidPhone("+84901234567"), true);
  assert.equal(isValidPhone("dfsdf"), false);
  assert.equal(isValidPhone("12345"), false);
});

test("the form reports a bad phone, parent phone or name, and accepts empty phones", () => {
  assert.deepEqual(validateStudent(blank), {});
  assert.ok(validateStudent({ ...blank, phone: "dfsdf" }).phone);
  assert.ok(validateStudent({ ...blank, parentPhone: "123" }).parentPhone);
  assert.ok(validateStudent({ ...blank, fullName: "B" }).fullName);
  assert.ok(validateStudent({ ...blank, fullName: "123" }).fullName);
  assert.ok(validateStudent({ ...blank, fullName: "  " }).fullName);
});

test("names need 2 characters and a letter", () => {
  assert.equal(isValidName("Lê"), true);
  assert.equal(isValidName("Nguyễn Văn An"), true);
  assert.equal(isValidName("!!!"), false);
});

test("phone search ignores spaces and punctuation", () => {
  assert.equal(phoneDigits("0901 234 567"), "0901234567");
  assert.equal(phoneDigits("+84-901.234.567"), "84901234567");
});

test("same-name check ignores case, accents and spacing", () => {
  const student = { id: "1", fullName: "Nguyễn  An", phone: null, parentName: null, parentPhone: null, parentEmail: null, notes: null, status: "ACTIVE", linked: false } as const;
  assert.equal(findSameName("nguyen an", [student]).length, 1);
  assert.equal(findSameName("Tran Binh", [student]).length, 0);
});
