import express from "express";

import {
  registerUser,
  loginUser,
  forgotPassword,
  verifyResetToken,
  resetPassword
} from "../controllers/authController.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
// Forgot Password APIs
router.post("/forgot-password", forgotPassword);
router.get("/verify-reset-token/:token", verifyResetToken);
router.post("/reset-password/:token", resetPassword);
export default router;