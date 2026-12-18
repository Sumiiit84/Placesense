import express from "express";
import {
  getAdminOverview,
  listCompanies,
  listStudents,
  updateCompanyApproval,
} from "../controllers/adminController.js";
import { authorizeRoles, verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(verifyToken, authorizeRoles("admin"));

router.get("/overview", getAdminOverview);
router.get("/companies", listCompanies);
router.patch("/companies/:id/approval", updateCompanyApproval);
router.get("/students", listStudents);

export default router;
