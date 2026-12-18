import pool from "../config/db.js";

/**
 * Returns live dashboard counts for Placement Admin.
 */
export const getAdminOverview = async (req, res) => {
  try {
    const [
      studentsRes,
      companiesRes,
      resumesRes,
      analyzedRes,
      drivesRes,
      placedRes,
      appsRes,
    ] = await Promise.all([
      pool.query("SELECT COUNT(*)::int AS total FROM users WHERE role = 'student'"),
      pool.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE approval_status = 'pending')::int AS pending,
          COUNT(*) FILTER (WHERE approval_status = 'approved')::int AS approved
        FROM users
        WHERE role = 'company'
      `),
      pool.query("SELECT COUNT(*)::int AS total FROM resumes WHERE is_active = TRUE"),
      pool.query("SELECT COUNT(*)::int AS total FROM resume_analyses WHERE analysis_status = 'completed'"),
      pool.query("SELECT COUNT(*)::int AS total FROM placement_drives WHERE status = 'open'"),
      pool.query("SELECT COUNT(DISTINCT student_id)::int AS placed FROM applications WHERE status = 'selected'"),
      pool.query("SELECT COUNT(*)::int AS total FROM applications"),
    ]);

    return res.json({
      totalStudents: studentsRes.rows[0]?.total ?? 0,
      totalCompanies: companiesRes.rows[0]?.total ?? 0,
      pendingCompanies: companiesRes.rows[0]?.pending ?? 0,
      approvedCompanies: companiesRes.rows[0]?.approved ?? 0,
      uploadedResumes: resumesRes.rows[0]?.total ?? 0,
      analyzedResumes: analyzedRes.rows[0]?.total ?? 0,
      openDrives: drivesRes.rows[0]?.total ?? 0,
      placedStudents: placedRes.rows[0]?.placed ?? 0,
      totalApplications: appsRes.rows[0]?.total ?? 0,
    });
  } catch (error) {
    console.error("Admin overview error:", error.message);
    return res.status(500).json({ message: "Failed to load admin overview." });
  }
};

/**
 * Lists all registered companies with profile info and approval status.
 */
export const listCompanies = async (req, res) => {
  try {
    const statusFilter = req.query.status?.trim().toLowerCase();
    const allowedStatuses = ["pending", "approved", "rejected"];

    const params = [];
    let whereClause = "WHERE u.role = 'company'";

    if (statusFilter && allowedStatuses.includes(statusFilter)) {
      params.push(statusFilter);
      whereClause += ` AND u.approval_status = $${params.length}`;
    }

    const result = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.approval_status,
         u.created_at,
         cp.company_name,
         cp.industry,
         cp.website,
         cp.hr_contact,
         cp.description
       FROM users u
       LEFT JOIN company_profiles cp ON cp.user_id = u.id
       ${whereClause}
       ORDER BY
         CASE u.approval_status
           WHEN 'pending' THEN 0
           WHEN 'approved' THEN 1
           ELSE 2
         END,
         u.created_at DESC`,
      params
    );

    return res.json({ companies: result.rows });
  } catch (error) {
    console.error("List companies error:", error.message);
    return res.status(500).json({ message: "Failed to fetch companies." });
  }
};

/**
 * Approves or rejects a company account.
 */
export const updateCompanyApproval = async (req, res) => {
  try {
    const companyId = Number(req.params.id);
    const status = String(req.body?.approval_status || "").trim().toLowerCase();

    if (!Number.isInteger(companyId) || companyId <= 0) {
      return res.status(400).json({ message: "Invalid company ID." });
    }

    if (!["approved", "rejected", "pending"].includes(status)) {
      return res.status(400).json({
        message: "approval_status must be 'approved', 'rejected', or 'pending'.",
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET approval_status = $1
       WHERE id = $2 AND role = 'company'
       RETURNING id, full_name, email, role, approval_status`,
      [status, companyId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Company account not found." });
    }

    return res.json({
      message: `Company account ${status}.`,
      company: result.rows[0],
    });
  } catch (error) {
    console.error("Update company approval error:", error.message);
    return res.status(500).json({ message: "Failed to update company approval status." });
  }
};

/**
 * Lists all registered students with academic profiles and active resume info.
 */
export const listStudents = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.created_at,
         sp.roll_no,
         sp.branch,
         sp.graduation_year,
         sp.tenth_percent,
         sp.twelfth_percent,
         sp.graduation_cgpa,
         sp.active_backlogs,
         sp.phone,
         r.id AS resume_id,
         r.file_name AS resume_file_name,
         r.file_type AS resume_file_type,
         r.file_size AS resume_file_size,
         r.uploaded_at AS resume_uploaded_at,
         COALESCE(ra.skills, '[]'::jsonb) AS skills,
         COALESCE(ra.skill_categories, '{}'::jsonb) AS skill_categories,
         COALESCE(ra.education, '[]'::jsonb) AS education,
         COALESCE(ra.projects, '[]'::jsonb) AS projects,
         COALESCE(ra.experience, '[]'::jsonb) AS experience,
         COALESCE(ra.certifications, '[]'::jsonb) AS certifications,
         COALESCE(ra.skill_count, 0) AS skill_count,
         ra.analysis_status,
         ra.analyzed_at
       FROM users u
       LEFT JOIN student_profiles sp ON sp.user_id = u.id
       LEFT JOIN resumes r ON r.student_id = u.id AND r.is_active = TRUE
       LEFT JOIN resume_analyses ra ON ra.resume_id = r.id
       WHERE u.role = 'student'
       ORDER BY u.created_at DESC`
    );

    return res.json({ students: result.rows });
  } catch (error) {
    console.error("List students error:", error.message);
    return res.status(500).json({ message: "Failed to fetch students." });
  }
};
