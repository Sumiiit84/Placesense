import pool from "../config/db.js";

/**
 * Returns the logged-in company's account status and company profile.
 */
export const getCompanyProfile = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.role,
         u.approval_status,
         cp.company_name,
         cp.industry,
         cp.website,
         cp.hr_contact,
         cp.description,
         cp.updated_at
       FROM users u
       LEFT JOIN company_profiles cp ON cp.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    return res.json({ company: result.rows[0] || null });
  } catch (error) {
    console.error("Get company profile error:", error.message);
    return res.status(500).json({ message: "Failed to load company profile." });
  }
};

/**
 * Updates the logged-in company's profile details (available while pending or approved).
 */
export const updateCompanyProfile = async (req, res) => {
  try {
    const {
      company_name,
      industry,
      website,
      hr_contact,
      description,
    } = req.body || {};

    const resolvedName =
      typeof company_name === "string" && company_name.trim()
        ? company_name.trim()
        : req.user.full_name;

    const result = await pool.query(
      `INSERT INTO company_profiles (
         user_id, company_name, industry, website, hr_contact, description, updated_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT (user_id)
       DO UPDATE SET
         company_name = EXCLUDED.company_name,
         industry = EXCLUDED.industry,
         website = EXCLUDED.website,
         hr_contact = EXCLUDED.hr_contact,
         description = EXCLUDED.description,
         updated_at = NOW()
       RETURNING *`,
      [
        req.user.id,
        resolvedName,
        typeof industry === "string" ? industry.trim() || null : null,
        typeof website === "string" ? website.trim() || null : null,
        typeof hr_contact === "string" ? hr_contact.trim() || null : null,
        typeof description === "string" ? description.trim() || null : null,
      ]
    );

    return res.json({
      message: "Company profile updated successfully!",
      profile: result.rows[0],
    });
  } catch (error) {
    console.error("Update company profile error:", error.message);
    return res.status(500).json({ message: "Failed to update company profile." });
  }
};
