import pool from "../config/db.js";
import {
  evaluateSkillMatch,
  evaluateStudentForDrive,
} from "../services/eligibilityService.js";

const ALLOWED_STATUSES = ["applied", "shortlisted", "selected", "rejected"];

function csvEscape(value) {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Allows an eligible student to apply to an open placement drive.
 */
export const applyToDrive = async (req, res) => {
  try {
    const driveId = Number(req.body?.drive_id);
    if (!Number.isInteger(driveId) || driveId <= 0) {
      return res.status(400).json({ message: "Valid drive_id is required." });
    }

    const driveRes = await pool.query(
      `SELECT *,
         (application_deadline IS NOT NULL AND application_deadline < CURRENT_DATE) AS deadline_passed
       FROM placement_drives
       WHERE id = $1`,
      [driveId]
    );

    if (driveRes.rows.length === 0) {
      return res.status(404).json({ message: "Placement drive not found." });
    }

    const drive = driveRes.rows[0];
    if (drive.status !== "open") {
      return res.status(400).json({ message: "This placement drive is closed." });
    }
    if (drive.deadline_passed) {
      return res.status(400).json({
        message: "The application deadline for this drive has passed.",
      });
    }

    const studentRes = await pool.query(
      `SELECT
         u.id,
         sp.branch,
         sp.graduation_year,
         sp.tenth_percent,
         sp.twelfth_percent,
         sp.graduation_cgpa,
         sp.active_backlogs,
         COALESCE(ra.skills, '[]'::jsonb) AS skills
       FROM users u
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN resumes r ON r.student_id = u.id AND r.is_active = TRUE
       LEFT JOIN resume_analyses ra ON ra.resume_id = r.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    const student = studentRes.rows[0] || { skills: [] };
    const evaluation = evaluateStudentForDrive(student, drive);

    if (!evaluation.eligible) {
      return res.status(403).json({
        message: "You do not meet the eligibility criteria for this drive.",
        reasons: evaluation.reasons,
      });
    }

    const insertRes = await pool.query(
      `INSERT INTO applications (drive_id, student_id, status, match_percentage)
       VALUES ($1, $2, 'applied', $3)
       RETURNING *`,
      [driveId, req.user.id, evaluation.matchPercentage]
    );

    return res.status(201).json({
      message: `Applied to ${drive.company_name} (${drive.role_title})!`,
      application: insertRes.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "You have already applied to this placement drive.",
      });
    }
    console.error("Apply to drive error:", error.message);
    return res.status(500).json({ message: "Failed to submit application." });
  }
};

/**
 * Returns the logged-in student's applications with drive info and rejection feedback.
 */
export const getMyApplications = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         a.id,
         a.drive_id,
         a.status,
         a.match_percentage,
         a.rejection_category,
         a.rejection_reason,
         a.applied_at,
         a.updated_at,
         d.company_name,
         d.role_title,
         d.package_lpa,
         d.location,
         d.application_deadline,
         d.status AS drive_status
       FROM applications a
       JOIN placement_drives d ON d.id = a.drive_id
       WHERE a.student_id = $1
       ORDER BY a.applied_at DESC`,
      [req.user.id]
    );

    return res.json({ applications: result.rows });
  } catch (error) {
    console.error("Get my applications error:", error.message);
    return res.status(500).json({ message: "Failed to load your applications." });
  }
};

/**
 * Lists all student applicants for a specific drive (Admin or owning approved Company).
 */
export const getDriveApplications = async (req, res) => {
  try {
    const driveId = Number(req.params.driveId);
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

    const statusFilter = req.query.status?.trim().toLowerCase();
    const params = [driveId];
    let statusClause = "";

    if (statusFilter && ALLOWED_STATUSES.includes(statusFilter)) {
      params.push(statusFilter);
      statusClause = ` AND a.status = $${params.length}`;
    }

    const appsRes = await pool.query(
      `SELECT
         a.id,
         a.drive_id,
         a.student_id,
         a.status,
         a.match_percentage,
         a.rejection_category,
         a.rejection_reason,
         a.applied_at,
         a.updated_at,
         u.full_name,
         u.email,
         sp.roll_no,
         sp.branch,
         sp.graduation_year,
         sp.graduation_cgpa,
         sp.active_backlogs,
         r.id AS resume_id,
         r.file_name AS resume_file_name,
         COALESCE(ra.skills, '[]'::jsonb) AS skills
       FROM applications a
       JOIN users u ON u.id = a.student_id
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN resumes r ON r.student_id = u.id AND r.is_active = TRUE
       LEFT JOIN resume_analyses ra ON ra.resume_id = r.id
       WHERE a.drive_id = $1 ${statusClause}
       ORDER BY a.match_percentage DESC, a.applied_at ASC`,
      params
    );

    return res.json({
      drive,
      applications: appsRes.rows,
    });
  } catch (error) {
    console.error("Get drive applications error:", error.message);
    return res.status(500).json({ message: "Failed to load applicants." });
  }
};

/**
 * Updates an application's status (shortlist / select / reject with feedback).
 */
export const updateApplicationStatus = async (req, res) => {
  try {
    const applicationId = Number(req.params.id);
    if (!Number.isInteger(applicationId) || applicationId <= 0) {
      return res.status(400).json({ message: "Invalid application ID." });
    }

    const status = String(req.body?.status || "").trim().toLowerCase();
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Status must be one of: ${ALLOWED_STATUSES.join(", ")}.`,
      });
    }

    const appRes = await pool.query(
      `SELECT a.*, d.company_user_id
       FROM applications a
       JOIN placement_drives d ON d.id = a.drive_id
       WHERE a.id = $1`,
      [applicationId]
    );

    if (appRes.rows.length === 0) {
      return res.status(404).json({ message: "Application not found." });
    }

    const existing = appRes.rows[0];
    const role = String(req.user.role || "").toLowerCase();
    if (role === "company" && existing.company_user_id !== req.user.id) {
      return res.status(403).json({ message: "Access denied for this application." });
    }

    let rejectionCategory = null;
    let rejectionReason = null;

    if (status === "rejected") {
      rejectionCategory =
        typeof req.body?.rejection_category === "string" &&
        req.body.rejection_category.trim()
          ? req.body.rejection_category.trim()
          : "Other";
      rejectionReason =
        typeof req.body?.rejection_reason === "string"
          ? req.body.rejection_reason.trim()
          : "";

      if (!rejectionReason) {
        return res.status(400).json({
          message: "Please provide a rejection reason so the student receives feedback.",
        });
      }
    }

    const updatedRes = await pool.query(
      `UPDATE applications
       SET
         status = $1,
         rejection_category = $2,
         rejection_reason = $3,
         reviewed_by = $4,
         updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [status, rejectionCategory, rejectionReason, req.user.id, applicationId]
    );

    return res.json({
      message: `Application marked as ${status}.`,
      application: updatedRes.rows[0],
    });
  } catch (error) {
    console.error("Update application status error:", error.message);
    return res.status(500).json({ message: "Failed to update application status." });
  }
};

