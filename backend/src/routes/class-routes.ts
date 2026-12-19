import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { supabase } from "../config/supabase.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import {
  handleCreateClass, handleUpdateClass, handleArchiveClass,
  handleGetClass, handleListClasses,
} from "../controllers/class-controller.js";

export const classRouter = Router();

const auth = authenticate((token) => supabase.auth.getUser(token), prisma.appUser);
const tutorOnly = requireRole("TUTOR");

classRouter.get("/api/classes", auth, tutorOnly, handleListClasses);
classRouter.get("/api/classes/:id", auth, tutorOnly, handleGetClass);
classRouter.post("/api/classes", auth, tutorOnly, handleCreateClass);
classRouter.patch("/api/classes/:id", auth, tutorOnly, handleUpdateClass);
classRouter.post("/api/classes/:id/archive", auth, tutorOnly, handleArchiveClass);
