import express from "express";
import {
  applyToDrive,
  exportApplicationsCsv,
  getDriveApplications,
  getMyApplications,
  getPlacementAnalytics,
  updateApplicationStatus,
} from "../controllers/applicationController.js";
import {
  authorizeRoles,
  requireApprovedCompany,
  verifyToken,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(verifyToken);

// Student endpoints
router.post("/", authorizeRoles("student"), applyToDrive);
router.get("/me", authorizeRoles("student"), getMyApplications);

// Admin analytics & CSV export
router.get("/analytics", authorizeRoles("admin"), getPlacementAnalytics);
router.get("/export", authorizeRoles("admin"), exportApplicationsCsv);

// Drive applicants & status updates (Admin or owning approved Company)
router.get(
  "/drive/:driveId",
  authorizeRoles("admin", "company"),
  requireApprovedCompany,
  getDriveApplications
);

router.patch(
  "/:id/status",
  authorizeRoles("admin", "company"),
  requireApprovedCompany,
  updateApplicationStatus
);

export default router;
