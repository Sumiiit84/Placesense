import express from "express";
import {
  getCompanyProfile,
  updateCompanyProfile,
} from "../controllers/companyController.js";
import { authorizeRoles, verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(verifyToken, authorizeRoles("company"));

router.get("/profile", getCompanyProfile);
router.put("/profile", updateCompanyProfile);

export default router;
