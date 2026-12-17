import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { supabase } from "../config/supabase.js";
import { authenticate } from "../middleware/auth.js";
import { getProfile } from "../controllers/profile-controller.js";
export const profileRouter = Router();
profileRouter.get("/api/me", authenticate((token) => supabase.auth.getUser(token), prisma.appUser), getProfile);
// Explicit application registration, after choosing a role on onboarding.
// This does not proxy Supabase signup, token creation, or session management.
profileRouter.post("/api/me/profile", authenticate((token) => supabase.auth.getUser(token), prisma.appUser, true), getProfile);
