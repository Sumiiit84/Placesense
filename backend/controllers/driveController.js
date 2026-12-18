import pool from "../config/db.js";
import {
  evaluateStudentForDrive,
  normalizeSkillList,
} from "../services/eligibilityService.js";

function parseListField(value) {
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function parseYearsField(value) {
  return parseListField(value)
    .map(Number)
    .filter((y) => Number.isInteger(y) && y >= 2000 && y <= 2040);
}

function parseNumericField(value, { defaultVal = 0, min = 0, max = 100, integer = false, label }) {
  if (value === undefined || value === null || value === "") {
    return { value: defaultVal };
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

function validateDrivePayload(body) {
  const roleTitle = String(body.role_title || "").trim();
  if (!roleTitle) {
    return { error: "Job role title is required." };
  }

  const minCgpa = parseNumericField(body.min_cgpa, {
    defaultVal: 0,
    min: 0,
    max: 10,
    label: "Minimum CGPA",
  });
  if (minCgpa.error) return { error: minCgpa.error };

  const minTenth = parseNumericField(body.min_tenth_percent, {
    defaultVal: 0,
    min: 0,
    max: 100,
    label: "Minimum 10th percentage",
  });
  if (minTenth.error) return { error: minTenth.error };

  const minTwelfth = parseNumericField(body.min_twelfth_percent, {
    defaultVal: 0,
    min: 0,
    max: 100,
    label: "Minimum 12th percentage",
  });
  if (minTwelfth.error) return { error: minTwelfth.error };

  const maxBacklogs = parseNumericField(body.max_backlogs, {
    defaultVal: 0,
    min: 0,
    max: 50,
    integer: true,
    label: "Maximum backlogs",
  });
  if (maxBacklogs.error) return { error: maxBacklogs.error };

  const allowedBranches = parseListField(body.allowed_branches);
  const allowedYears = parseYearsField(body.allowed_graduation_years);
  const requiredSkills = normalizeSkillList(parseListField(body.required_skills));

  const deadline = body.application_deadline
    ? String(body.application_deadline).trim() || null
    : null;

  const status = String(body.status || "open").trim().toLowerCase();
  if (!["open", "closed"].includes(status)) {
    return { error: "Status must be 'open' or 'closed'." };
  }

  return {
    data: {
      role_title: roleTitle,
      package_lpa: typeof body.package_lpa === "string" ? body.package_lpa.trim() || null : null,
      location: typeof body.location === "string" ? body.location.trim() || null : null,
      job_description:
        typeof body.job_description === "string" ? body.job_description.trim() || null : null,
      min_cgpa: minCgpa.value,
      min_tenth_percent: minTenth.value,
      min_twelfth_percent: minTwelfth.value,
      max_backlogs: maxBacklogs.value,
      allowed_branches: allowedBranches,
      allowed_graduation_years: allowedYears,
      required_skills: requiredSkills,
      application_deadline: deadline,
      status,
    },
  };
}

/**
 * Creates a new placement drive (Admin or approved Company).
 */
export const createDrive = async (req, res) => {
  try {
    const body = req.body || {};
    const parsed = validateDrivePayload(body);
    if (parsed.error) {
      return res.status(400).json({ message: parsed.error });
    }

    const userRole = String(req.user.role || "").toLowerCase();
    let companyUserId = null;
    let companyName = typeof body.company_name === "string" ? body.company_name.trim() : "";

    if (userRole === "company") {
      companyUserId = req.user.id;
      if (!companyName) {
        const cpRes = await pool.query(
          "SELECT company_name FROM company_profiles WHERE user_id = $1",
          [req.user.id]
        );
        companyName = cpRes.rows[0]?.company_name || req.user.full_name;
      }
    } else if (body.company_user_id) {
      const requestedId = Number(body.company_user_id);
      const cpRes = await pool.query(
        `SELECT u.id, u.full_name, cp.company_name
         FROM users u
         LEFT JOIN company_profiles cp ON cp.user_id = u.id
         WHERE u.id = $1 AND u.role = 'company'`,
        [requestedId]
      );
      if (cpRes.rows.length === 0) {
        return res.status(400).json({ message: "Selected company account was not found." });
      }
      companyUserId = cpRes.rows[0].id;
      if (!companyName) {
        companyName = cpRes.rows[0].company_name || cpRes.rows[0].full_name;
      }
    }

    if (!companyName) {
      return res.status(400).json({ message: "Company name is required." });
    }

    const d = parsed.data;
    const result = await pool.query(
      `INSERT INTO placement_drives (
         company_user_id, created_by, company_name, role_title,
         package_lpa, location, job_description,
         min_cgpa, min_tenth_percent, min_twelfth_percent, max_backlogs,
         allowed_branches, allowed_graduation_years, required_skills,
         application_deadline, status
       )
       VALUES (
         $1, $2, $3, $4,
         $5, $6, $7,
         $8, $9, $10, $11,
         $12::jsonb, $13::jsonb, $14::jsonb,
         $15, $16
       )
       RETURNING *`,
      [
        companyUserId,
        req.user.id,
        companyName,
        d.role_title,
        d.package_lpa,
        d.location,
        d.job_description,
        d.min_cgpa,
        d.min_tenth_percent,
        d.min_twelfth_percent,
        d.max_backlogs,
        JSON.stringify(d.allowed_branches),
        JSON.stringify(d.allowed_graduation_years),
        JSON.stringify(d.required_skills),
        d.application_deadline,
        d.status,
      ]
    );

    return res.status(201).json({
      message: "Placement drive created successfully!",
      drive: result.rows[0],
    });
  } catch (error) {
    console.error("Create drive error:", error.message);
    return res.status(500).json({ message: "Failed to create placement drive." });
  }
};

/**
 * Lists placement drives.
 * For students, automatically attaches personal eligibility & skill-gap evaluation.
 */
export const listDrives = async (req, res) => {
  try {
    const role = String(req.user.role || "").toLowerCase();

    if (role === "company") {
      const result = await pool.query(
        `SELECT *
         FROM placement_drives
         WHERE company_user_id = $1
         ORDER BY (status = 'open') DESC, created_at DESC`,
        [req.user.id]
      );
      return res.json({ drives: result.rows });
    }

    const drivesRes = await pool.query(
      `SELECT *
       FROM placement_drives
       ORDER BY (status = 'open') DESC, application_deadline ASC NULLS LAST, created_at DESC`
    );

    if (role !== "student") {
      return res.json({ drives: drivesRes.rows });
    }

    const [studentRes, appsRes] = await Promise.all([
      pool.query(
        `SELECT
           u.id,
           sp.branch,
           sp.graduation_year,
           sp.tenth_percent,
           sp.twelfth_percent,
           sp.graduation_cgpa,
           sp.active_backlogs,
           COALESCE(ra.skills, '[]'::jsonb) AS skills,
           ra.analysis_status
         FROM users u
         LEFT JOIN student_profiles sp ON sp.user_id = u.id
         LEFT JOIN resumes r ON r.student_id = u.id AND r.is_active = TRUE
         LEFT JOIN resume_analyses ra ON ra.resume_id = r.id
         WHERE u.id = $1`,
        [req.user.id]
      ),
      pool.query(
        `SELECT id, drive_id, status, match_percentage, rejection_category, rejection_reason, applied_at, updated_at
         FROM applications
         WHERE student_id = $1`,
        [req.user.id]
      ),
    ]);

    const appByDriveId = new Map(
      appsRes.rows.map((app) => [app.drive_id, app])
    );

    const student = studentRes.rows[0] || { skills: [] };
    const enrichedDrives = drivesRes.rows.map((drive) => ({
      ...drive,
      evaluation: evaluateStudentForDrive(student, drive),
      application: appByDriveId.get(drive.id) || null,
    }));

    return res.json({
      drives: enrichedDrives,
      hasAnalyzedResume: student.analysis_status === "completed",
    });
  } catch (error) {
    console.error("List drives error:", error.message);
    return res.status(500).json({ message: "Failed to load placement drives." });
  }
};

/**
 * Updates an existing drive (Admin or owning approved Company).
 */
export const updateDrive = async (req, res) => {
  try {
    const driveId = Number(req.params.id);
    if (!Number.isInteger(driveId) || driveId <= 0) {
      return res.status(400).json({ message: "Invalid drive ID." });
    }

    const existingRes = await pool.query(
      "SELECT * FROM placement_drives WHERE id = $1",
      [driveId]
    );
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ message: "Placement drive not found." });
    }

    const existing = existingRes.rows[0];
    const role = String(req.user.role || "").toLowerCase();
    if (role === "company" && existing.company_user_id !== req.user.id) {
      return res.status(403).json({ message: "You can only edit your own drives." });
    }

    const parsed = validateDrivePayload(req.body || {});
    if (parsed.error) {
      return res.status(400).json({ message: parsed.error });
    }

    const companyName =
      typeof req.body?.company_name === "string" && req.body.company_name.trim()
        ? req.body.company_name.trim()
        : existing.company_name;

    const d = parsed.data;
    const result = await pool.query(
      `UPDATE placement_drives
       SET
         company_name = $1,
         role_title = $2,
         package_lpa = $3,
         location = $4,
         job_description = $5,
         min_cgpa = $6,
         min_tenth_percent = $7,
         min_twelfth_percent = $8,
         max_backlogs = $9,
         allowed_branches = $10::jsonb,
         allowed_graduation_years = $11::jsonb,
         required_skills = $12::jsonb,
         application_deadline = $13,
         status = $14,
         updated_at = NOW()
       WHERE id = $15
       RETURNING *`,
      [
        companyName,
        d.role_title,
        d.package_lpa,
        d.location,
        d.job_description,
        d.min_cgpa,
        d.min_tenth_percent,
        d.min_twelfth_percent,
        d.max_backlogs,
        JSON.stringify(d.allowed_branches),
        JSON.stringify(d.allowed_graduation_years),
        JSON.stringify(d.required_skills),
        d.application_deadline,
        d.status,
        driveId,
      ]
    );

    return res.json({
      message: "Placement drive updated successfully!",
      drive: result.rows[0],
    });
  } catch (error) {
    console.error("Update drive error:", error.message);
    return res.status(500).json({ message: "Failed to update placement drive." });
  }
};

