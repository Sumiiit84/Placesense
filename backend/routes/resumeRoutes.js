import express from "express";
import multer from "multer";
import {
  downloadResume,
  getMyResumes,
  resumeUploadMiddleware,
  uploadResume,
} from "../controllers/resumeController.js";
import {
  authorizeRoles,
  requireApprovedCompany,
  verifyToken,
} from "../middleware/authMiddleware.js";

const router = express.Router();

function handleResumeUpload(req, res, next) {
  resumeUploadMiddleware(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: "File size must be below 5 MB." });
    }

    return res.status(400).json({ message: err.message || "Invalid file upload." });
  });
}

router.post(
  "/upload",
  verifyToken,
  authorizeRoles("student"),
  handleResumeUpload,
  uploadResume
);

router.get("/me", verifyToken, authorizeRoles("student"), getMyResumes);

router.get(
  "/download/:id",
  verifyToken,
  authorizeRoles("student", "admin", "company"),
  requireApprovedCompany,
  downloadResume
);

export default router;
