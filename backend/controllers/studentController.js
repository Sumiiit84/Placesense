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
        `SELECT
           r.id,
           r.file_name,
           r.file_type,
           r.file_size,
           r.uploaded_at,
           ra.skills,
           ra.skill_categories,
           ra.education,
           ra.projects,
           ra.experience,
           ra.certifications,
           ra.skill_count,
           ra.analysis_status,
           ra.error_message,
           ra.analyzed_at
         FROM resumes r
         LEFT JOIN resume_analyses ra ON ra.resume_id = r.id
         WHERE r.student_id = $1 AND r.is_active = TRUE
         ORDER BY r.uploaded_at DESC
         LIMIT 1`,
        [userId]
      ),
    ]);

    const activeResumeRow = resumeRes.rows[0] || null;
    const activeResume = activeResumeRow
      ? {
          id: activeResumeRow.id,
          file_name: activeResumeRow.file_name,
          file_type: activeResumeRow.file_type,
          file_size: activeResumeRow.file_size,
          uploaded_at: activeResumeRow.uploaded_at,
        }
      : null;

    const analysis = activeResumeRow?.analysis_status
      ? {
          resume_id: activeResumeRow.id,
          skills: activeResumeRow.skills || [],
          skill_categories: activeResumeRow.skill_categories || {},
          education: activeResumeRow.education || [],
          projects: activeResumeRow.projects || [],
          experience: activeResumeRow.experience || [],
          certifications: activeResumeRow.certifications || [],
          skill_count: activeResumeRow.skill_count ?? 0,
          analysis_status: activeResumeRow.analysis_status,
          error_message: activeResumeRow.error_message,
          analyzed_at: activeResumeRow.analyzed_at,
        }
      : null;

    return res.json({
      profile: profileRes.rows[0] || null,
      activeResume,
      analysis,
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
