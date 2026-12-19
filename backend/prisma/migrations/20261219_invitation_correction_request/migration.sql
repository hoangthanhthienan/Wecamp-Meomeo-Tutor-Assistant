-- A student can send an invitation back for correction instead of accepting it.
-- Review before applying: the Supabase database is shared by the whole team.

ALTER TYPE "invitation_status" ADD VALUE IF NOT EXISTS 'CORRECTION_REQUESTED';

ALTER TABLE "invitations" ADD COLUMN "correction_note" VARCHAR(500);