/**
 * Toggles or updates a drive's open/closed status.
 */
export const updateDriveStatus = async (req, res) => {
  try {
    const driveId = Number(req.params.id);
    const status = String(req.body?.status || "").trim().toLowerCase();

    if (!Number.isInteger(driveId) || driveId <= 0) {
      return res.status(400).json({ message: "Invalid drive ID." });
    }
    if (!["open", "closed"].includes(status)) {
      return res.status(400).json({ message: "Status must be 'open' or 'closed'." });
    }

    const existingRes = await pool.query(
      "SELECT id, company_user_id FROM placement_drives WHERE id = $1",
      [driveId]
    );
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ message: "Placement drive not found." });
    }

    const role = String(req.user.role || "").toLowerCase();
    if (role === "company" && existingRes.rows[0].company_user_id !== req.user.id) {
      return res.status(403).json({ message: "You can only update your own drives." });
    }

    const result = await pool.query(
      `UPDATE placement_drives
       SET status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [status, driveId]
    );

    return res.json({
      message: `Drive marked as ${status}.`,
      drive: result.rows[0],
    });
  } catch (error) {
    console.error("Update drive status error:", error.message);
    return res.status(500).json({ message: "Failed to update drive status." });
  }
};

/**
 * Deletes a placement drive (Admin or owning approved Company).
 */
export const deleteDrive = async (req, res) => {
  try {
    const driveId = Number(req.params.id);
    if (!Number.isInteger(driveId) || driveId <= 0) {
      return res.status(400).json({ message: "Invalid drive ID." });
    }

    const existingRes = await pool.query(
      "SELECT id, company_user_id FROM placement_drives WHERE id = $1",
      [driveId]
    );
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ message: "Placement drive not found." });
    }

    const role = String(req.user.role || "").toLowerCase();
    if (role === "company" && existingRes.rows[0].company_user_id !== req.user.id) {
      return res.status(403).json({ message: "You can only delete your own drives." });
    }

    await pool.query("DELETE FROM placement_drives WHERE id = $1", [driveId]);
    return res.json({ message: "Placement drive deleted." });
  } catch (error) {
    console.error("Delete drive error:", error.message);
    return res.status(500).json({ message: "Failed to delete placement drive." });
  }
};

/**
 * Evaluates all students against a drive's eligibility rules and required skills.
 */
export const getDriveCandidates = async (req, res) => {
  try {
    const driveId = Number(req.params.id);
    if (!Number.isInteger(driveId) || driveId <= 0) {
      return res.status(400).json({ message: "Invalid drive ID." });
    }

    const driveRes = await pool.query(
      "SELECT * FROM placement_drives WHERE id = $1",
      [driveId]
    );
    if (driveRes.rows.length === 0) {
      return res.status(404).json({ message: "Placement drive not found." });
    }

    const drive = driveRes.rows[0];
    const role = String(req.user.role || "").toLowerCase();
    if (role === "company" && drive.company_user_id !== req.user.id) {
      return res.status(403).json({ message: "Access denied for this drive." });
    }

    const studentsRes = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         sp.roll_no,
         sp.branch,
         sp.graduation_year,
         sp.tenth_percent,
         sp.twelfth_percent,
         sp.graduation_cgpa,
         sp.active_backlogs,
         r.id AS resume_id,
         r.file_name AS resume_file_name,
         COALESCE(ra.skills, '[]'::jsonb) AS skills,
         ra.analysis_status
       FROM users u
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN resumes r ON r.student_id = u.id AND r.is_active = TRUE
       LEFT JOIN resume_analyses ra ON ra.resume_id = r.id
       WHERE u.role = 'student'
       ORDER BY u.full_name ASC`
    );

    const eligibleOnly = req.query.eligible_only === "true";

    const evaluated = studentsRes.rows
      .map((student) => {
        const evaluation = evaluateStudentForDrive(student, drive);
        return {
          ...student,
          ...evaluation,
        };
      })
      .sort((a, b) => {
        if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
        return b.matchPercentage - a.matchPercentage;
      });

    const eligibleCount = evaluated.filter((c) => c.eligible).length;
    const candidates = eligibleOnly ? evaluated.filter((c) => c.eligible) : evaluated;

    return res.json({
      drive,
      summary: {
        totalStudents: evaluated.length,
        eligibleCount,
        notEligibleCount: evaluated.length - eligibleCount,
      },
      candidates,
    });
  } catch (error) {
    console.error("Get drive candidates error:", error.message);
    return res.status(500).json({ message: "Failed to evaluate drive candidates." });
  }
};
