import { test } from "node:test";
import assert from "node:assert/strict";
import { ALLOWED_POLICIES, CLASS_TYPES, TUITION_POLICIES } from "../constants/class-rules.js";
import { ClassType, TuitionPolicy } from "../generated/prisma/client.js";

test("every class type has an entry in ALLOWED_POLICIES", () => {
  for (const ct of CLASS_TYPES) {
    assert.ok(Array.isArray(ALLOWED_POLICIES[ct]), `Missing entry for ${ct}`);
    assert.ok(ALLOWED_POLICIES[ct].length > 0, `Empty policies for ${ct}`);
  }
});

test("every policy in ALLOWED_POLICIES is a valid TuitionPolicy enum value", () => {
  for (const [ct, policies] of Object.entries(ALLOWED_POLICIES)) {
    for (const p of policies) {
      assert.ok(TUITION_POLICIES.includes(p), `Invalid policy ${p} in ${ct}`);
    }
  }
});

test("workshop allows only ONE_TIME_WORKSHOP_FEE", () => {
  assert.deepEqual(ALLOWED_POLICIES[ClassType.WORKSHOP], [TuitionPolicy.ONE_TIME_WORKSHOP_FEE]);
});

test("PER_SESSION is allowed for FIXED_PRIVATE and FLEXIBLE_PRIVATE only", () => {
  for (const ct of CLASS_TYPES) {
    const allowed = ALLOWED_POLICIES[ct].includes(TuitionPolicy.PER_SESSION);
    if (ct === ClassType.FIXED_PRIVATE || ct === ClassType.FLEXIBLE_PRIVATE) {
      assert.ok(allowed, `PER_SESSION should be allowed for ${ct}`);
    } else {
      assert.ok(!allowed, `PER_SESSION should NOT be allowed for ${ct}`);
    }
  }
});

test("PER_BOOKED_SESSION is allowed only for FLEXIBLE_PRIVATE", () => {
  for (const ct of CLASS_TYPES) {
    const allowed = ALLOWED_POLICIES[ct].includes(TuitionPolicy.PER_BOOKED_SESSION);
    if (ct === ClassType.FLEXIBLE_PRIVATE) {
      assert.ok(allowed, `PER_BOOKED_SESSION should be allowed for ${ct}`);
    } else {
      assert.ok(!allowed, `PER_BOOKED_SESSION should NOT be allowed for ${ct}`);
    }
  }
});

test("FIXED_MONTHLY is allowed for FIXED_GROUP and FIXED_PRIVATE only", () => {
  for (const ct of CLASS_TYPES) {
    const allowed = ALLOWED_POLICIES[ct].includes(TuitionPolicy.FIXED_MONTHLY);
    if (ct === ClassType.FIXED_GROUP || ct === ClassType.FIXED_PRIVATE) {
      assert.ok(allowed, `FIXED_MONTHLY should be allowed for ${ct}`);
    } else {
      assert.ok(!allowed, `FIXED_MONTHLY should NOT be allowed for ${ct}`);
    }
  }
});

test("FIXED_COURSE_FEE is allowed only for COURSE", () => {
  for (const ct of CLASS_TYPES) {
    const allowed = ALLOWED_POLICIES[ct].includes(TuitionPolicy.FIXED_COURSE_FEE);
    if (ct === ClassType.COURSE) {
      assert.ok(allowed, `FIXED_COURSE_FEE should be allowed for ${ct}`);
    } else {
      assert.ok(!allowed, `FIXED_COURSE_FEE should NOT be allowed for ${ct}`);
    }
  }
});

test("no duplicate policies per class type", () => {
  for (const [ct, policies] of Object.entries(ALLOWED_POLICIES)) {
    const unique = new Set(policies);
    assert.equal(unique.size, policies.length, `Duplicate policies in ${ct}`);
  }
});
