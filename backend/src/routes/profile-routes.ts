import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { supabase } from "../config/supabase.js";
import { authenticate } from "../middleware/auth.js";
import { getProfile } from "../controllers/profile-controller.js";
export const profileRouter = Router();
profileRouter.get("/api/me", authenticate((token) => supabase.auth.getUser(token), prisma.appUser), getProfile);
