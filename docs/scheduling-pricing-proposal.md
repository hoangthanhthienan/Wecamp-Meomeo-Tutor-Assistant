# Scheduling pricing trigger proposal — NOT APPLIED

Status: superseded for make-up fees by the user decision: FIXED_MONTHLY and PER_SESSION make-ups are included-only; Charge separately is disabled in the UI and rejected by the backend. No trigger change is requested for these make-ups. This document is historical and must not be executed.

Original status: review proposal only. No migration file has been generated and no database DDL has been executed. Do not copy this into a deployment until the owner approves the database change and its companion backend change.

## Confirmed problem

The deployed `meodesk_private.check_participant()` function was inspected read-only and matches the checked-in initial SQL: unit_rate_snapshot is required for PER_SCHEDULED_SESSION, PER_ATTENDED_SESSION, HOURLY and PER_BOOKED_SESSION, and forbidden for every other policy. The later PER_SESSION enum migration did not update this rule.

Consequently PER_SESSION lessons cannot freeze their rates, and Fixed Monthly private make-ups cannot store a separately approved charge in the canonical rate column. Current backend returns DATABASE_RULE_CONFLICT instead of losing the amount. Encoding a charge in a generic note field was rejected by automatic approval review because it would bypass database pricing safeguards; that approach has been abandoned.

## Proposed change for approval

Replace only the body of `meodesk_private.check_participant()` using CREATE OR REPLACE FUNCTION. Keep the trigger, schema, table columns, ownership checks, enrollment/class relationship and original student/class make-up linkage intact.

- Add PER_SESSION to the policies requiring unit_rate_snapshot.
- Allow a Fixed Monthly private make-up to have unit_rate_snapshot only when make_up_for_participant_id is set and billability_override=true. It must contain a positive amount.
- Restrict linked make-ups to Fixed Private or Flexible Private with the original participant marked ABSENT. Included make-ups require billability_override=false and null/zero amount as appropriate to their policy; a completed Present make-up can never consume another prepaid session under the existing guard.
- Do not alter classes' tuition policies or rates. Do not create bills, payments, ledger entries, new tables or new columns. Do not change RLS, authentication, exclusion constraints or deployment configuration.
- Do not backfill existing rates automatically. A read-only check found no existing PER_SESSION class at inspection time; repeat the check immediately before applying. If existing PER_SESSION participants appear, historical rate selection needs explicit review rather than using today's class price.

Reviewable replacement SQL (proposal, not executed):

```sql
CREATE OR REPLACE FUNCTION meodesk_private.check_participant()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $function$
DECLARE
  policy public.tuition_policy;
  kind public.class_type;
  needs_rate boolean;
  separate_monthly_makeup boolean;
BEGIN
  SELECT c.tuition_policy, c.class_type INTO policy, kind
  FROM public.lesson_sessions s
  JOIN public.classes c ON c.id = s.class_id
  JOIN public.enrollments e ON e.class_id = s.class_id
  WHERE s.id = NEW.lesson_session_id AND e.id = NEW.enrollment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Participant Enrollment must belong to Session Class'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.make_up_for_participant_id IS NOT NULL THEN
    IF kind NOT IN ('FIXED_PRIVATE', 'FLEXIBLE_PRIVATE') THEN
      RAISE EXCEPTION 'Make-up is available only for Private classes'
        USING ERRCODE = '23514';
    END IF;
    IF NEW.billability_override IS NULL THEN
      RAISE EXCEPTION 'Make-up requires an explicit fee choice'
        USING ERRCODE = '23514';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.lesson_participants p
      JOIN public.enrollments old_e ON old_e.id = p.enrollment_id
      JOIN public.enrollments new_e ON new_e.id = NEW.enrollment_id
      JOIN public.lesson_sessions original ON original.id = p.lesson_session_id
      WHERE p.id = NEW.make_up_for_participant_id
        AND old_e.student_id = new_e.student_id
        AND old_e.class_id = new_e.class_id
        AND p.lesson_session_id <> NEW.lesson_session_id
        AND p.attendance_status = 'ABSENT'
        AND original.status <> 'CANCELLED'
    ) THEN
      RAISE EXCEPTION 'Make-up must reference an absence of the same Student and Class'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  separate_monthly_makeup := policy = 'FIXED_MONTHLY'
    AND kind IN ('FIXED_PRIVATE', 'FLEXIBLE_PRIVATE')
    AND NEW.make_up_for_participant_id IS NOT NULL
    AND NEW.billability_override IS TRUE;
  needs_rate := policy IN (
    'PER_SCHEDULED_SESSION', 'PER_ATTENDED_SESSION', 'PER_SESSION',
    'HOURLY', 'PER_BOOKED_SESSION'
  ) OR separate_monthly_makeup;
  IF needs_rate <> (NEW.unit_rate_snapshot IS NOT NULL) THEN
    RAISE EXCEPTION 'Session rate snapshot does not match policy'
      USING ERRCODE = '23514';
  END IF;
  IF NEW.make_up_for_participant_id IS NOT NULL THEN
    IF NEW.billability_override IS FALSE
       AND COALESCE(NEW.unit_rate_snapshot, 0) <> 0 THEN
      RAISE EXCEPTION 'Included make-up cannot have an additional charge'
        USING ERRCODE = '23514';
    END IF;
    IF NEW.billability_override IS TRUE
       AND (NEW.unit_rate_snapshot IS NULL OR NEW.unit_rate_snapshot <= 0) THEN
      RAISE EXCEPTION 'Additional make-up requires a positive rate'
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
```

## Companion implementation and checks after approval

1. Capture the exact existing function definition as a rollback artifact and repeat the preflight read. Apply the reviewed replacement atomically in an explicit transaction on the selected database; no general db:migrate or db:deploy command.
2. Add PER_SESSION to backend RATE_POLICIES and allow additional Fixed Monthly private make-ups to use unitRateSnapshot. Keep included Fixed Monthly rates null. No price metadata in notes. Keep backend guards until this database rule is actually available.
3. Add agent-generated backend tests for the policy matrix, included/separate charge, invalid group make-up, same student/class linkage, fee preservation and no finance writes. Run the real database smoke test with a forced rollback, extended to PER_SESSION and additional Fixed Monthly.
4. Verify create/read/retry, one/future reschedule, cancel and included/additional make-up over HTTP. Apply no historical data rewrite. Document that attendance and tuition-calculation services must reuse these saved canonical fields; implementing general finance is outside scheduling.

Rollback of the function alone would reject future PER_SESSION or additional monthly make-up updates once such records exist. Reverting after use therefore needs coordinated application/database handling and an audit of affected rows. Do not remove saved rate data to make a rollback succeed.
