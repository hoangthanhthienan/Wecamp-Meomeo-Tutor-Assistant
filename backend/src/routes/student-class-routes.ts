import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { verifySessionUser } from "../config/auth.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { handleEnroll, handleFindByCode, handleListStudentClasses } from "../controllers/student-class-controller.js";

export const studentClassRouter = Router();

const auth = authenticate(verifySessionUser, prisma.appUser);
const studentOnly = requireRole("STUDENT");

studentClassRouter.get("/api/student/classes", auth, studentOnly, handleListStudentClasses);
studentClassRouter.get("/api/student/classes/by-code", auth, studentOnly, handleFindByCode);
studentClassRouter.post("/api/student/classes/:id/enroll", auth, studentOnly, handleEnroll);
