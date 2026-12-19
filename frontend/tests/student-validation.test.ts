import { test } from "node:test";
import assert from "node:assert/strict";
import {
  compareByGivenName,
  findSameName,
  isValidName,
  isValidPhone,
  phoneDigits,
  validateStudent,
} from "../src/features/students/validate-student.ts";

const blank = {
  fullName: "Lan",
  phone: "0901234567",
  email: "",
  parentName: "",
  parentPhone: "",
  parentEmail: "",
  notes: "",
};

test("phone numbers must look like a Vietnamese number", () => {
  assert.equal(isValidPhone("0901 234 567"), true);
  assert.equal(isValidPhone("+84901234567"), true);
  assert.equal(isValidPhone("dfsdf"), false);
  assert.equal(isValidPhone("12345"), false);
});

test("the form reports a bad phone, parent phone or name", () => {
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
  const student = { id: "1", fullName: "Nguyễn  An", phone: null, email: null, parentName: null, parentPhone: null, parentEmail: null, notes: null, status: "ACTIVE", linked: false } as const;
  assert.equal(findSameName("nguyen an", [student]).length, 1);
  assert.equal(findSameName("Tran Binh", [student]).length, 0);
});

test("at least one phone is required, the student's or a parent's", () => {
  const none = validateStudent({ ...blank, phone: "  ", parentPhone: "" });
  assert.ok(none.phone);
  assert.ok(none.parentPhone);
  assert.deepEqual(validateStudent({ ...blank, phone: "", parentPhone: "0912345678" }), {});
});

test("the student email is optional but must be a valid email", () => {
  assert.deepEqual(validateStudent({ ...blank, email: "" }), {});
  assert.deepEqual(validateStudent({ ...blank, email: "minhanh@example.com" }), {});
  assert.ok(validateStudent({ ...blank, email: "not-an-email" }).email);
});

test("students sort by given name, the last word of a Vietnamese name", () => {
  const names = ["Trần Văn Bình", "Nguyễn Minh Anh", "Lê Hoàng An", "Phạm Thị Cúc", "Đỗ An"];
  const sorted = names.map((fullName) => ({ fullName })).sort(compareByGivenName).map((s) => s.fullName);
  assert.deepEqual(sorted, ["Đỗ An", "Lê Hoàng An", "Nguyễn Minh Anh", "Trần Văn Bình", "Phạm Thị Cúc"]);
});
