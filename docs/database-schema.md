# Database schema design

## Status and scope

This is the reviewed **logical design** for the tutor workflow. It is not yet a Prisma schema or a database migration. No table in this document has been applied to the shared Supabase database.

The design supports the P0 fixed-class workflow and the confirmed Flexible Individual extension. It deliberately does not model Flexible Group, parent portal behaviour, prepaid credits, courses, workshops, messaging, or AI features.

The core principle is:

```text
Class -> LessonSession -> LessonParticipant
```

Fixed scheduling, manual lessons, make-up lessons, and flexible bookings all create the same `LessonSession` and use the same attendance, billing, and payment flow afterwards.

## Confirmed business rules

- Tutors can create and manage Student profiles before a Student has an account.
- A Student may enroll in multiple Classes. An Enrollment has an inclusive start and optional inclusive end date.
- A Class may have recurring lessons and manually-created lessons. It is not permanently typed as fixed or flexible.
- A recurring rule generates LessonSessions. A manual, extra, or make-up lesson is also a LessonSession.
- A Flexible Individual lesson comes from a TutorAvailabilitySlot, has exactly one LessonParticipant, and is automatically confirmed. It does not use a Booking table in P0.
- `LessonParticipant` is the attendance and billing unit. Attendance status and billable status are independent.
- Rates are stored as integer VND values and frozen per LessonParticipant. Financial records are not silently recalculated after a Bill is issued.
- Bills are created on demand from eligible, unbilled participants. One active BillItem can reference a participant at most once.
- Payments are recorded manually against one Bill. Partial payment is supported.
- Tutor and Student are the only P0 account roles. Parent/guardian behaviour is deferred to P2.

## Assumptions that require team confirmation

1. Accepting an invitation grants access to the Student profile and all of that profile's active Classes for the same tutor.
2. A Bill is issued for one Enrollment, rather than aggregating multiple Classes for one Student.
3. A rate freezes when the LessonParticipant is created. Rate changes affect later participants only unless a tutor explicitly applies the change to future unbilled participants.
4. An unpaid Bill may be voided; a Bill with a recorded Payment may not be voided in P0.
5. A cancelled Flexible Individual lesson does not reopen its original slot. The tutor creates a new slot instead.
6. `NO_SHOW`, absence, and make-up billability are selected by the tutor through `isBillable`.
7. A Student may self-register before an invitation, but receives no profile access until invitation acceptance.
8. Flexible Group has no confirmed workflow and is out of scope.

## Entity relationship diagram

```mermaid
erDiagram
  APP_USER ||--o{ STUDENT : owns
  APP_USER ||--o{ CLASS : owns
  APP_USER ||--o{ TUTOR_AVAILABILITY_SLOT : publishes
  APP_USER ||--o{ STUDENT_ACCESS : receives
  STUDENT ||--o{ STUDENT_ACCESS : grants
  STUDENT ||--o{ INVITATION : receives
  STUDENT ||--o{ ENROLLMENT : has
  CLASS ||--o{ ENROLLMENT : contains
  CLASS ||--o{ RECURRING_SCHEDULE : configures
  CLASS ||--o{ LESSON_SESSION : has
  RECURRING_SCHEDULE o|--o{ LESSON_SESSION : optionally_generates
  TUTOR_AVAILABILITY_SLOT o|--o| LESSON_SESSION : optionally_sources
  ENROLLMENT ||--o{ LESSON_PARTICIPANT : joins
  LESSON_SESSION ||--o{ LESSON_PARTICIPANT : contains
  ENROLLMENT ||--o{ BILL : receives
  BILL ||--o{ BILL_ITEM : contains
  LESSON_PARTICIPANT ||--o{ BILL_ITEM : billed_as
  BILL ||--o{ PAYMENT : receives
```

## Enums

| Enum | Values |
| --- | --- |
| `user_role` | `TUTOR`, `STUDENT` |
| `student_status` | `ACTIVE`, `ARCHIVED` |
| `class_status` | `ACTIVE`, `ARCHIVED` |
| `invitation_status` | `PENDING`, `ACCEPTED`, `EXPIRED`, `REVOKED` |
| `access_type` | `SELF`, `GUARDIAN` (`SELF` only in P0) |
| `lesson_status` | `SCHEDULED`, `COMPLETED`, `CANCELLED` |
| `attendance_status` | `PENDING`, `PRESENT`, `ABSENT`, `NO_SHOW` |
| `bill_status` | `ISSUED`, `VOID` |
| `payment_method` | `CASH`, `BANK_TRANSFER` |

