import express from "express";
import {
  createDrive,
  deleteDrive,
  getDriveCandidates,
  listDrives,
  updateDrive,
  updateDriveStatus,
} from "../controllers/driveController.js";
import {
  authorizeRoles,
  requireApprovedCompany,
  verifyToken,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(verifyToken);

router.get(
  "/",
  authorizeRoles("student", "admin", "company"),
  listDrives
);

router.post(
  "/",
  authorizeRoles("admin", "company"),
  requireApprovedCompany,
  createDrive
);

router.put(
  "/:id",
  authorizeRoles("admin", "company"),
  requireApprovedCompany,
  updateDrive
);

router.patch(
  "/:id/status",
  authorizeRoles("admin", "company"),
  requireApprovedCompany,
  updateDriveStatus
);

router.delete(
  "/:id",
  authorizeRoles("admin", "company"),
  requireApprovedCompany,
  deleteDrive
);

router.get(
  "/:id/candidates",
  authorizeRoles("admin", "company"),
  requireApprovedCompany,
  getDriveCandidates
);

export default router;
