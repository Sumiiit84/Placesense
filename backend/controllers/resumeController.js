import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";
import pool from "../config/db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, "../uploads");

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Map([
  ["application/pdf", "pdf"],
  [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "docx",
  ],
]);

const ALLOWED_EXTENSIONS = new Set([".pdf", ".docx"]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const baseName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 50);
    const unique = `${req.user?.id || "user"}_${Date.now()}_${baseName || "resume"}${ext}`;
    cb(null, unique);
  },
});

export const resumeUploadMiddleware = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const isMimeAllowed = ALLOWED_MIME_TYPES.has(file.mimetype);
    const isExtAllowed = ALLOWED_EXTENSIONS.has(ext);

    if (!isMimeAllowed || !isExtAllowed) {
      return cb(new Error("Only PDF and DOCX files are allowed."));
    }

    return cb(null, true);
  },
}).single("resume");

/**
 * Handles student resume upload, deactivating prior active resumes.
 */
export const uploadResume = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Please select a PDF or DOCX file." });
  }

  const client = await pool.connect();
  const storedFileName = req.file.filename;
  const fileType = ALLOWED_MIME_TYPES.get(req.file.mimetype) ||
    path.extname(req.file.originalname).replace(".", "").toLowerCase();

  try {
    await client.query("BEGIN");

    await client.query(
      `UPDATE resumes
       SET is_active = FALSE
       WHERE student_id = $1 AND is_active = TRUE`,
      [req.user.id]
    );

    const result = await client.query(
      `INSERT INTO resumes (
         student_id, file_name, file_path, file_type, file_size, is_active
       )
       VALUES ($1, $2, $3, $4, $5, TRUE)
       RETURNING id, student_id, file_name, file_type, file_size, is_active, uploaded_at`,
      [
        req.user.id,
        req.file.originalname,
        storedFileName,
        fileType,
        req.file.size,
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      message: "Resume uploaded successfully!",
      resume: result.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    fs.unlink(path.join(UPLOADS_DIR, storedFileName), () => {});
    console.error("Resume upload error:", error.message);
    return res.status(500).json({ message: "Failed to save uploaded resume." });
  } finally {
    client.release();
  }
};

/**
 * Returns the logged-in student's active resume and upload history.
 */
export const getMyResumes = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, file_name, file_type, file_size, is_active, uploaded_at
       FROM resumes
       WHERE student_id = $1
       ORDER BY uploaded_at DESC`,
      [req.user.id]
    );

    const activeResume = result.rows.find((row) => row.is_active) || null;
    return res.json({
      activeResume,
      history: result.rows,
    });
  } catch (error) {
    console.error("Get my resumes error:", error.message);
    return res.status(500).json({ message: "Failed to fetch resumes." });
  }
};

/**
 * Downloads a resume file for the owning student, placement admin, or approved company.
 */
export const downloadResume = async (req, res) => {
  try {
    const resumeId = Number(req.params.id);
    if (!Number.isInteger(resumeId) || resumeId <= 0) {
      return res.status(400).json({ message: "Invalid resume ID." });
    }

    const result = await pool.query(
      `SELECT id, student_id, file_name, file_path
       FROM resumes
       WHERE id = $1`,
      [resumeId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Resume not found." });
    }

    const resume = result.rows[0];
    const role = String(req.user.role || "").toLowerCase();

    if (role === "student" && resume.student_id !== req.user.id) {
      return res.status(403).json({ message: "Access denied." });
    }

    const safeFilePath = path.join(UPLOADS_DIR, path.basename(resume.file_path));
    if (!fs.existsSync(safeFilePath)) {
      return res.status(404).json({ message: "Resume file not found on server." });
    }

    return res.download(safeFilePath, resume.file_name);
  } catch (error) {
    console.error("Download resume error:", error.message);
    return res.status(500).json({ message: "Failed to download resume." });
  }
};
