import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { supabase } from "../config/supabase.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import {
  handleAcceptInvitation, handleCreateEnrollment, handleCreateInvitation, handleCreateStudent,
  handleDeleteStudent, handleGetStudent, handleInvitationCorrection, handleInviteStatus,
  handleListClassOptions, handleListEnrollments, handleListStudents, handleOpenInvitation,
  handleUpdateEnrollment, handleUpdateStudent,
} from "../controllers/roster-controller.js";

export const rosterRouter = Router();

const auth = authenticate((token) => supabase.auth.getUser(token), prisma.appUser);
const tutorOnly = requireRole("TUTOR");
const studentOnly = requireRole("STUDENT");

// Tutor: student profiles, enrollments and invitations.
rosterRouter.get("/api/students", auth, tutorOnly, handleListStudents);
rosterRouter.post("/api/students", auth, tutorOnly, handleCreateStudent);
rosterRouter.get("/api/students/:id", auth, tutorOnly, handleGetStudent);
rosterRouter.patch("/api/students/:id", auth, tutorOnly, handleUpdateStudent);
rosterRouter.delete("/api/students/:id", auth, tutorOnly, handleDeleteStudent);
rosterRouter.get("/api/students/:id/enrollments", auth, tutorOnly, handleListEnrollments);
rosterRouter.post("/api/students/:id/enrollments", auth, tutorOnly, handleCreateEnrollment);
rosterRouter.get("/api/students/:id/invitation", auth, tutorOnly, handleInviteStatus);
rosterRouter.post("/api/students/:id/invitations", auth, tutorOnly, handleCreateInvitation);
rosterRouter.patch("/api/enrollments/:id", auth, tutorOnly, handleUpdateEnrollment);
rosterRouter.get("/api/class-options", auth, tutorOnly, handleListClassOptions);

// Student: review and answer an invitation. Signing in alone never accepts it.
rosterRouter.get("/api/invitations/:token", auth, studentOnly, handleOpenInvitation);
rosterRouter.post("/api/invitations/:token/accept", auth, studentOnly, handleAcceptInvitation);
rosterRouter.post("/api/invitations/:token/correction", auth, studentOnly, handleInvitationCorrection);
