import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { verifySessionUser } from "../config/auth.js";
import { authenticate } from "../middleware/auth.js";
import { getProfile } from "../controllers/profile-controller.js";
export const profileRouter = Router();
profileRouter.get("/api/me", authenticate(verifySessionUser, prisma.appUser), getProfile);
// Explicit application registration, after choosing a role on onboarding.
// This does not proxy Supabase signup, token creation, or session management.
profileRouter.post("/api/me/profile", authenticate(verifySessionUser, prisma.appUser, true), getProfile);