## Data dictionary

All primary keys are UUIDs. All timestamps are `TIMESTAMPTZ`. Monetary values are `BIGINT` VND; no monetary value uses floating point. The API layer must deliberately serialize `BIGINT` values rather than accidentally converting them to an imprecise JavaScript number.

### `app_users`

Application account profile. Passwords and authentication identities remain in Supabase `auth.users`.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK; same identifier as `auth.users.id` |
| `full_name` | varchar(100) | required |
| `role` | `user_role` | required |
| `created_at`, `updated_at` | timestamptz | required |

### `students`

A tutor-owned business record for a learner. It can exist without an account.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK |
| `tutor_id` | UUID | FK to `app_users`; required |
| `full_name` | varchar(100) | required |
| `phone` | varchar(30) | nullable |
| `parent_name` | varchar(100) | nullable |
| `parent_phone` | varchar(30) | nullable |
| `parent_email` | varchar(254) | nullable |
| `status` | `student_status` | default `ACTIVE` |
| `notes` | text | nullable |
| `created_at`, `updated_at` | timestamptz | required |

### `student_access`

Links an account to a Student profile. It is the sole account/profile link; `students` has no `account_user_id` column.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK |
| `user_id` | UUID | FK to `app_users`; required |
| `student_id` | UUID | FK to `students`; required |
| `access_type` | `access_type` | P0 writes only `SELF` |
| `created_at` | timestamptz | required |

Constraints:

```text
UNIQUE(user_id, student_id)
UNIQUE(student_id) WHERE access_type = 'SELF'
```

The P0 service also verifies that a `SELF` access belongs to an account whose role is `STUDENT`.

### `invitations`

Invitation to link a future or existing Student account to a Student profile.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK |
| `student_id` | UUID | FK to `students`; required |
| `recipient_email` | varchar(254) | required |
| `token_hash` | varchar | required, unique; never store raw token |
| `status` | `invitation_status` | default `PENDING` |
| `expires_at` | timestamptz | required |
| `accepted_at` | timestamptz | nullable |
| `created_at` | timestamptz | required |

The invitation screen can display the Student's active Class list. It does not grant access when created; acceptance creates `student_access`.

### `classes`

The tutor's learning unit. A Class is neither permanently Fixed nor Flexible.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK |
| `tutor_id` | UUID | FK to `app_users`; required |
| `name` | varchar(150) | required |
| `subject` | varchar(100) | nullable |
| `description` | text | nullable |
| `default_session_rate` | bigint | required, `>= 0` |
| `self_booking_enabled` | boolean | default false |
| `status` | `class_status` | `ACTIVE` or `ARCHIVED` |
| `created_at`, `updated_at` | timestamptz | required |

`self_booking_enabled` is a capability, not a class type. A Class may have recurring sessions, manual sessions, and later permit self-booking.

### `enrollments`

The relationship between a Student and a Class during a date range.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK |
| `class_id` | UUID | FK to `classes`; required |
| `student_id` | UUID | FK to `students`; required |
| `starts_on` | date | required, inclusive |
| `ends_on` | date | nullable, inclusive |
| `rate_override` | bigint | nullable, `>= 0` |
| `created_at`, `updated_at` | timestamptz | required |

The database must enforce `ends_on IS NULL OR ends_on >= starts_on` and prevent overlapping date ranges for the same Student/Class pair.

### `recurring_schedules`

Automation rules for Fixed scheduling. These are not the lesson history themselves.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK |
| `class_id` | UUID | FK to `classes`; required |
| `weekday` | smallint | required; ISO 1–7 |
| `start_time`, `end_time` | time | required; end must follow start |
| `starts_on`, `ends_on` | date | end nullable |
| `is_active` | boolean | default true |
| `created_at`, `updated_at` | timestamptz | required |

### `tutor_availability_slots`

Specific times a tutor offers for Flexible Individual self-booking. A slot belongs to a tutor, not a Class.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK |
| `tutor_id` | UUID | FK to `app_users`; required |
| `starts_at`, `ends_at` | timestamptz | required; end must follow start |
| `is_open` | boolean | default true |
| `created_at` | timestamptz | required |

A slot is consumed when a LessonSession references it. There is deliberately no `BOOKED` state or P0 Booking table.

### `lesson_sessions`

