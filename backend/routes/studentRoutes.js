import express from "express";
import {
  getStudentProfile,
  updateStudentProfile,
} from "../controllers/studentController.js";
import { authorizeRoles, verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(verifyToken, authorizeRoles("student"));

router.get("/profile", getStudentProfile);
router.put("/profile", updateStudentProfile);

export default router;
