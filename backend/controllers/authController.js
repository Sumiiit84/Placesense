
import pool from "../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import transporter from "../config/mailer.js";
export const registerUser = async (req, res) => {
    const client = await pool.connect();
    try {
        const {
            full_name,
            email,
            password,
            role,
            company_name
        } = req.body || {};

        // Check empty fields
        if (!full_name || !email || !password || !role) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // Normalize input
        const name = full_name.trim();
        const userEmail = email.trim().toLowerCase();
        const userRole = String(role).trim().toLowerCase();

        // Validate role
        // Only student and company accounts can self-register
        const allowedRoles = ["student", "company"];

        if (!allowedRoles.includes(userRole)) {
            return res.status(400).json({
                message: "Invalid role"
            });
        }

        // Validate password length
        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        // Check existing email
        const existingUser = await client.query(
            "SELECT id FROM users WHERE email = $1",
            [userEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        const approvalStatus = userRole === "company" ? "pending" : "approved";

        await client.query("BEGIN");

        // Insert user into PostgreSQL
        const result = await client.query(
            `INSERT INTO users
            (full_name, email, password_hash, role, approval_status)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, full_name, email, role, approval_status, created_at`,
            [name, userEmail, hashedPassword, userRole, approvalStatus]
        );

        const createdUser = result.rows[0];

        if (userRole === "company") {
            const resolvedCompanyName =
                typeof company_name === "string" && company_name.trim()
                    ? company_name.trim()
                    : name;

            await client.query(
                `INSERT INTO company_profiles (user_id, company_name)
                 VALUES ($1, $2)`,
                [createdUser.id, resolvedCompanyName]
            );
        } else if (userRole === "student") {
            await client.query(
                `INSERT INTO student_profiles (user_id)
                 VALUES ($1)`,
                [createdUser.id]
            );
        }

        await client.query("COMMIT");

        return res.status(201).json({
            message:
                userRole === "company"
                    ? "Company account created! Awaiting Placement Admin approval."
                    : "Account created successfully!",
            user: createdUser
        });

    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        console.error("Registration error:", error.message);

        return res.status(500).json({
            message: "Server error"
        });
    } finally {
        client.release();
    }
};
export const loginUser = async (req, res) => {
  try {
    const { email, password, role } = req.body || {};

    if (!email || !password || !role) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    const userEmail = email.trim().toLowerCase();
    const userRole = role.trim().toLowerCase();

    const result = await pool.query(
      `SELECT * FROM users WHERE email = $1`,
      [userEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const user = result.rows[0];

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    if (user.role.toLowerCase() !== userRole) {
      return res.status(403).json({
        message: "Selected role does not match your account"
      });
    }

    if (user.role.toLowerCase() === "company" && user.approval_status === "rejected") {
      return res.status(403).json({
        message: "Your company account request was rejected by the Placement Admin."
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        approval_status: user.approval_status
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      message: "Login successful!",
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        approval_status: user.approval_status
      }
    });

  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      message: "Server error"
    });
  }
};

//forgot password operations
export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body || {};

        if (!email || typeof email !== "string") {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        const userEmail = email.trim().toLowerCase();

        // Find registered user
        const result = await pool.query(
            "SELECT id, full_name, email FROM users WHERE email = $1",
            [userEmail]
        );

        // Same response whether account exists or not
        const message =
            "If an account exists with this email, a password reset link has been sent.";

        if (result.rows.length === 0) {
            return res.status(200).json({ message });
        }

        const user = result.rows[0];

        // Generate secure random token
        const resetToken = crypto.randomBytes(32).toString("hex");

        // Hash token before storing in database
        const hashedToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // Remove previous reset tokens for this user
        await pool.query(
            "DELETE FROM password_reset_tokens WHERE user_id = $1",
            [user.id]
        );

        // Save token with 15-minute expiration
        await pool.query(
            `INSERT INTO password_reset_tokens
            (user_id, token_hash, expires_at)
            VALUES ($1, $2, NOW() + INTERVAL '15 minutes')`,
            [user.id, hashedToken]
        );

        // Create reset link
        const resetLink =
            `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

        // Send email
        await transporter.sendMail({
            from: `"PlaceSense" <${process.env.EMAIL_USER}>`,
            to: user.email,
            subject: "Reset Your PlaceSense Password",

            html: `
                <h2>Hello ${escapeHtml(user.full_name)},</h2>

                <p>We received a request to reset your PlaceSense password.</p>

                <p>Click below to create a new password:</p>

                <a href="${resetLink}"
                   style="background:#2563eb;color:white;
                   padding:12px 20px;text-decoration:none;
                   border-radius:8px;display:inline-block;">
                   Reset Password
                </a>

                <p>This link expires in 15 minutes.</p>

                <p>If you did not request this change,
                please ignore this email.</p>

                <p>Regards,<br>PlaceSense Team</p>
            `
        });

        return res.status(200).json({ message });

    } catch (error) {
        console.error("Forgot password error:", error.message);

        return res.status(500).json({
            message: "Unable to process your request. Please try again later."
        });
    }
};
function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

export const verifyResetToken = async (req, res) => {
    try {
        const { token } = req.params;

        if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
            return res.status(400).json({
                message: "Invalid or expired reset link."
            });
        }

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const result = await pool.query(
            `SELECT id FROM password_reset_tokens
             WHERE token_hash = $1
             AND used = FALSE
             AND expires_at > NOW()`,
            [hashedToken]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({
                message: "Invalid or expired reset link."
            });
        }

        return res.status(200).json({
            message: "Reset link is valid."
        });

    } catch (error) {
        console.error("Token verification error:", error.message);

        return res.status(500).json({
            message: "Server error"
        });
    }
};

export const resetPassword = async (req, res) => {
    const client = await pool.connect();

    try {
        const { token } = req.params;
        const { password, confirmPassword } = req.body || {};

        if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
            return res.status(400).json({
                message: "Invalid or expired reset link."
            });
        }

        if (!password || !confirmPassword) {
            return res.status(400).json({
                message: "All fields are required."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters."
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                message: "Passwords do not match."
            });
        }

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        await client.query("BEGIN");

        // Find valid token and lock its row
        const result = await client.query(
            `SELECT id, user_id
             FROM password_reset_tokens
             WHERE token_hash = $1
             AND used = FALSE
             AND expires_at > NOW()
             FOR UPDATE`,
            [hashedToken]
        );

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Invalid or expired reset link."
            });
        }

        const resetRecord = result.rows[0];

        // Hash new password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Update user password
        await client.query(
            `UPDATE users
             SET password_hash = $1
             WHERE id = $2`,
            [hashedPassword, resetRecord.user_id]
        );

        // Mark token as used
        await client.query(
            `UPDATE password_reset_tokens
             SET used = TRUE
             WHERE id = $1`,
            [resetRecord.id]
        );

        await client.query("COMMIT");

        return res.status(200).json({
            message: "Password reset successfully! You can now log in."
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Reset password error:", error.message);

        return res.status(500).json({
            message: "Unable to reset password. Please try again."
        });

    } finally {
        client.release();
    }
};