An actual calendar lesson, regardless of whether it was generated, manually created, booked, rescheduled, cancelled, or used as a make-up lesson.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK |
| `class_id` | UUID | FK to `classes`; required |
| `tutor_id` | UUID | FK to `app_users`; required; must match Class tutor |
| `recurring_schedule_id` | UUID | FK to `recurring_schedules`; nullable |
| `recurring_occurrence_at` | timestamptz | nullable; required with recurring schedule |
| `availability_slot_id` | UUID | FK to availability slot; nullable, unique |
| `starts_at`, `ends_at` | timestamptz | required; end must follow start |
| `status` | `lesson_status` | default `SCHEDULED` |
| `topic` | text | nullable |
| `cancellation_reason` | text | nullable |
| `created_at`, `updated_at` | timestamptz | required |

Source rules:

```text
Recurring lesson: recurring_schedule_id + recurring_occurrence_at are present.
Flexible lesson: availability_slot_id is present.
Manual, extra, or make-up lesson: all source fields are null.
Recurring and availability sources can never both be present.
```

`recurring_occurrence_at` retains the original occurrence when a recurring session is rescheduled, preventing a generation job from recreating it.

### `lesson_participants`

The participant, attendance, rate, and billability record for one Enrollment in one LessonSession. This intentionally combines the P0 roles of participant list and attendance record.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK |
| `lesson_session_id` | UUID | FK to `lesson_sessions`; required |
| `enrollment_id` | UUID | FK to `enrollments`; required |
| `attendance_status` | `attendance_status` | default `PENDING` |
| `is_billable` | boolean | nullable until tutor decides |
| `rate_snapshot` | bigint | required, immutable after creation, `>= 0` |
| `make_up_for_participant_id` | UUID | self FK; nullable |
| `note` | text | nullable |
| `created_at`, `updated_at` | timestamptz | required |

Constraints:

```text
UNIQUE(lesson_session_id, enrollment_id)
```

For a Flexible Individual session, exactly one LessonParticipant is permitted. A make-up session creates a new participant linked to the original absent participant.

### `bills`

An issued, on-demand financial document for one Enrollment.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK |
| `enrollment_id` | UUID | FK to `enrollments`; required |
| `status` | `bill_status` | default `ISSUED` |
| `issued_at` | timestamptz | required |
| `total_amount` | bigint | required, `> 0`, immutable |
| `note` | text | nullable |
| `voided_at`, `void_reason` | timestamptz/text | nullable |

Payment state is derived from recorded Payments; it is not stored as a Bill status.

### `bill_items`

An immutable charge snapshot for a LessonParticipant included in a Bill.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK |
| `bill_id` | UUID | FK to `bills`; required |
| `lesson_participant_id` | UUID | FK to `lesson_participants`; required |
| `amount` | bigint | required, `>= 0`, immutable |
| `voided_at` | timestamptz | nullable |

Only one non-voided BillItem may reference a participant. The line item is marked void in the same transaction as its unpaid Bill, enabling a corrected Bill to be generated later.

### `payments`

Manual money received for one Bill.

| Column | Type | Rules |
| --- | --- | --- |
| `id` | UUID | PK |
| `bill_id` | UUID | FK to `bills`; required |
| `amount` | bigint | required, `> 0`, immutable |
| `paid_at` | timestamptz | required |
| `method` | `payment_method` | required |
| `note` | text | nullable |
| `created_at` | timestamptz | required |

P0 does not support payment allocation across multiple Bills or deleting/editing a payment.

## Constraints and integrity rules

### Declarative database constraints

- `CHECK` valid money values, time ranges, date ranges, and weekday values.
- `UNIQUE(user_id, student_id)` for StudentAccess.
- Partial unique SELF access per Student profile.
- An exclusion constraint on Enrollment date ranges for the same `(class_id, student_id)`.
- `UNIQUE(recurring_schedule_id, recurring_occurrence_at)` for generated recurring sessions.
- `UNIQUE(availability_slot_id)` on LessonSession, so one slot sources at most one lesson.
- `UNIQUE(lesson_session_id, enrollment_id)` for participant uniqueness.
- Partial unique active BillItem per LessonParticipant, using `voided_at IS NULL`.
- A PostgreSQL `btree_gist` exclusion constraint preventing overlapping non-cancelled LessonSessions for the same tutor. Adjacent ranges are allowed.

### Cross-entity checks

The following require a checked backend transaction and, where practical, custom SQL triggers because a normal foreign key cannot compare values across joined rows:

- Student and Class in an Enrollment share the same tutor.
- LessonSession tutor equals Class tutor.
- LessonParticipant Enrollment belongs to the LessonSession Class.
- AvailabilitySlot tutor equals Flexible LessonSession tutor.
- BillItem participant belongs to the Bill Enrollment.
- A Flexible Individual session has exactly one participant.
- A `SELF` StudentAccess points to a Student-role AppUser.

