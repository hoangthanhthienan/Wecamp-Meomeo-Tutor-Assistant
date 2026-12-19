-- Tutors can record the student's own email, next to the parent email.
-- Review before applying: the Supabase database is shared by the whole team.
-- Adds a nullable column only; nothing is changed or removed.

ALTER TABLE "students" ADD COLUMN "email" VARCHAR(254);
