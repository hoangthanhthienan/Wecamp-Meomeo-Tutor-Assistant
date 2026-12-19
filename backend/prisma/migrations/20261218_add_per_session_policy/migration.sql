-- Add PER_SESSION to tuition_policy enum.
-- This policy lets the tutor decide per absence: Absent = excused (not billed),
-- No-show = billable. Used by Fixed Private and Flexible Private classes.
ALTER TYPE "tuition_policy" ADD VALUE IF NOT EXISTS 'PER_SESSION' AFTER 'PER_ATTENDED_SESSION';

-- Add tuition_amount column to classes table.
-- Stores the current rate for the class; frozen into lessons as unit_rate_snapshot.
ALTER TABLE "classes" ADD COLUMN "tuition_amount" BIGINT NOT NULL DEFAULT 0;
