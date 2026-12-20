import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createToken, expiryFrom, hashToken, invitationState, isValidEmail, tutorInviteState,
  type InvitationFacts, type ViewerFacts,
} from "../services/invitation-rules.js";
import { isIsoDate, rangesOverlap, validateDates } from "../services/enrollment-rules.js";
import { parseStudentInput } from "../services/student-validation.js";

const now = new Date("2026-12-19T10:00:00.000Z");
const later = new Date("2026-12-25T10:00:00.000Z");
const earlier = new Date("2026-12-18T10:00:00.000Z");
const pending: InvitationFacts = { status: "PENDING", expiresAt: later, recipientEmail: "Lan@Example.com" };
const viewer: ViewerFacts = { email: "lan@example.com", studentLinked: false, accountLinkedElsewhere: false };

test("the token is random, long and only its hash is kept", () => {
  const a = createToken();
  const b = createToken();
  assert.notEqual(a.token, b.token);
  assert.ok(a.token.length >= 40);
  assert.equal(a.tokenHash, hashToken(a.token));
  assert.notEqual(a.tokenHash, a.token);
  assert.match(a.tokenHash, /^[0-9a-f]{64}$/);
});

test("an invitation is valid for seven days", () => {
  assert.equal(expiryFrom(now).getTime() - now.getTime(), 7 * 24 * 60 * 60 * 1000);
});

test("a pending invitation is valid for the invited email, whatever its case", () => {
  assert.equal(invitationState(pending, viewer, now), "valid");
});

test("an expired invitation needs a resend, even if its status is still pending", () => {
  assert.equal(invitationState({ ...pending, expiresAt: earlier }, viewer, now), "expired");
});

test("expiry is exclusive: the moment it passes the link stops working", () => {
  assert.equal(invitationState({ ...pending, expiresAt: now }, viewer, now), "expired");
});

test("used, replaced and returned invitations say so", () => {
  assert.equal(invitationState({ ...pending, status: "ACCEPTED" }, viewer, now), "accepted");
  assert.equal(invitationState({ ...pending, status: "REVOKED" }, viewer, now), "revoked");
  assert.equal(invitationState({ ...pending, status: "CORRECTION_REQUESTED" }, viewer, now), "correction-requested");
});

test("a profile that is already linked cannot be linked again", () => {
  assert.equal(invitationState(pending, { ...viewer, studentLinked: true }, now), "already-linked");
});

test("an account linked to another profile of the tutor needs tutor correction", () => {
  assert.equal(invitationState(pending, { ...viewer, accountLinkedElsewhere: true }, now), "account-conflict");
});

test("another email address cannot accept the invitation", () => {
  assert.equal(invitationState(pending, { ...viewer, email: "other@example.com" }, now), "email-mismatch");
  assert.equal(invitationState(pending, { ...viewer, email: null }, now), "email-mismatch");
});

test("the tutor sees the latest open invitation", () => {
  assert.equal(tutorInviteState([], now), "none");
  assert.equal(tutorInviteState([{ status: "REVOKED", expiresAt: later }], now), "none");
  assert.equal(tutorInviteState([{ status: "ACCEPTED", expiresAt: later }], now), "none");
  assert.equal(tutorInviteState([{ status: "PENDING", expiresAt: later }], now), "pending");
  assert.equal(tutorInviteState([{ status: "PENDING", expiresAt: earlier }], now), "expired");
  assert.equal(
    tutorInviteState(
      [{ status: "REVOKED", expiresAt: later }, { status: "CORRECTION_REQUESTED", expiresAt: later }],
      now,
    ),
    "correction-requested",
  );
});

test("email validation", () => {
  assert.ok(isValidEmail("name@example.com"));
  assert.ok(!isValidEmail("name@example"));
  assert.ok(!isValidEmail("a b@example.com"));
  assert.ok(!isValidEmail(`${"a".repeat(250)}@example.com`));
});

test("dates must be real calendar days", () => {
  assert.ok(isIsoDate("2026-12-19"));
  assert.ok(!isIsoDate("2026-02-30"));
  assert.ok(!isIsoDate("19/12/2026"));
  assert.ok(!isIsoDate(20261219));
});

test("an enrollment cannot end before it starts", () => {
  assert.deepEqual(validateDates({ startsOn: "2026-12-19", endsOn: null }), {});
  assert.deepEqual(validateDates({ startsOn: "2026-12-19", endsOn: "2026-12-19" }), {});
  assert.ok(validateDates({ startsOn: "2026-12-19", endsOn: "2026-12-18" }).endsOn);
  assert.ok(validateDates({ startsOn: "", endsOn: null }).startsOn);
});

test("enrollment ranges overlap on shared days, ends included, open end means ongoing", () => {
  const a = { startsOn: "2026-09-01", endsOn: "2026-09-30" };
  assert.ok(rangesOverlap(a, { startsOn: "2026-09-30", endsOn: null }));
  assert.ok(!rangesOverlap(a, { startsOn: "2026-10-01", endsOn: null }));
  assert.ok(rangesOverlap({ startsOn: "2026-01-01", endsOn: null }, { startsOn: "2030-01-01", endsOn: null }));
  assert.ok(!rangesOverlap(a, { startsOn: "2026-06-01", endsOn: "2026-08-31" }));
});

test("student input is trimmed, limited and checked", () => {
  const ok = parseStudentInput(
    { fullName: "  Lan  ", phone: " ", parentPhone: "0901234567", parentEmail: "p@example.com" },
    false,
  );
  assert.deepEqual(ok.errors, {});
  assert.equal(ok.value.fullName, "Lan");
  assert.equal(ok.value.phone, null);

  assert.ok(parseStudentInput({ fullName: "   ", phone: "0901234567" }, false).errors.fullName);
  assert.ok(parseStudentInput({ fullName: "x".repeat(101) }, false).errors.fullName);
  assert.ok(parseStudentInput({ fullName: "Lan", phone: "0901234567", parentEmail: "nope" }, false).errors.parentEmail);
  assert.ok(parseStudentInput({ fullName: "Lan", phone: 5 }, false).errors.phone);
});

test("a patch only touches the fields it sends", () => {
  const { value, errors } = parseStudentInput({ phone: "0901234567" }, true);
  assert.deepEqual(errors, {});
  assert.deepEqual(value, { phone: "0901234567" });
});
