import jwt from "jsonwebtoken";
import pool from "../config/db.js";

/**
 * Verifies the Bearer JWT and attaches the live user record to req.user.
 */
export const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required. Please sign in.",
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        message: "Authentication token missing.",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await pool.query(
      `SELECT id, full_name, email, role, approval_status
       FROM users
       WHERE id = $1`,
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: "Account no longer exists.",
      });
    }

    req.user = result.rows[0];
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Session expired. Please sign in again.",
      });
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        message: "Invalid authentication token.",
      });
    }

    console.error("Auth middleware error:", error.message);
    return res.status(500).json({
      message: "Authentication check failed.",
    });
  }
};

/**
 * Restricts route access to users whose role is in allowedRoles.
 */
export const authorizeRoles = (...allowedRoles) => {
  const normalized = allowedRoles.map((r) => r.toLowerCase());

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const userRole = String(req.user.role || "").toLowerCase();
    if (!normalized.includes(userRole)) {
      return res.status(403).json({
        message: "You do not have permission to access this resource.",
      });
    }

    return next();
  };
};

/**
 * Ensures a company account has been approved by the placement admin before
 * accessing protected company features (drives, student resumes, etc.).
 */
export const requireApprovedCompany = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required." });
  }

  if (
    String(req.user.role || "").toLowerCase() === "company" &&
    req.user.approval_status !== "approved"
  ) {
    const statusMessage =
      req.user.approval_status === "rejected"
        ? "Your company account was rejected by the Placement Admin."
        : "Your company account is pending Placement Admin approval.";

    return res.status(403).json({
      message: statusMessage,
      approval_status: req.user.approval_status,
    });
  }

  return next();
};