## Roster synchronization

Roster synchronization applies only to Class-organized sessions: recurring and manually-created Class sessions. It does **not** auto-add participants to Flexible Individual sessions.

```text
New Enrollment:
Add PENDING participants to eligible future Class sessions on/after starts_on.

Ended Enrollment:
Remove only future, PENDING, unbilled, non-make-up participants after ends_on.

Historical/final participant:
Never alter a participant with attendance recorded, billability decided,
an active BillItem, or a make-up relationship.
```

If an enrollment start date is moved backward, the system may add a participant only to a prior session with no attendance or billing data. It must not rewrite history.

## Transaction boundaries and concurrency

| Operation | Required transaction behaviour |
| --- | --- |
| Generate recurring sessions | Lock schedule; use occurrence unique constraint; create sessions/participants atomically. |
| Create or reschedule Class lesson | Lock tutor calendar; validate tutor and linked Student conflicts; rely on session overlap exclusion constraint. |
| Publish availability slot | Lock tutor calendar; reject overlap with existing open slot or non-cancelled lesson. |
| Flexible Individual booking | Lock tutor and linked Student account; `SELECT ... FOR UPDATE` the slot; validate access, active enrollment, Class capability, and both calendars; create Session + exactly one Participant atomically. |
| Update enrollment dates | Lock Enrollment and affected future participants; synchronize only provisional roster records. |
| Generate Bill | Lock eligible participants; create Bill and BillItems atomically; rely on active BillItem uniqueness. |
| Void unpaid Bill | Lock Bill; confirm no Payment; void Bill and BillItems in one transaction. |
| Record Payment | Lock same Bill; confirm it remains issued; reject amount above outstanding balance; then insert Payment. |
| Accept invitation | Lock Invitation; validate recipient, status, expiry, and Student; create SELF StudentAccess and mark invitation accepted atomically. |

## Authorization and RLS

All business writes go through Express and Prisma. The backend enforces:

- Tutor actions require ownership through `tutor_id`.
- Student reads require `StudentAccess` to the requested Student profile.
- Flexible booking additionally requires `SELF` access, an active Enrollment, Class self-booking enabled, and matching tutor ownership between Class and Slot.

Enable RLS on public business tables and do not expose direct browser Data API access in P0. RLS is defence-in-depth here; Express remains the authorization layer because its server-side database credentials are not a browser user session. Server secrets and database credentials must never reach the frontend.

## Deletion and lifecycle policy

| Record | P0 lifecycle action |
| --- | --- |
| Student | Archive |
| Class | Archive |
| Enrollment | Set `ends_on` |
| RecurringSchedule | Set `is_active = false` |
| TutorAvailabilitySlot | Set `is_open = false` |
| LessonSession | Set `CANCELLED` |
| Invitation | Revoke or expire |
| Bill without payment | Void |
| Payment | Immutable; no delete/edit in P0 |

Historical foreign keys use restrictive deletion behaviour. A billed participant cannot have its attendance, billability, rate, session timing, or membership silently changed. An unpaid Bill must be voided before correcting its source records.

## Indexes

Create indexes for actual access paths, but do not duplicate indexes already supplied by primary key or unique constraints.

```text
students(tutor_id, status, full_name)
enrollments(student_id, ends_on)
recurring_schedules(class_id, is_active)
lesson_sessions(tutor_id, starts_at)
lesson_sessions(class_id, starts_at)
lesson_participants(enrollment_id, lesson_session_id)
bills(enrollment_id, issued_at)
payments(bill_id, paid_at)
tutor_availability_slots(tutor_id, starts_at)
```

## Deferred work

Not part of the initial migration:

```text
Parent role and guardian portal behaviour
Flexible Group capacity, waitlists, and Booking lifecycle
Student cancellation/rebooking
Prepaid credits and packages
Payment allocation across Bills
Refunds and financial adjustments
Course/workshop pricing
Messaging, attachments, notifications, and AI drafts
```

## Review checklist before migration

- [ ] Team confirms every assumption in this document.
- [ ] API contract and architecture reflect Class -> LessonSession -> LessonParticipant.
- [ ] Flexible Individual use cases cover publish slot, book slot, reschedule, and cancel.
- [ ] Team agrees on rate-change and bill-void policies.
- [ ] Schema review approves custom PostgreSQL constraints/triggers.
- [ ] Only then: write `schema.prisma`, generate a create-only migration, and review the SQL before applying it to a clean development database.