/**
 * Computes placement analytics, common rejection weak areas, and top skill gaps (Admin).
 */
export const getPlacementAnalytics = async (req, res) => {
  try {
    const [
      studentsCountRes,
      placedCountRes,
      funnelRes,
      weakAreasRes,
      recentRejectionsRes,
      drivesRes,
      studentSkillsRes,
      driveStatsRes,
    ] = await Promise.all([
      pool.query("SELECT COUNT(*)::int AS total FROM users WHERE role = 'student'"),
      pool.query(
        "SELECT COUNT(DISTINCT student_id)::int AS placed FROM applications WHERE status = 'selected'"
      ),
      pool.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'applied')::int AS applied,
          COUNT(*) FILTER (WHERE status = 'shortlisted')::int AS shortlisted,
          COUNT(*) FILTER (WHERE status = 'selected')::int AS selected,
          COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected
        FROM applications
      `),
      pool.query(`
        SELECT
          COALESCE(NULLIF(TRIM(rejection_category), ''), 'Other') AS category,
          COUNT(*)::int AS count
        FROM applications
        WHERE status = 'rejected'
        GROUP BY category
        ORDER BY count DESC
      `),
      pool.query(`
        SELECT
          a.id,
          a.rejection_category,
          a.rejection_reason,
          d.company_name,
          d.role_title,
          u.full_name AS student_name,
          a.updated_at
        FROM applications a
        JOIN placement_drives d ON d.id = a.drive_id
        JOIN users u ON u.id = a.student_id
        WHERE a.status = 'rejected'
        ORDER BY a.updated_at DESC
        LIMIT 8
      `),
      pool.query("SELECT id, required_skills FROM placement_drives WHERE status = 'open'"),
      pool.query(`
        SELECT
          u.id,
          COALESCE(ra.skills, '[]'::jsonb) AS skills
        FROM users u
        LEFT JOIN resumes r ON r.student_id = u.id AND r.is_active = TRUE
        LEFT JOIN resume_analyses ra ON ra.resume_id = r.id
        WHERE u.role = 'student'
      `),
      pool.query(`
        SELECT
          d.id,
          d.company_name,
          d.role_title,
          d.status,
          COUNT(a.id)::int AS total_applications,
          COUNT(a.id) FILTER (WHERE a.status = 'shortlisted')::int AS shortlisted,
          COUNT(a.id) FILTER (WHERE a.status = 'selected')::int AS selected,
          COUNT(a.id) FILTER (WHERE a.status = 'rejected')::int AS rejected
        FROM placement_drives d
        LEFT JOIN applications a ON a.drive_id = d.id
        GROUP BY d.id
        ORDER BY total_applications DESC, d.created_at DESC
      `),
    ]);

    const totalStudents = studentsCountRes.rows[0]?.total ?? 0;
    const placedStudents = placedCountRes.rows[0]?.placed ?? 0;
    const placementRate = totalStudents
      ? Math.round((placedStudents / totalStudents) * 1000) / 10
      : 0;

    // Aggregate most common missing skills across open drives vs students
    const missingSkillCounts = new Map();
    for (const drive of drivesRes.rows) {
      const reqSkills = drive.required_skills || [];
      if (reqSkills.length === 0) continue;

      for (const student of studentSkillsRes.rows) {
        const { missingSkills } = evaluateSkillMatch(student.skills || [], reqSkills);
        for (const skill of missingSkills) {
          missingSkillCounts.set(skill, (missingSkillCounts.get(skill) || 0) + 1);
        }
      }
    }

    const topMissingSkills = Array.from(missingSkillCounts.entries())
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    return res.json({
      totalStudents,
      placedStudents,
      placementRate,
      funnel: funnelRes.rows[0] || {
        total: 0,
        applied: 0,
        shortlisted: 0,
        selected: 0,
        rejected: 0,
      },
      weakAreas: weakAreasRes.rows,
      recentRejections: recentRejectionsRes.rows,
      topMissingSkills,
      driveStats: driveStatsRes.rows,
    });
  } catch (error) {
    console.error("Get placement analytics error:", error.message);
    return res.status(500).json({ message: "Failed to load placement analytics." });
  }
};

/**
 * Exports filtered placement applications as a downloadable CSV report (Admin).
 */
export const exportApplicationsCsv = async (req, res) => {
  try {
    const driveId = req.query.drive_id ? Number(req.query.drive_id) : null;
    const statusFilter = req.query.status?.trim().toLowerCase();

    const params = [];
    const conditions = [];

    if (driveId && Number.isInteger(driveId) && driveId > 0) {
      params.push(driveId);
      conditions.push(`a.drive_id = $${params.length}`);
    }

    if (statusFilter && ALLOWED_STATUSES.includes(statusFilter)) {
      params.push(statusFilter);
      conditions.push(`a.status = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await pool.query(
      `SELECT
         u.full_name,
         u.email,
         sp.roll_no,
         sp.branch,
         sp.graduation_year,
         sp.graduation_cgpa,
         sp.active_backlogs,
         d.company_name,
         d.role_title,
         d.package_lpa,
         a.status,
         a.match_percentage,
         a.rejection_category,
         a.rejection_reason,
         a.applied_at
       FROM applications a
       JOIN users u ON u.id = a.student_id
       JOIN placement_drives d ON d.id = a.drive_id
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       ${whereClause}
       ORDER BY d.company_name ASC, a.status ASC, u.full_name ASC`,
      params
    );

    const headers = [
      "Student Name",
      "Email",
      "Roll No",
      "Branch",
      "Passing Year",
      "CGPA",
      "Active Backlogs",
      "Company",
      "Role",
      "Package",
      "Application Status",
      "Skill Match %",
      "Rejection Category",
      "Rejection Feedback",
      "Applied Date",
    ];

    const lines = [headers.map(csvEscape).join(",")];
    for (const row of result.rows) {
      lines.push(
        [
          row.full_name,
          row.email,
          row.roll_no || "",
          row.branch || "",
          row.graduation_year || "",
          row.graduation_cgpa ?? "",
          row.active_backlogs ?? 0,
          row.company_name,
          row.role_title,
          row.package_lpa || "",
          row.status,
          `${row.match_percentage ?? 0}%`,
          row.rejection_category || "",
          row.rejection_reason || "",
          row.applied_at ? new Date(row.applied_at).toISOString().slice(0, 10) : "",
        ]
          .map(csvEscape)
          .join(",")
      );
    }

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="placesense_applications_report.csv"'
    );
    return res.send(lines.join("\r\n"));
  } catch (error) {
    console.error("Export applications CSV error:", error.message);
    return res.status(500).json({ message: "Failed to export CSV report." });
  }
};
