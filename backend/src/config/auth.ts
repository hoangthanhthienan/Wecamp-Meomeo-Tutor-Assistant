import type { User } from "@supabase/supabase-js";
import { prisma } from "./prisma.js";
import { supabase } from "./supabase.js";
import { env } from "./env.js";
import { createSessionVerifier } from "../services/session-service.js";

// Supabase owns these tables. Read them with parameterized SQL rather than
// including them in application migrations or granting browser access.
export const verifySessionUser = createSessionVerifier(
  (token) => supabase.auth.getClaims(token),
  async (sessionId, userId) => {
    const users = await prisma.$queryRaw<User[]>`
      SELECT u.id, 'authenticated'::text AS aud,
        u.email, u.email_confirmed_at::text, u.created_at::text,
        coalesce(u.raw_app_meta_data, '{}'::jsonb) AS app_metadata,
        coalesce(u.raw_user_meta_data, '{}'::jsonb) AS user_metadata, u.is_anonymous
      FROM auth.sessions AS s
      JOIN auth.users AS u ON u.id = s.user_id
      WHERE s.id = ${sessionId}::uuid AND s.user_id = ${userId}::uuid
        AND (s.not_after IS NULL OR s.not_after > now())
        AND u.deleted_at IS NULL
        AND (u.banned_until IS NULL OR u.banned_until <= now())
      LIMIT 1
    `;
    return users[0] ?? null;
  },
  `${env.supabaseUrl.replace(/\/$/, "")}/auth/v1`,
);
