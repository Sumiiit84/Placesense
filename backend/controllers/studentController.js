import pool from "../config/db.js";

function parseOptionalNumber(value, { min, max, integer = false, label }) {
  if (value === undefined || value === null || value === "") {
    return { value: null };
  }

  const num = Number(value);
  if (Number.isNaN(num) || (integer && !Number.isInteger(num))) {
    return { error: `${label} must be a valid ${integer ? "whole " : ""}number.` };
  }
  if (num < min || num > max) {
    return { error: `${label} must be between ${min} and ${max}.` };
  }
  return { value: num };
}

/**
 * Returns the logged-in student's account, academic profile, and active resume.
 */
export const getStudentProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const [profileRes, resumeRes] = await Promise.all([
      pool.query(
        `SELECT
           u.id,
           u.full_name,
           u.email,
           u.role,
           sp.roll_no,
           sp.branch,
           sp.graduation_year,
           sp.tenth_percent,
           sp.twelfth_percent,
           sp.graduation_cgpa,
           sp.active_backlogs,
           sp.phone,
           sp.updated_at
         FROM users u
         LEFT JOIN student_profiles sp ON sp.user_id = u.id
         WHERE u.id = $1`,
        [userId]
      ),
      pool.query(
        `SELECT id, file_name, file_type, file_size, uploaded_at
         FROM resumes
         WHERE student_id = $1 AND is_active = TRUE
         ORDER BY uploaded_at DESC
         LIMIT 1`,
        [userId]
      ),
    ]);

    return res.json({
      profile: profileRes.rows[0] || null,
      activeResume: resumeRes.rows[0] || null,
    });
  } catch (error) {
    console.error("Get student profile error:", error.message);
    return res.status(500).json({ message: "Failed to load student profile." });
  }
};

/**
 * Validates and upserts the logged-in student's academic profile.
 */
export const updateStudentProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const body = req.body || {};

    const tenth = parseOptionalNumber(body.tenth_percent, {
      min: 0,
      max: 100,
      label: "10th percentage",
    });
    if (tenth.error) return res.status(400).json({ message: tenth.error });

    const twelfth = parseOptionalNumber(body.twelfth_percent, {
      min: 0,
      max: 100,
      label: "12th percentage",
    });
    if (twelfth.error) return res.status(400).json({ message: twelfth.error });

    const cgpa = parseOptionalNumber(body.graduation_cgpa, {
      min: 0,
      max: 10,
      label: "Graduation CGPA",
    });
    if (cgpa.error) return res.status(400).json({ message: cgpa.error });

    const backlogs = parseOptionalNumber(
      body.active_backlogs === "" || body.active_backlogs === undefined
        ? 0
        : body.active_backlogs,
      { min: 0, max: 50, integer: true, label: "Active backlogs" }
    );
    if (backlogs.error) return res.status(400).json({ message: backlogs.error });

    const gradYear = parseOptionalNumber(body.graduation_year, {
      min: 2000,
      max: 2040,
      integer: true,
      label: "Graduation year",
    });
    if (gradYear.error) return res.status(400).json({ message: gradYear.error });

    const rollNo = typeof body.roll_no === "string" ? body.roll_no.trim() || null : null;
    const branch = typeof body.branch === "string" ? body.branch.trim() || null : null;
    const phone = typeof body.phone === "string" ? body.phone.trim() || null : null;

    const result = await pool.query(
      `INSERT INTO student_profiles (
         user_id, roll_no, branch, graduation_year,
         tenth_percent, twelfth_percent, graduation_cgpa,
         active_backlogs, phone, updated_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
       ON CONFLICT (user_id)
       DO UPDATE SET
         roll_no = EXCLUDED.roll_no,
         branch = EXCLUDED.branch,
         graduation_year = EXCLUDED.graduation_year,
         tenth_percent = EXCLUDED.tenth_percent,
         twelfth_percent = EXCLUDED.twelfth_percent,
         graduation_cgpa = EXCLUDED.graduation_cgpa,
         active_backlogs = EXCLUDED.active_backlogs,
         phone = EXCLUDED.phone,
         updated_at = NOW()
       RETURNING *`,
      [
        userId,
        rollNo,
        branch,
        gradYear.value,
        tenth.value,
        twelfth.value,
        cgpa.value,
        backlogs.value ?? 0,
        phone,
      ]
    );

    return res.json({
      message: "Academic profile saved successfully!",
      profile: result.rows[0],
    });
  } catch (error) {
    console.error("Update student profile error:", error.message);
    return res.status(500).json({ message: "Failed to save academic profile." });
  }
};
