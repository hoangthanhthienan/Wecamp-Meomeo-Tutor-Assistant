-- MeoDesk initial migration; generated Prisma SQL plus reviewed custom constraints.
-- Apply only to a fresh Supabase DEVELOPMENT project after team review.
-- Assumes auth.users and Supabase roles anon/authenticated exist.
BEGIN;
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;
SET LOCAL search_path = public, extensions;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('TUTOR', 'STUDENT');

-- CreateEnum
CREATE TYPE "student_status" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "class_type" AS ENUM ('FIXED_GROUP', 'FIXED_PRIVATE', 'FLEXIBLE_PRIVATE', 'COURSE', 'WORKSHOP');

-- CreateEnum
CREATE TYPE "class_status" AS ENUM ('DRAFT', 'PUBLISHED', 'COMPLETED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "tuition_policy" AS ENUM ('FIXED_MONTHLY', 'PER_SCHEDULED_SESSION', 'PER_ATTENDED_SESSION', 'HOURLY', 'PER_BOOKED_SESSION', 'FIXED_COURSE_FEE', 'ONE_TIME_WORKSHOP_FEE');

-- CreateEnum
CREATE TYPE "invitation_status" AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "access_type" AS ENUM ('SELF');

-- CreateEnum
CREATE TYPE "lesson_status" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "roster_mode" AS ENUM ('CLASS_ROSTER', 'SELECTED_PARTICIPANTS');

-- CreateEnum
CREATE TYPE "attendance_status" AS ENUM ('PENDING', 'PRESENT', 'ABSENT', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "prepaid_ledger_reason" AS ENUM ('OPENING_BALANCE', 'MANUAL_CREDIT', 'LESSON_CONSUMPTION', 'REVERSAL', 'MANUAL_ADJUSTMENT');

-- CreateEnum
CREATE TYPE "bill_status" AS ENUM ('ISSUED', 'VOID');

-- CreateEnum
CREATE TYPE "bill_item_type" AS ENUM ('SESSION', 'MONTHLY', 'COURSE', 'WORKSHOP');

-- CreateEnum
CREATE TYPE "payment_method" AS ENUM ('CASH', 'BANK_TRANSFER');

-- CreateEnum
CREATE TYPE "conversation_kind" AS ENUM ('CLASS', 'DIRECT');

-- CreateEnum
CREATE TYPE "attachment_status" AS ENUM ('UPLOADING', 'READY', 'ATTACHED', 'FAILED', 'DELETED');

-- CreateEnum
CREATE TYPE "outbox_status" AS ENUM ('PENDING', 'PROCESSED', 'FAILED');

-- CreateTable
CREATE TABLE "app_users" (
    "id" UUID NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "role" "user_role" NOT NULL,
    "avatar_path" TEXT,
    "bio" TEXT,
    "credential_summary" TEXT,
    "time_zone" VARCHAR(64) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "students" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tutor_id" UUID NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(30),
    "parent_name" TEXT,
    "parent_phone" VARCHAR(30),
    "parent_email" VARCHAR(254),
    "status" "student_status" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_access" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "access_type" "access_type" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_access_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invitations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "student_id" UUID NOT NULL,
    "recipient_email" VARCHAR(254) NOT NULL,
    "token_hash" VARCHAR NOT NULL,
    "status" "invitation_status" NOT NULL DEFAULT 'PENDING',
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "accepted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "classes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tutor_id" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "subject" VARCHAR,
    "description" TEXT,
    "cover_image_path" TEXT,
    "class_type" "class_type" NOT NULL,
    "tuition_policy" "tuition_policy" NOT NULL,
    "capacity" INTEGER,
    "self_enrollment_enabled" BOOLEAN NOT NULL DEFAULT false,
    "public_code" VARCHAR(64),
    "planned_session_count" INTEGER,
    "status" "class_status" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "classes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pricing_terms" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "class_id" UUID NOT NULL,
    "enrollment_id" UUID,
    "amount" BIGINT NOT NULL,
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "created_by_user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pricing_terms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enrollments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "class_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE,
    "fixed_fee_snapshot" BIGINT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recurring_schedules" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "class_id" UUID NOT NULL,
    "weekday" SMALLINT NOT NULL,
    "start_time" TIME(6) NOT NULL,
    "end_time" TIME(6) NOT NULL,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE,
    "occurrence_count" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recurring_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tutor_availability_slots" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tutor_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "is_open" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tutor_availability_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lesson_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "class_id" UUID NOT NULL,
    "tutor_id" UUID NOT NULL,
    "recurring_schedule_id" UUID,
    "recurring_occurrence_at" TIMESTAMPTZ(6),
    "availability_slot_id" UUID,
    "roster_mode" "roster_mode" NOT NULL,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "status" "lesson_status" NOT NULL DEFAULT 'SCHEDULED',
    "topic" TEXT,
    "cancellation_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lesson_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lesson_participants" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "lesson_session_id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "attendance_status" "attendance_status" NOT NULL DEFAULT 'PENDING',
    "billability_override" BOOLEAN,
    "unit_rate_snapshot" BIGINT,
    "make_up_for_participant_id" UUID,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lesson_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prepaid_session_ledger" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "enrollment_id" UUID NOT NULL,
    "lesson_participant_id" UUID,
    "delta_sessions" INTEGER NOT NULL,
    "reason" "prepaid_ledger_reason" NOT NULL,
    "description" TEXT,
    "reversal_of_id" UUID,
    "created_by_user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prepaid_session_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bills" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "enrollment_id" UUID NOT NULL,
    "status" "bill_status" NOT NULL DEFAULT 'ISSUED',
    "period_starts_on" DATE NOT NULL,
    "period_ends_on" DATE NOT NULL,
    "total_amount" BIGINT NOT NULL,
    "issued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    "voided_at" TIMESTAMPTZ(6),
    "void_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "bill_id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "item_type" "bill_item_type" NOT NULL,
    "lesson_participant_id" UUID,
    "billing_month" DATE,
    "description" TEXT NOT NULL,
    "quantity" DECIMAL(65,30) NOT NULL,
    "unit_amount" BIGINT NOT NULL,
    "amount" BIGINT NOT NULL,
    "voided_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bill_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_adjustments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "bill_id" UUID NOT NULL,
    "amount_delta" BIGINT NOT NULL,
    "description" TEXT NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bill_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "bill_id" UUID NOT NULL,
    "amount" BIGINT NOT NULL,
    "paid_at" TIMESTAMPTZ(6) NOT NULL,
    "method" "payment_method" NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "kind" "conversation_kind" NOT NULL,
    "class_id" UUID,
    "direct_key" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversation_members" (
    "conversation_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "left_at" TIMESTAMPTZ(6),
    "last_read_at" TIMESTAMPTZ(6),

    CONSTRAINT "conversation_members_pkey" PRIMARY KEY ("conversation_id","user_id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conversation_id" UUID NOT NULL,
    "sender_user_id" UUID NOT NULL,
    "client_request_id" UUID NOT NULL,
    "body" TEXT,
    "sent_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "message_attachments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conversation_id" UUID NOT NULL,
    "uploaded_by_user_id" UUID NOT NULL,
    "message_id" UUID,
    "storage_path" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "status" "attachment_status" NOT NULL DEFAULT 'UPLOADING',
    "failure_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attached_at" TIMESTAMPTZ(6),
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "message_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_outbox" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_type" VARCHAR(80) NOT NULL,
    "dedupe_key" VARCHAR(200) NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "outbox_status" NOT NULL DEFAULT 'PENDING',
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "available_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ(6),
    "last_error" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "outbox_id" UUID NOT NULL,
    "recipient_user_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "resource_path" TEXT,
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "students_tutor_id_status_idx" ON "students"("tutor_id", "status");

-- CreateIndex
CREATE INDEX "student_access_student_id_idx" ON "student_access"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_access_user_id_student_id_key" ON "student_access"("user_id", "student_id");

-- CreateIndex
CREATE UNIQUE INDEX "invitations_token_hash_key" ON "invitations"("token_hash");

-- CreateIndex
CREATE INDEX "invitations_student_id_status_idx" ON "invitations"("student_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "classes_public_code_key" ON "classes"("public_code");

-- CreateIndex
CREATE INDEX "classes_tutor_id_status_idx" ON "classes"("tutor_id", "status");

-- CreateIndex
CREATE INDEX "pricing_terms_class_id_effective_from_idx" ON "pricing_terms"("class_id", "effective_from");

-- CreateIndex
CREATE INDEX "pricing_terms_enrollment_id_effective_from_idx" ON "pricing_terms"("enrollment_id", "effective_from");

-- CreateIndex
CREATE INDEX "enrollments_class_id_starts_on_ends_on_idx" ON "enrollments"("class_id", "starts_on", "ends_on");

-- CreateIndex
CREATE INDEX "enrollments_student_id_class_id_idx" ON "enrollments"("student_id", "class_id");

-- CreateIndex
CREATE INDEX "recurring_schedules_class_id_is_active_idx" ON "recurring_schedules"("class_id", "is_active");

-- CreateIndex
CREATE INDEX "tutor_availability_slots_tutor_id_starts_at_idx" ON "tutor_availability_slots"("tutor_id", "starts_at");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_sessions_availability_slot_id_key" ON "lesson_sessions"("availability_slot_id");

-- CreateIndex
CREATE INDEX "lesson_sessions_class_id_starts_at_idx" ON "lesson_sessions"("class_id", "starts_at");

-- CreateIndex
CREATE INDEX "lesson_sessions_tutor_id_starts_at_idx" ON "lesson_sessions"("tutor_id", "starts_at");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_sessions_recurring_schedule_id_recurring_occurrence__key" ON "lesson_sessions"("recurring_schedule_id", "recurring_occurrence_at");

-- CreateIndex
CREATE INDEX "lesson_participants_enrollment_id_idx" ON "lesson_participants"("enrollment_id");

-- CreateIndex
CREATE INDEX "lesson_participants_make_up_for_participant_id_idx" ON "lesson_participants"("make_up_for_participant_id");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_participants_lesson_session_id_enrollment_id_key" ON "lesson_participants"("lesson_session_id", "enrollment_id");

-- CreateIndex
CREATE INDEX "prepaid_session_ledger_enrollment_id_created_at_idx" ON "prepaid_session_ledger"("enrollment_id", "created_at");

-- CreateIndex
CREATE INDEX "prepaid_session_ledger_lesson_participant_id_idx" ON "prepaid_session_ledger"("lesson_participant_id");

-- CreateIndex
CREATE INDEX "prepaid_session_ledger_reversal_of_id_idx" ON "prepaid_session_ledger"("reversal_of_id");

-- CreateIndex
CREATE INDEX "bills_enrollment_id_period_starts_on_period_ends_on_idx" ON "bills"("enrollment_id", "period_starts_on", "period_ends_on");

-- CreateIndex
CREATE INDEX "bill_items_bill_id_idx" ON "bill_items"("bill_id");

-- CreateIndex
CREATE INDEX "bill_items_enrollment_id_item_type_billing_month_idx" ON "bill_items"("enrollment_id", "item_type", "billing_month");

-- CreateIndex
CREATE INDEX "bill_items_lesson_participant_id_idx" ON "bill_items"("lesson_participant_id");

-- CreateIndex
CREATE INDEX "bill_adjustments_bill_id_idx" ON "bill_adjustments"("bill_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_bill_id_key" ON "payments"("bill_id");

-- CreateIndex
CREATE INDEX "payments_paid_at_idx" ON "payments"("paid_at");

-- CreateIndex
CREATE UNIQUE INDEX "conversations_direct_key_key" ON "conversations"("direct_key");

-- CreateIndex
CREATE INDEX "conversations_class_id_idx" ON "conversations"("class_id");

-- CreateIndex
CREATE INDEX "conversation_members_user_id_left_at_idx" ON "conversation_members"("user_id", "left_at");

-- CreateIndex
CREATE INDEX "messages_conversation_id_sent_at_idx" ON "messages"("conversation_id", "sent_at");

-- CreateIndex
CREATE UNIQUE INDEX "messages_sender_user_id_client_request_id_key" ON "messages"("sender_user_id", "client_request_id");

-- CreateIndex
CREATE UNIQUE INDEX "message_attachments_storage_path_key" ON "message_attachments"("storage_path");

-- CreateIndex
CREATE INDEX "message_attachments_conversation_id_uploaded_by_user_id_sta_idx" ON "message_attachments"("conversation_id", "uploaded_by_user_id", "status");

-- CreateIndex
CREATE INDEX "message_attachments_message_id_idx" ON "message_attachments"("message_id");

-- CreateIndex
CREATE UNIQUE INDEX "notification_outbox_dedupe_key_key" ON "notification_outbox"("dedupe_key");

-- CreateIndex
CREATE INDEX "notification_outbox_status_available_at_idx" ON "notification_outbox"("status", "available_at");

-- CreateIndex
CREATE INDEX "notifications_recipient_user_id_read_at_created_at_idx" ON "notifications"("recipient_user_id", "read_at", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "notifications_outbox_id_recipient_user_id_key" ON "notifications"("outbox_id", "recipient_user_id");

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_tutor_id_fkey" FOREIGN KEY ("tutor_id") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "student_access" ADD CONSTRAINT "student_access_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "student_access" ADD CONSTRAINT "student_access_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "classes" ADD CONSTRAINT "classes_tutor_id_fkey" FOREIGN KEY ("tutor_id") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "pricing_terms" ADD CONSTRAINT "pricing_terms_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "pricing_terms" ADD CONSTRAINT "pricing_terms_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "enrollments"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "pricing_terms" ADD CONSTRAINT "pricing_terms_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "recurring_schedules" ADD CONSTRAINT "recurring_schedules_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "tutor_availability_slots" ADD CONSTRAINT "tutor_availability_slots_tutor_id_fkey" FOREIGN KEY ("tutor_id") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lesson_sessions" ADD CONSTRAINT "lesson_sessions_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lesson_sessions" ADD CONSTRAINT "lesson_sessions_tutor_id_fkey" FOREIGN KEY ("tutor_id") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lesson_sessions" ADD CONSTRAINT "lesson_sessions_recurring_schedule_id_fkey" FOREIGN KEY ("recurring_schedule_id") REFERENCES "recurring_schedules"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lesson_sessions" ADD CONSTRAINT "lesson_sessions_availability_slot_id_fkey" FOREIGN KEY ("availability_slot_id") REFERENCES "tutor_availability_slots"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lesson_participants" ADD CONSTRAINT "lesson_participants_lesson_session_id_fkey" FOREIGN KEY ("lesson_session_id") REFERENCES "lesson_sessions"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lesson_participants" ADD CONSTRAINT "lesson_participants_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "enrollments"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lesson_participants" ADD CONSTRAINT "lesson_participants_make_up_for_participant_id_fkey" FOREIGN KEY ("make_up_for_participant_id") REFERENCES "lesson_participants"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "prepaid_session_ledger" ADD CONSTRAINT "prepaid_session_ledger_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "enrollments"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "prepaid_session_ledger" ADD CONSTRAINT "prepaid_session_ledger_lesson_participant_id_fkey" FOREIGN KEY ("lesson_participant_id") REFERENCES "lesson_participants"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "prepaid_session_ledger" ADD CONSTRAINT "prepaid_session_ledger_reversal_of_id_fkey" FOREIGN KEY ("reversal_of_id") REFERENCES "prepaid_session_ledger"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "prepaid_session_ledger" ADD CONSTRAINT "prepaid_session_ledger_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "bills" ADD CONSTRAINT "bills_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "enrollments"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "bill_items" ADD CONSTRAINT "bill_items_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "bills"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "bill_items" ADD CONSTRAINT "bill_items_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "enrollments"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "bill_items" ADD CONSTRAINT "bill_items_lesson_participant_id_fkey" FOREIGN KEY ("lesson_participant_id") REFERENCES "lesson_participants"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "bill_adjustments" ADD CONSTRAINT "bill_adjustments_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "bills"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "bill_adjustments" ADD CONSTRAINT "bill_adjustments_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "bills"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "conversation_members" ADD CONSTRAINT "conversation_members_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "conversation_members" ADD CONSTRAINT "conversation_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_user_id_fkey" FOREIGN KEY ("sender_user_id") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_uploaded_by_user_id_fkey" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_outbox_id_fkey" FOREIGN KEY ("outbox_id") REFERENCES "notification_outbox"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_user_id_fkey" FOREIGN KEY ("recipient_user_id") REFERENCES "app_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- ============================================================================
-- MeoDesk custom PostgreSQL integrity and access controls (initial migration).
-- Target: a CLEAN Supabase development project, not plain PostgreSQL.
-- Application services MUST still implement authorization and atomic workflows.
-- ============================================================================

-- Supabase owns auth.users. Account deletion is intentionally restricted until
-- the application defines an explicit account deletion / data retention flow.
ALTER TABLE public.app_users ADD CONSTRAINT app_users_auth_user_fkey
    FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- Same-row constraints. NULL means optional unless explicitly prohibited.
ALTER TABLE public.classes
    ADD CONSTRAINT classes_capacity_check CHECK (
      (class_type = 'FIXED_PRIVATE' AND capacity IS NOT NULL AND capacity = 1)
      OR (class_type = 'FLEXIBLE_PRIVATE' AND capacity IS NULL)
      OR (class_type IN ('FIXED_GROUP','COURSE','WORKSHOP') AND (capacity IS NULL OR capacity > 0))),
    ADD CONSTRAINT classes_planned_count_check CHECK (
      (class_type = 'COURSE' AND planned_session_count IS NOT NULL AND planned_session_count > 0)
      OR (class_type <> 'COURSE' AND planned_session_count IS NULL)),
    ADD CONSTRAINT classes_policy_check CHECK (
      (class_type = 'FIXED_GROUP' AND tuition_policy IN ('FIXED_MONTHLY','PER_SCHEDULED_SESSION','PER_ATTENDED_SESSION'))
      OR (class_type = 'FIXED_PRIVATE' AND tuition_policy IN ('FIXED_MONTHLY','PER_SCHEDULED_SESSION','HOURLY'))
      OR (class_type = 'FLEXIBLE_PRIVATE' AND tuition_policy IN ('PER_BOOKED_SESSION','HOURLY'))
      OR (class_type = 'COURSE' AND tuition_policy IN ('FIXED_COURSE_FEE','PER_SCHEDULED_SESSION'))
      OR (class_type = 'WORKSHOP' AND tuition_policy = 'ONE_TIME_WORKSHOP_FEE'));
ALTER TABLE public.enrollments
    ADD CONSTRAINT enrollments_dates_check CHECK (ends_on IS NULL OR ends_on >= starts_on),
    ADD CONSTRAINT enrollments_fee_check CHECK (fixed_fee_snapshot IS NULL OR fixed_fee_snapshot >= 0);
ALTER TABLE public.pricing_terms
    ADD CONSTRAINT pricing_terms_amount_check CHECK (amount >= 0),
    ADD CONSTRAINT pricing_terms_dates_check CHECK (effective_to IS NULL OR effective_to >= effective_from);
ALTER TABLE public.recurring_schedules
    ADD CONSTRAINT recurring_weekday_check CHECK (weekday BETWEEN 1 AND 7),
    ADD CONSTRAINT recurring_times_check CHECK (end_time > start_time),
    ADD CONSTRAINT recurring_dates_check CHECK (ends_on IS NULL OR ends_on >= starts_on),
    ADD CONSTRAINT recurring_count_check CHECK (occurrence_count IS NULL OR occurrence_count > 0),
    ADD CONSTRAINT recurring_boundary_check CHECK (ends_on IS NOT NULL OR occurrence_count IS NOT NULL);
ALTER TABLE public.tutor_availability_slots
    ADD CONSTRAINT availability_times_check CHECK (ends_at > starts_at);
ALTER TABLE public.lesson_sessions
    ADD CONSTRAINT lesson_times_check CHECK (ends_at > starts_at),
    ADD CONSTRAINT lesson_source_check CHECK (
      (recurring_schedule_id IS NULL) = (recurring_occurrence_at IS NULL)
      AND NOT (recurring_schedule_id IS NOT NULL AND availability_slot_id IS NOT NULL)),
    ADD CONSTRAINT lesson_roster_source_check CHECK (
      (recurring_schedule_id IS NULL OR roster_mode = 'CLASS_ROSTER')
      AND (availability_slot_id IS NULL OR roster_mode = 'SELECTED_PARTICIPANTS'));
ALTER TABLE public.lesson_participants
    ADD CONSTRAINT participant_rate_check CHECK (unit_rate_snapshot IS NULL OR unit_rate_snapshot >= 0),
    ADD CONSTRAINT participant_makeup_self_check CHECK (make_up_for_participant_id IS DISTINCT FROM id);
ALTER TABLE public.invitations
    ADD CONSTRAINT invitation_expiry_check CHECK (expires_at > created_at),
    ADD CONSTRAINT invitation_acceptance_check CHECK ((status = 'ACCEPTED') = (accepted_at IS NOT NULL));
ALTER TABLE public.prepaid_session_ledger
    ADD CONSTRAINT prepaid_delta_check CHECK (delta_sessions <> 0),
    ADD CONSTRAINT prepaid_reason_check CHECK (
      (reason IN ('OPENING_BALANCE','MANUAL_CREDIT') AND delta_sessions > 0 AND lesson_participant_id IS NULL AND reversal_of_id IS NULL)
      OR (reason = 'LESSON_CONSUMPTION' AND delta_sessions = -1 AND lesson_participant_id IS NOT NULL AND reversal_of_id IS NULL)
      OR (reason = 'REVERSAL' AND reversal_of_id IS NOT NULL AND reversal_of_id <> id)
      OR (reason = 'MANUAL_ADJUSTMENT' AND reversal_of_id IS NULL AND lesson_participant_id IS NULL
          AND description IS NOT NULL AND btrim(description) <> ''));
ALTER TABLE public.bills
    ADD CONSTRAINT bill_period_check CHECK (period_ends_on >= period_starts_on),
    ADD CONSTRAINT bill_total_positive_check CHECK (total_amount > 0),
    ADD CONSTRAINT bill_void_state_check CHECK ((status = 'VOID') = (voided_at IS NOT NULL));
ALTER TABLE public.bill_items
    ADD CONSTRAINT bill_item_amount_check CHECK (quantity > 0 AND quantity <> 'NaN'::numeric AND unit_amount >= 0 AND amount >= 0),
    ADD CONSTRAINT bill_item_source_check CHECK (
      (item_type = 'SESSION' AND lesson_participant_id IS NOT NULL AND billing_month IS NULL)
      OR (item_type = 'MONTHLY' AND lesson_participant_id IS NULL AND billing_month IS NOT NULL AND EXTRACT(DAY FROM billing_month) = 1)
      OR (item_type IN ('COURSE','WORKSHOP') AND lesson_participant_id IS NULL AND billing_month IS NULL));
ALTER TABLE public.bill_adjustments
    ADD CONSTRAINT bill_adjustment_value_check CHECK (amount_delta <> 0 AND btrim(description) <> '');
ALTER TABLE public.payments ADD CONSTRAINT payment_positive_check CHECK (amount > 0);
ALTER TABLE public.conversations
    ADD CONSTRAINT conversation_kind_check CHECK (
      (kind = 'CLASS' AND class_id IS NOT NULL AND direct_key IS NULL)
      OR (kind = 'DIRECT' AND class_id IS NULL AND direct_key IS NOT NULL AND btrim(direct_key) <> ''));
ALTER TABLE public.message_attachments
    ADD CONSTRAINT attachment_size_check CHECK (size_bytes > 0),
    ADD CONSTRAINT attachment_state_check CHECK (
      (status IN ('UPLOADING','READY','FAILED') AND message_id IS NULL AND attached_at IS NULL AND deleted_at IS NULL)
      OR (status = 'ATTACHED' AND message_id IS NOT NULL AND attached_at IS NOT NULL AND deleted_at IS NULL)
      OR (status = 'DELETED' AND deleted_at IS NOT NULL));
ALTER TABLE public.notification_outbox
    ADD CONSTRAINT outbox_attempt_count_check CHECK (attempt_count >= 0);

-- Partial uniqueness: keep history, but permit only one active source claim.
CREATE UNIQUE INDEX student_access_one_self ON public.student_access(student_id) WHERE access_type = 'SELF';
CREATE UNIQUE INDEX conversations_one_class ON public.conversations(class_id) WHERE kind = 'CLASS';
CREATE UNIQUE INDEX bill_items_one_active_session ON public.bill_items(lesson_participant_id) WHERE item_type = 'SESSION' AND voided_at IS NULL;
CREATE UNIQUE INDEX bill_items_one_active_month ON public.bill_items(enrollment_id, billing_month) WHERE item_type = 'MONTHLY' AND voided_at IS NULL;
CREATE UNIQUE INDEX bill_items_one_active_course ON public.bill_items(enrollment_id) WHERE item_type = 'COURSE' AND voided_at IS NULL;
CREATE UNIQUE INDEX bill_items_one_active_workshop ON public.bill_items(enrollment_id) WHERE item_type = 'WORKSHOP' AND voided_at IS NULL;
CREATE UNIQUE INDEX prepaid_one_reversal ON public.prepaid_session_ledger(reversal_of_id) WHERE reversal_of_id IS NOT NULL;

-- Inclusive dates: [start,end]; a NULL upper bound means unbounded.
-- Calendar timestamps: [start,end), so back-to-back lessons are permitted.
ALTER TABLE public.enrollments ADD CONSTRAINT enrollment_no_overlap
    EXCLUDE USING gist (class_id WITH =, student_id WITH =, daterange(starts_on, ends_on, '[]') WITH &&);
ALTER TABLE public.pricing_terms ADD CONSTRAINT pricing_default_no_overlap
    EXCLUDE USING gist (class_id WITH =, daterange(effective_from, effective_to, '[]') WITH &&)
    WHERE (enrollment_id IS NULL);
ALTER TABLE public.pricing_terms ADD CONSTRAINT pricing_override_no_overlap
    EXCLUDE USING gist (enrollment_id WITH =, daterange(effective_from, effective_to, '[]') WITH &&)
    WHERE (enrollment_id IS NOT NULL);
ALTER TABLE public.lesson_sessions ADD CONSTRAINT tutor_lesson_no_overlap
    EXCLUDE USING gist (tutor_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&)
    WHERE (status <> 'CANCELLED');

-- Private functions are not exposed as public PostgREST RPCs.
CREATE SCHEMA IF NOT EXISTS meodesk_private;
REVOKE ALL ON SCHEMA meodesk_private FROM PUBLIC, anon, authenticated;

-- Stable identity/ownership links prevent parent updates from invalidating
-- previously validated relationships. Changing ownership is not a P0 workflow.
CREATE FUNCTION meodesk_private.immutable_fields() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE key_name text;
BEGIN
  FOREACH key_name IN ARRAY TG_ARGV LOOP
    IF (to_jsonb(OLD)->key_name) IS DISTINCT FROM (to_jsonb(NEW)->key_name) THEN
      RAISE EXCEPTION '%: field % is immutable', TG_TABLE_NAME, key_name USING ERRCODE = '23514';
    END IF;
  END LOOP;
  RETURN NEW;
END; $$;

CREATE TRIGGER app_users_stable_identity BEFORE UPDATE ON public.app_users FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','role');
CREATE TRIGGER students_stable_owner BEFORE UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','tutor_id');
CREATE TRIGGER classes_stable_owner BEFORE UPDATE ON public.classes FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','tutor_id');
CREATE TRIGGER enrollment_stable_links BEFORE UPDATE ON public.enrollments FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','class_id','student_id','fixed_fee_snapshot');
CREATE TRIGGER schedule_stable_class BEFORE UPDATE ON public.recurring_schedules FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','class_id');
CREATE TRIGGER availability_stable_owner BEFORE UPDATE ON public.tutor_availability_slots FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','tutor_id');
CREATE TRIGGER lesson_stable_owner BEFORE UPDATE ON public.lesson_sessions FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','class_id','tutor_id');
CREATE TRIGGER participant_stable_links BEFORE UPDATE ON public.lesson_participants FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','lesson_session_id','enrollment_id');
CREATE TRIGGER pricing_stable_links BEFORE UPDATE ON public.pricing_terms FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','class_id','enrollment_id','amount','created_by_user_id','created_at');
CREATE TRIGGER bill_stable_links BEFORE UPDATE ON public.bills FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','enrollment_id');
CREATE TRIGGER access_stable_links BEFORE UPDATE ON public.student_access FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','user_id','student_id','access_type');
CREATE TRIGGER conversation_stable_links BEFORE UPDATE ON public.conversations FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','kind','class_id','direct_key');
CREATE TRIGGER message_stable_links BEFORE UPDATE ON public.messages FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','conversation_id','sender_user_id','client_request_id');
CREATE TRIGGER attachment_stable_links BEFORE UPDATE ON public.message_attachments FOR EACH ROW EXECUTE FUNCTION meodesk_private.immutable_fields('id','conversation_id','uploaded_by_user_id','storage_path');

CREATE FUNCTION meodesk_private.require_tutor_owner() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.app_users u WHERE u.id = NEW.tutor_id AND u.role = 'TUTOR') THEN
    RAISE EXCEPTION 'Owner must be a TUTOR' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER students_tutor_guard BEFORE INSERT ON public.students FOR EACH ROW EXECUTE FUNCTION meodesk_private.require_tutor_owner();
CREATE TRIGGER classes_tutor_guard BEFORE INSERT ON public.classes FOR EACH ROW EXECUTE FUNCTION meodesk_private.require_tutor_owner();
CREATE TRIGGER availability_tutor_guard BEFORE INSERT ON public.tutor_availability_slots FOR EACH ROW EXECUTE FUNCTION meodesk_private.require_tutor_owner();

CREATE FUNCTION meodesk_private.check_student_access() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE owner_id uuid;
BEGIN
  SELECT tutor_id INTO owner_id FROM public.students WHERE id = NEW.student_id;
  IF NOT EXISTS (SELECT 1 FROM public.app_users WHERE id = NEW.user_id AND role = 'STUDENT') THEN
    RAISE EXCEPTION 'SELF access requires a STUDENT account' USING ERRCODE = '23514';
  END IF;
  -- Shared key with invitation acceptance and self-enrollment services.
  PERFORM pg_advisory_xact_lock(hashtextextended(owner_id::text || ':' || NEW.user_id::text, 0));
  IF EXISTS (SELECT 1 FROM public.student_access a JOIN public.students s ON s.id = a.student_id
             WHERE a.user_id = NEW.user_id AND s.tutor_id = owner_id AND a.student_id <> NEW.student_id AND a.access_type = 'SELF') THEN
    RAISE EXCEPTION 'Account already linked to another Student profile for this Tutor' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER student_access_guard BEFORE INSERT ON public.student_access FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_student_access();

CREATE FUNCTION meodesk_private.check_class_change() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF (NEW.class_type, NEW.tuition_policy) IS DISTINCT FROM (OLD.class_type, OLD.tuition_policy)
     AND (EXISTS (SELECT 1 FROM public.enrollments WHERE class_id = OLD.id)
          OR EXISTS (SELECT 1 FROM public.lesson_sessions WHERE class_id = OLD.id)) THEN
    RAISE EXCEPTION 'Cannot change class type or policy after enrollment/session history' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER classes_history_guard BEFORE UPDATE ON public.classes FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_class_change();

CREATE FUNCTION meodesk_private.check_enrollment() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE c public.classes%ROWTYPE;
BEGIN
  SELECT * INTO c FROM public.classes WHERE id = NEW.class_id FOR UPDATE;
  IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM public.students WHERE id = NEW.student_id AND tutor_id = c.tutor_id) THEN
    RAISE EXCEPTION 'Enrollment Student and Class must have the same Tutor' USING ERRCODE = '23514';
  END IF;
  IF (c.tuition_policy IN ('FIXED_COURSE_FEE','ONE_TIME_WORKSHOP_FEE')) <> (NEW.fixed_fee_snapshot IS NOT NULL) THEN
    RAISE EXCEPTION 'Fixed fee snapshot does not match the tuition policy' USING ERRCODE = '23514';
  END IF;
  -- Capacity/publication/workshop cutoff and roster sync remain service rules.
  RETURN NEW;
END; $$;
CREATE TRIGGER enrollments_guard BEFORE INSERT OR UPDATE ON public.enrollments FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_enrollment();

CREATE FUNCTION meodesk_private.check_pricing_term() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.classes WHERE id = NEW.class_id AND tutor_id = NEW.created_by_user_id) THEN
    RAISE EXCEPTION 'Pricing term must be created by the Class owner' USING ERRCODE = '23514';
  END IF;
  IF NEW.enrollment_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.enrollments WHERE id = NEW.enrollment_id AND class_id = NEW.class_id) THEN
    RAISE EXCEPTION 'Pricing override must belong to its Enrollment Class' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER pricing_terms_guard BEFORE INSERT OR UPDATE ON public.pricing_terms FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_pricing_term();

CREATE FUNCTION meodesk_private.check_session() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE c public.classes%ROWTYPE;
        slot public.tutor_availability_slots%ROWTYPE;
BEGIN
  -- Scheduling lock order: Class -> AvailabilitySlot -> LessonSession ->
  -- LessonParticipant. Backend booking/reschedule services that take explicit
  -- row locks must use this same order before writing dependent records.
  SELECT * INTO c FROM public.classes WHERE id = NEW.class_id FOR UPDATE;
  IF NOT FOUND OR c.tutor_id <> NEW.tutor_id THEN
    RAISE EXCEPTION 'Session Tutor must match Class Tutor' USING ERRCODE = '23514';
  END IF;
  IF NEW.recurring_schedule_id IS NOT NULL AND (
       c.class_type NOT IN ('FIXED_GROUP','FIXED_PRIVATE','COURSE') OR NOT EXISTS
       (SELECT 1 FROM public.recurring_schedules WHERE id = NEW.recurring_schedule_id AND class_id = NEW.class_id)) THEN
    RAISE EXCEPTION 'Invalid recurring source for Session' USING ERRCODE = '23514';
  END IF;
  -- A closed slot cannot be newly booked. On updates that retain the same
  -- slot, do not re-check is_open: the lesson can still be updated/cancelled.
  IF NEW.availability_slot_id IS NOT NULL
     AND (TG_OP = 'INSERT' OR NEW.availability_slot_id IS DISTINCT FROM OLD.availability_slot_id) THEN
    SELECT * INTO slot FROM public.tutor_availability_slots
      WHERE id = NEW.availability_slot_id FOR UPDATE;
    IF c.class_type <> 'FLEXIBLE_PRIVATE' OR NOT FOUND
       OR slot.tutor_id <> NEW.tutor_id OR NOT slot.is_open THEN
      RAISE EXCEPTION 'Availability Slot must be open and owned by the Session Tutor' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF c.class_type = 'FLEXIBLE_PRIVATE' AND NEW.roster_mode <> 'SELECTED_PARTICIPANTS' THEN
    RAISE EXCEPTION 'Flexible Private uses selected participants' USING ERRCODE = '23514';
  END IF;
  IF c.class_type = 'WORKSHOP' AND (NEW.roster_mode <> 'CLASS_ROSTER' OR EXISTS
       (SELECT 1 FROM public.lesson_sessions WHERE class_id = NEW.class_id AND id <> NEW.id)) THEN
    RAISE EXCEPTION 'Workshop has only one CLASS_ROSTER session' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER lesson_sessions_guard BEFORE INSERT OR UPDATE ON public.lesson_sessions FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_session();

CREATE FUNCTION meodesk_private.check_participant() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE policy public.tuition_policy;
BEGIN
  SELECT c.tuition_policy INTO policy FROM public.lesson_sessions s JOIN public.classes c ON c.id = s.class_id
    JOIN public.enrollments e ON e.class_id = s.class_id WHERE s.id = NEW.lesson_session_id AND e.id = NEW.enrollment_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Participant Enrollment must belong to Session Class' USING ERRCODE = '23514'; END IF;
  IF (policy IN ('PER_SCHEDULED_SESSION','PER_ATTENDED_SESSION','HOURLY','PER_BOOKED_SESSION')) <> (NEW.unit_rate_snapshot IS NOT NULL) THEN
    RAISE EXCEPTION 'Session rate snapshot does not match policy' USING ERRCODE = '23514';
  END IF;
  IF NEW.make_up_for_participant_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.lesson_participants p JOIN public.enrollments old_e ON old_e.id = p.enrollment_id
      JOIN public.enrollments new_e ON new_e.id = NEW.enrollment_id
    WHERE p.id = NEW.make_up_for_participant_id AND old_e.student_id = new_e.student_id
      AND old_e.class_id = new_e.class_id AND p.lesson_session_id <> NEW.lesson_session_id) THEN
    RAISE EXCEPTION 'Make-up must reference another session of the same Student and Class' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER lesson_participants_guard BEFORE INSERT OR UPDATE ON public.lesson_participants FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_participant();

-- Exact participant count checked at transaction end: a slot booking creates
-- the session AND its participant within one transaction, even when cancelled.
CREATE FUNCTION meodesk_private.check_slot_roster() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE sid uuid;
BEGIN
  IF TG_TABLE_NAME = 'lesson_sessions' THEN sid := NEW.id;
  ELSIF TG_OP = 'DELETE' THEN sid := OLD.lesson_session_id;
  ELSE sid := NEW.lesson_session_id;
  END IF;
  -- Participant session IDs are immutable; booking services lock the slot.
  IF EXISTS (SELECT 1 FROM public.lesson_sessions WHERE id = sid AND availability_slot_id IS NOT NULL)
      AND (SELECT count(*) FROM public.lesson_participants WHERE lesson_session_id = sid) <> 1 THEN
    RAISE EXCEPTION 'Slot session must have exactly one participant' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END; $$;
CREATE CONSTRAINT TRIGGER slot_roster_on_session AFTER INSERT OR UPDATE ON public.lesson_sessions
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_slot_roster();
CREATE CONSTRAINT TRIGGER slot_roster_on_participant AFTER INSERT OR UPDATE OR DELETE ON public.lesson_participants
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_slot_roster();

-- Ledger rows, adjustments and payments are append-only. Reversals are new rows.
CREATE FUNCTION meodesk_private.reject_mutation() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  RAISE EXCEPTION '% rows are immutable; use the documented correction flow', TG_TABLE_NAME USING ERRCODE = '23514';
END; $$;
CREATE TRIGGER prepaid_immutable BEFORE UPDATE OR DELETE ON public.prepaid_session_ledger FOR EACH ROW EXECUTE FUNCTION meodesk_private.reject_mutation();
CREATE TRIGGER payments_immutable BEFORE UPDATE OR DELETE ON public.payments FOR EACH ROW EXECUTE FUNCTION meodesk_private.reject_mutation();
CREATE TRIGGER adjustments_immutable BEFORE UPDATE OR DELETE ON public.bill_adjustments FOR EACH ROW EXECUTE FUNCTION meodesk_private.reject_mutation();

-- Active consumption = consumption with no reversal row. Cannot use a partial
-- unique index for this cross-row predicate; serialize by Enrollment instead.
CREATE FUNCTION meodesk_private.has_active_consumption(pid uuid) RETURNS boolean
LANGUAGE sql VOLATILE SET search_path = pg_catalog, public AS $$
  SELECT EXISTS (SELECT 1 FROM public.prepaid_session_ledger l
    WHERE l.lesson_participant_id = pid AND l.reason = 'LESSON_CONSUMPTION'
    AND NOT EXISTS (SELECT 1 FROM public.prepaid_session_ledger r WHERE r.reversal_of_id = l.id));
$$;
CREATE FUNCTION meodesk_private.check_prepaid() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE c public.classes%ROWTYPE; original public.prepaid_session_ledger%ROWTYPE;
        balance bigint;
BEGIN
  PERFORM 1 FROM public.enrollments WHERE id = NEW.enrollment_id FOR UPDATE;
  SELECT cl.* INTO c FROM public.classes cl JOIN public.enrollments e ON e.class_id = cl.id WHERE e.id = NEW.enrollment_id;
  IF NOT FOUND OR c.class_type <> 'FLEXIBLE_PRIVATE'
     OR c.tuition_policy NOT IN ('PER_BOOKED_SESSION', 'HOURLY')
     OR c.tutor_id <> NEW.created_by_user_id THEN
    RAISE EXCEPTION 'Prepaid is restricted to the owning Tutor and eligible Flexible Private tuition policies' USING ERRCODE = '23514';
  END IF;
  IF NEW.reason = 'LESSON_CONSUMPTION' THEN
    IF NOT EXISTS (SELECT 1 FROM public.lesson_participants p JOIN public.lesson_sessions s ON s.id = p.lesson_session_id
      WHERE p.id = NEW.lesson_participant_id AND p.enrollment_id = NEW.enrollment_id
        AND p.attendance_status = 'PRESENT' AND s.status = 'COMPLETED'
        AND NOT (p.make_up_for_participant_id IS NOT NULL AND p.billability_override IS FALSE)) THEN
      RAISE EXCEPTION 'Consumption requires a completed Present, non-included-makeup participant' USING ERRCODE = '23514';
    END IF;
    IF meodesk_private.has_active_consumption(NEW.lesson_participant_id) OR EXISTS (
      SELECT 1 FROM public.bill_items WHERE lesson_participant_id = NEW.lesson_participant_id AND item_type = 'SESSION' AND voided_at IS NULL) THEN
      RAISE EXCEPTION 'Participant already covered by prepaid or an active bill item' USING ERRCODE = '23514';
    END IF;
  ELSIF NEW.reason = 'REVERSAL' THEN
    SELECT * INTO original FROM public.prepaid_session_ledger WHERE id = NEW.reversal_of_id;
    IF NOT FOUND OR original.reason = 'REVERSAL' OR original.enrollment_id <> NEW.enrollment_id
       OR original.lesson_participant_id IS DISTINCT FROM NEW.lesson_participant_id
       OR original.delta_sessions::bigint <> -(NEW.delta_sessions::bigint) THEN
      RAISE EXCEPTION 'Reversal must exactly offset a non-reversal entry of the same Enrollment/participant' USING ERRCODE = '23514';
    END IF;
  END IF;
  SELECT COALESCE(sum(delta_sessions),0) INTO balance FROM public.prepaid_session_ledger WHERE enrollment_id = NEW.enrollment_id;
  IF balance + NEW.delta_sessions < 0 THEN RAISE EXCEPTION 'Prepaid balance cannot be negative' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER prepaid_guard BEFORE INSERT ON public.prepaid_session_ledger FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_prepaid();

-- Finance services must acquire Enrollment before Bill/Participant locks,
-- keep Bill + Items + Adjustments in one transaction, and retry deadlocks.
CREATE FUNCTION meodesk_private.guard_bill() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'Bills must be voided, not deleted' USING ERRCODE = '23514'; END IF;
  IF OLD.status = 'VOID' OR EXISTS (SELECT 1 FROM public.payments WHERE bill_id = OLD.id) THEN
    RAISE EXCEPTION 'Paid or void bills cannot be changed' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER bill_update_guard BEFORE UPDATE OR DELETE ON public.bills FOR EACH ROW EXECUTE FUNCTION meodesk_private.guard_bill();

CREATE FUNCTION meodesk_private.guard_bill_item() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE b public.bills%ROWTYPE; policy public.tuition_policy;
BEGIN
  IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'Bill items must be voided, not deleted' USING ERRCODE = '23514'; END IF;
  PERFORM 1 FROM public.enrollments WHERE id = NEW.enrollment_id FOR UPDATE;
  SELECT * INTO b FROM public.bills WHERE id = NEW.bill_id FOR UPDATE;
  IF NOT FOUND OR b.enrollment_id <> NEW.enrollment_id OR EXISTS (SELECT 1 FROM public.payments WHERE bill_id = NEW.bill_id) THEN
    RAISE EXCEPTION 'Bill item must belong to an unpaid Bill of the same Enrollment' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF (to_jsonb(OLD) - 'voided_at') IS DISTINCT FROM (to_jsonb(NEW) - 'voided_at')
       OR OLD.voided_at IS NOT NULL OR NEW.voided_at IS NULL THEN
      RAISE EXCEPTION 'Bill items are immutable except for one-time voiding' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;
  IF b.status <> 'ISSUED' OR NEW.voided_at IS NOT NULL THEN
    RAISE EXCEPTION 'New bill items require an issued Bill and active source' USING ERRCODE = '23514';
  END IF;
  SELECT c.tuition_policy INTO policy FROM public.enrollments e JOIN public.classes c ON c.id = e.class_id WHERE e.id = NEW.enrollment_id;
  IF NOT ((NEW.item_type = 'SESSION' AND policy IN ('PER_SCHEDULED_SESSION','PER_ATTENDED_SESSION','HOURLY','PER_BOOKED_SESSION'))
      OR (NEW.item_type = 'MONTHLY' AND policy = 'FIXED_MONTHLY')
      OR (NEW.item_type = 'COURSE' AND policy = 'FIXED_COURSE_FEE')
      OR (NEW.item_type = 'WORKSHOP' AND policy = 'ONE_TIME_WORKSHOP_FEE')) THEN
    RAISE EXCEPTION 'Bill item type must match the Class tuition policy' USING ERRCODE = '23514';
  END IF;
  IF NEW.item_type = 'SESSION' THEN
    IF NOT EXISTS (SELECT 1 FROM public.lesson_participants p JOIN public.lesson_sessions s ON s.id = p.lesson_session_id
      WHERE p.id = NEW.lesson_participant_id AND p.enrollment_id = NEW.enrollment_id AND s.status = 'COMPLETED') THEN
      RAISE EXCEPTION 'SESSION item requires a completed participant of the same Enrollment' USING ERRCODE = '23514';
    END IF;
    IF meodesk_private.has_active_consumption(NEW.lesson_participant_id) THEN
      RAISE EXCEPTION 'Participant already covered by prepaid' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER bill_items_guard BEFORE INSERT OR UPDATE OR DELETE ON public.bill_items FOR EACH ROW EXECUTE FUNCTION meodesk_private.guard_bill_item();

CREATE FUNCTION meodesk_private.guard_adjustment() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE b public.bills%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.bills WHERE id = NEW.bill_id FOR UPDATE;
  IF NOT FOUND OR b.status <> 'ISSUED' OR EXISTS (SELECT 1 FROM public.payments WHERE bill_id = NEW.bill_id)
    OR NOT EXISTS (SELECT 1 FROM public.enrollments e JOIN public.classes c ON c.id = e.class_id
                   WHERE e.id = b.enrollment_id AND c.tutor_id = NEW.created_by_user_id) THEN
    RAISE EXCEPTION 'Adjustment requires an unpaid issued Bill and its Tutor owner' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER adjustments_guard BEFORE INSERT ON public.bill_adjustments FOR EACH ROW EXECUTE FUNCTION meodesk_private.guard_adjustment();

CREATE FUNCTION meodesk_private.guard_payment() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE b public.bills%ROWTYPE;
BEGIN
  SELECT * INTO b FROM public.bills WHERE id = NEW.bill_id FOR UPDATE;
  IF NOT FOUND OR b.status <> 'ISSUED' OR b.total_amount <> NEW.amount
       OR EXISTS (SELECT 1 FROM public.payments WHERE bill_id = NEW.bill_id) THEN
    RAISE EXCEPTION 'Payment requires an unpaid issued Bill and its exact total' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER payments_guard BEFORE INSERT ON public.payments FOR EACH ROW EXECUTE FUNCTION meodesk_private.guard_payment();

-- The service calculates total_amount; this deferred constraint checks it at
-- commit. VOID bills retain their last issued total as a historical snapshot.
CREATE FUNCTION meodesk_private.check_bill_total() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE bid uuid; b public.bills%ROWTYPE; item_count bigint; item_total numeric; adjustment_total numeric;
BEGIN
  IF TG_TABLE_NAME = 'bills' THEN bid := NEW.id; ELSE bid := NEW.bill_id; END IF;
  SELECT * INTO b FROM public.bills WHERE id = bid;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT count(*), COALESCE(sum(amount),0) INTO item_count, item_total FROM public.bill_items WHERE bill_id = bid AND voided_at IS NULL;
  IF b.status = 'VOID' THEN
    IF item_count <> 0 THEN RAISE EXCEPTION 'VOID bill must have no active items' USING ERRCODE = '23514'; END IF;
  ELSE
    SELECT COALESCE(sum(amount_delta),0) INTO adjustment_total FROM public.bill_adjustments WHERE bill_id = bid;
    IF item_count = 0 OR b.total_amount <> item_total + adjustment_total THEN
      RAISE EXCEPTION 'Bill total must match active items plus adjustments, with at least one active item' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NULL;
END; $$;
CREATE CONSTRAINT TRIGGER bill_total_on_bill AFTER INSERT OR UPDATE ON public.bills DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_bill_total();
CREATE CONSTRAINT TRIGGER bill_total_on_item AFTER INSERT OR UPDATE ON public.bill_items DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_bill_total();
CREATE CONSTRAINT TRIGGER bill_total_on_adjustment AFTER INSERT ON public.bill_adjustments DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_bill_total();

-- Messages require an active member when sent. Class membership and direct
-- pair authorization are managed by service transactions; do not bypass them.
CREATE FUNCTION meodesk_private.check_message_sender() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = NEW.conversation_id AND user_id = NEW.sender_user_id AND left_at IS NULL) THEN
    RAISE EXCEPTION 'Message sender must be an active member' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER message_sender_guard BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_message_sender();

CREATE FUNCTION meodesk_private.check_attachment() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF NEW.message_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.messages WHERE id = NEW.message_id AND conversation_id = NEW.conversation_id AND sender_user_id = NEW.uploaded_by_user_id) THEN
    RAISE EXCEPTION 'Attachment must belong to its message sender and conversation' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF OLD.message_id IS NOT NULL AND NEW.message_id IS DISTINCT FROM OLD.message_id THEN
      RAISE EXCEPTION 'Attachment cannot be moved to another message' USING ERRCODE = '23514';
    END IF;
    IF NEW.status = 'ATTACHED' AND OLD.status NOT IN ('READY','ATTACHED') THEN
      RAISE EXCEPTION 'Only READY attachments can be published' USING ERRCODE = '23514';
    END IF;
  ELSIF NEW.status = 'ATTACHED' THEN
    RAISE EXCEPTION 'Create attachment as a draft before publishing' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER attachment_guard BEFORE INSERT OR UPDATE ON public.message_attachments FOR EACH ROW EXECUTE FUNCTION meodesk_private.check_attachment();

-- Deny direct browser access. Prisma runs server-side as the database owner
-- (or a deliberately provisioned server role with appropriate RLS bypass).
-- No permissive anon/authenticated policies are created, by design.
DO $$
DECLARE tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'app_users','students','student_access','invitations','classes','pricing_terms','enrollments',
    'recurring_schedules','tutor_availability_slots','lesson_sessions','lesson_participants',
    'prepaid_session_ledger','bills','bill_items','bill_adjustments','payments',
    'conversations','conversation_members','messages','message_attachments','notification_outbox','notifications'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM PUBLIC, anon, authenticated', tbl);
  END LOOP;
END; $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA meodesk_private FROM PUBLIC, anon, authenticated;

-- Service-only requirements (not claimed to be implemented by this migration):
-- enrollment capacity, self-enrollment lifecycle, invitation token/email/expiry,
-- full roster synchronization, student calendar conflicts, slot availability and
-- Course occurrence limits, attendance correction with ledger reversal, exact
-- rate selection/repricing and rounding, bill eligibility and amount computation,
-- chat authorization/membership, attachment state workflow and private Storage,
-- notification worker/outbox processing, and all request-level authorization.

COMMIT;
