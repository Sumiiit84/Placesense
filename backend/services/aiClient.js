import fs from "fs/promises";

const RAW_AI_URL = (process.env.AI_SERVICE_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
// Avoid Node.js on Windows resolving "localhost" to IPv6 ::1 when uvicorn listens on 127.0.0.1
const AI_SERVICE_URL = RAW_AI_URL.replace("://localhost", "://127.0.0.1");
const AI_TIMEOUT_MS = 15000;

/**
 * Sends a stored resume file to the Python FastAPI AI service for analysis.
 */
export async function analyzeResumeFile(filePath, originalName, mimeType) {
  const fileBuffer = await fs.readFile(filePath);
  const blob = new Blob([fileBuffer], {
    type: mimeType || "application/octet-stream",
  });

  const formData = new FormData();
  formData.append("file", blob, originalName);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const response = await fetch(`${AI_SERVICE_URL}/analyze-resume`, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.detail || data.message || `AI service error (${response.status})`);
    }

    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("AI resume analysis timed out.");
    }
    if (error.cause?.code === "ECONNREFUSED") {
      throw new Error(
        `AI service is not reachable at ${AI_SERVICE_URL}. Start the FastAPI server and click Re-analyze.`
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Upserts a completed AI resume analysis into PostgreSQL.
 */
export async function saveResumeAnalysis(db, { resumeId, studentId, analysis }) {
  const skills = Array.isArray(analysis.skills) ? analysis.skills : [];
  const skillCategories = analysis.skill_categories && typeof analysis.skill_categories === "object"
    ? analysis.skill_categories
    : {};
  const education = Array.isArray(analysis.education) ? analysis.education : [];
  const projects = Array.isArray(analysis.projects) ? analysis.projects : [];
  const experience = Array.isArray(analysis.experience) ? analysis.experience : [];
  const certifications = Array.isArray(analysis.certifications) ? analysis.certifications : [];

  const result = await db.query(
    `INSERT INTO resume_analyses (
       resume_id, student_id, extracted_text,
       skills, skill_categories, education, projects, experience, certifications,
       skill_count, analysis_status, error_message, analyzed_at
     )
     VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb, $10, 'completed', NULL, NOW())
     ON CONFLICT (resume_id)
     DO UPDATE SET
       extracted_text = EXCLUDED.extracted_text,
       skills = EXCLUDED.skills,
       skill_categories = EXCLUDED.skill_categories,
       education = EXCLUDED.education,
       projects = EXCLUDED.projects,
       experience = EXCLUDED.experience,
       certifications = EXCLUDED.certifications,
       skill_count = EXCLUDED.skill_count,
       analysis_status = 'completed',
       error_message = NULL,
       analyzed_at = NOW()
     RETURNING id, resume_id, student_id, skills, skill_categories, education, projects, experience, certifications, skill_count, analysis_status, error_message, analyzed_at`,
    [
      resumeId,
      studentId,
      analysis.extracted_text || "",
      JSON.stringify(skills),
      JSON.stringify(skillCategories),
      JSON.stringify(education),
      JSON.stringify(projects),
      JSON.stringify(experience),
      JSON.stringify(certifications),
      skills.length,
    ]
  );

  return result.rows[0];
}

/**
 * Records a failed AI analysis attempt without breaking the resume upload.
 */
export async function saveFailedResumeAnalysis(db, { resumeId, studentId, errorMessage }) {
  const result = await db.query(
    `INSERT INTO resume_analyses (
       resume_id, student_id, analysis_status, error_message, analyzed_at
     )
     VALUES ($1, $2, 'failed', $3, NOW())
     ON CONFLICT (resume_id)
     DO UPDATE SET
       analysis_status = 'failed',
       error_message = EXCLUDED.error_message,
       analyzed_at = NOW()
     RETURNING id, resume_id, student_id, skills, skill_categories, education, projects, experience, certifications, skill_count, analysis_status, error_message, analyzed_at`,
    [resumeId, studentId, String(errorMessage || "AI analysis unavailable")]
  );

  return result.rows[0];
}
