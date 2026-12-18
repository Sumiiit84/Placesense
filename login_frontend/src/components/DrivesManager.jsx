import { useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  MapPin,
  Plus,
  Trash2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { apiFetch, downloadAuthorizedFile } from "../api.js";

const emptyDriveForm = {
  company_user_id: "",
  company_name: "",
  role_title: "",
  package_lpa: "",
  location: "",
  job_description: "",
  min_cgpa: "6.5",
  min_tenth_percent: "0",
  min_twelfth_percent: "0",
  max_backlogs: "0",
  allowed_branches: "",
  allowed_graduation_years: "",
  required_skills: "",
  application_deadline: "",
  status: "open",
};

export default function DrivesManager({
  role,
  approvedCompanies = [],
  isCompanyApproved = true,
  defaultCompanyName = "",
  onDrivesChanged,
}) {
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    ...emptyDriveForm,
    company_name: defaultCompanyName,
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [candidatesModal, setCandidatesModal] = useState(null);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [eligibleOnlyFilter, setEligibleOnlyFilter] = useState(false);

  const [applicantsModal, setApplicantsModal] = useState(null);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [applicantStatusFilter, setApplicantStatusFilter] = useState("all");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionCategory, setRejectionCategory] = useState("Technical Skills Gap");
  const [rejectionReason, setRejectionReason] = useState("");
  const [updatingAppId, setUpdatingAppId] = useState(null);

  async function loadDrives() {
    setLoading(true);
    try {
      const data = await apiFetch("/api/drives");
      setDrives(data.drives || []);
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDrives();
  }, []);

  function openCreateForm() {
    setEditingId(null);
    setForm({
      ...emptyDriveForm,
      company_name: role === "company" ? defaultCompanyName : "",
    });
    setShowForm(true);
    setFeedback(null);
  }

  function openEditForm(drive) {
    setEditingId(drive.id);
    setForm({
      company_user_id: drive.company_user_id ? String(drive.company_user_id) : "",
      company_name: drive.company_name || "",
      role_title: drive.role_title || "",
      package_lpa: drive.package_lpa || "",
      location: drive.location || "",
      job_description: drive.job_description || "",
      min_cgpa: String(drive.min_cgpa ?? "0"),
      min_tenth_percent: String(drive.min_tenth_percent ?? "0"),
      min_twelfth_percent: String(drive.min_twelfth_percent ?? "0"),
      max_backlogs: String(drive.max_backlogs ?? "0"),
      allowed_branches: (drive.allowed_branches || []).join(", "),
      allowed_graduation_years: (drive.allowed_graduation_years || []).join(", "),
      required_skills: (drive.required_skills || []).join(", "),
      application_deadline: drive.application_deadline
        ? String(drive.application_deadline).slice(0, 10)
        : "",
      status: drive.status || "open",
    });
    setShowForm(true);
    setFeedback(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const payload = {
        ...form,
        company_user_id: form.company_user_id ? Number(form.company_user_id) : undefined,
      };

      const data = editingId
        ? await apiFetch(`/api/drives/${editingId}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : await apiFetch("/api/drives", {
            method: "POST",
            body: JSON.stringify(payload),
          });

      setFeedback({ type: "success", text: data.message });
      setShowForm(false);
      setEditingId(null);
      await loadDrives();
      onDrivesChanged?.();
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(drive) {
    const nextStatus = drive.status === "open" ? "closed" : "open";
    try {
      const data = await apiFetch(`/api/drives/${drive.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setFeedback({ type: "success", text: data.message });
      await loadDrives();
      onDrivesChanged?.();
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
    }
  }

  async function handleDelete(driveId) {
    try {
      const data = await apiFetch(`/api/drives/${driveId}`, {
        method: "DELETE",
      });
      setFeedback({ type: "success", text: data.message });
      await loadDrives();
      onDrivesChanged?.();
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
    }
  }

  async function handleViewCandidates(drive) {
    setLoadingCandidates(true);
    setEligibleOnlyFilter(false);
    setCandidatesModal({ drive, candidates: [], summary: null });

    try {
      const data = await apiFetch(`/api/drives/${drive.id}/candidates`);
      setCandidatesModal(data);
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
      setCandidatesModal(null);
    } finally {
      setLoadingCandidates(false);
    }
  }

  async function handleViewApplicants(drive) {
    setLoadingApplicants(true);
    setApplicantStatusFilter("all");
    setRejectTarget(null);
    setApplicantsModal({ drive, applications: [] });

    try {
      const data = await apiFetch(`/api/applications/drive/${drive.id}`);
      setApplicantsModal(data);
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
      setApplicantsModal(null);
    } finally {
      setLoadingApplicants(false);
    }
  }

  async function handleStatusUpdate(applicationId, status, extraPayload = {}) {
    setUpdatingAppId(applicationId);
    try {
      const data = await apiFetch(`/api/applications/${applicationId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, ...extraPayload }),
      });

      setApplicantsModal((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          applications: prev.applications.map((app) =>
            app.id === applicationId ? { ...app, ...data.application } : app
          ),
        };
      });

      setFeedback({ type: "success", text: data.message });
      setRejectTarget(null);
      setRejectionReason("");
      onDrivesChanged?.();
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
    } finally {
      setUpdatingAppId(null);
    }
  }

  async function handleDownloadApplicantResume(app) {
    if (!app.resume_id) return;
    try {
      await downloadAuthorizedFile(
        `/api/resumes/download/${app.resume_id}`,
        app.resume_file_name || "resume"
      );
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
    }
  }

  if (role === "company" && !isCompanyApproved) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <BriefcaseBusiness className="text-indigo-600" size={28} />
        <h3 className="mt-4 text-lg font-bold text-slate-900">
          Placement Drives Locked
        </h3>
        <p className="mt-2 text-sm text-slate-500">
          Creating drives and evaluating candidates will unlock as soon as the
          Placement Admin approves your company account.
        </p>
      </div>
    );
  }

  const displayedCandidates = (candidatesModal?.candidates || []).filter((c) =>
    eligibleOnlyFilter ? c.eligible : true
  );

  const displayedApplicants = (applicantsModal?.applications || []).filter((a) =>
    applicantStatusFilter === "all" ? true : a.status === applicantStatusFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Placement Drives & Eligibility Rules
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Define CGPA, backlog, branch rules, and required skills to evaluate students automatically.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus size={18} />
          Create Drive
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border p-4 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)}>
            <X size={16} />
          </button>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">
              {editingId ? "Edit Placement Drive" : "Create New Placement Drive"}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {role === "admin" && approvedCompanies.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Link Approved Company (Optional)
                </label>
                <select
                  value={form.company_user_id}
                  onChange={(e) => {
                    const selected = approvedCompanies.find(
                      (c) => String(c.id) === e.target.value
                    );
                    setForm((prev) => ({
                      ...prev,
                      company_user_id: e.target.value,
                      company_name:
                        selected?.company_name || selected?.full_name || prev.company_name,
                    }));
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                >
                  <option value="">-- Custom / External Company --</option>
                  {approvedCompanies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.company_name || c.full_name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Company Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Infosys, TCS, TechCorp"
                value={form.company_name}
                onChange={(e) =>
                  setForm((p) => ({ ...p, company_name: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Job Role *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Software Developer"
                value={form.role_title}
                onChange={(e) =>
                  setForm((p) => ({ ...p, role_title: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Package (CTC)
              </label>
              <input
                type="text"
                placeholder="e.g. 6.5 LPA"
                value={form.package_lpa}
                onChange={(e) =>
                  setForm((p) => ({ ...p, package_lpa: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Location
              </label>
              <input
                type="text"
                placeholder="e.g. Pune / Hybrid"
                value={form.location}
                onChange={(e) =>
                  setForm((p) => ({ ...p, location: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Last Date to Apply
              </label>
              <input
                type="date"
                value={form.application_deadline}
                onChange={(e) =>
                  setForm((p) => ({ ...p, application_deadline: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Minimum CGPA
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={form.min_cgpa}
                onChange={(e) =>
                  setForm((p) => ({ ...p, min_cgpa: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Maximum Active Backlogs
              </label>
              <input
                type="number"
                min="0"
                max="50"
                value={form.max_backlogs}
                onChange={(e) =>
                  setForm((p) => ({ ...p, max_backlogs: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Min 10th % (0 = any)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={form.min_tenth_percent}
                onChange={(e) =>
                  setForm((p) => ({ ...p, min_tenth_percent: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Min 12th % (0 = any)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={form.min_twelfth_percent}
                onChange={(e) =>
                  setForm((p) => ({ ...p, min_twelfth_percent: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Allowed Branches (comma-separated)
              </label>
              <input
                type="text"
                placeholder="MCA, CSE, IT (empty = all)"
                value={form.allowed_branches}
                onChange={(e) =>
                  setForm((p) => ({ ...p, allowed_branches: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Allowed Passing Years (optional)
              </label>
              <input
                type="text"
                placeholder="2027, 2028 (empty = all)"
                value={form.allowed_graduation_years}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    allowed_graduation_years: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Required Skills (comma-separated)
              </label>
              <input
                type="text"
                placeholder="Python, React, PostgreSQL, Docker, REST API"
                value={form.required_skills}
                onChange={(e) =>
                  setForm((p) => ({ ...p, required_skills: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Job Description
              </label>
              <textarea
                rows={3}
                placeholder="Responsibilities, selection rounds, bond/notes..."
                value={form.job_description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, job_description: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : editingId ? "Update Drive" : "Publish Drive"}
            </button>
          </div>
        </form>
      )}

      {/* DRIVES LIST */}
      <div className="space-y-4">
        {loading ? (
          <div className="rounded-2xl border bg-white p-8 text-center text-sm text-slate-500">
            Loading placement drives...
          </div>
        ) : drives.length === 0 ? (
          <div className="rounded-2xl border bg-white p-8 text-center text-sm text-slate-400">
            No placement drives created yet. Click <strong>Create Drive</strong> to add one.
          </div>
        ) : (
          drives.map((drive) => (
            <div
              key={drive.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">
                      {drive.role_title}
                    </h3>
                    <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {drive.company_name}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        drive.status === "open"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {drive.status}
                    </span>
                  </div>

                  <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    {drive.package_lpa && <span>CTC: {drive.package_lpa}</span>}
                    {drive.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} /> {drive.location}
                      </span>
                    )}
                    {drive.application_deadline && (
                      <span>
                        Deadline: {String(drive.application_deadline).slice(0, 10)}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleViewApplicants(drive)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <ClipboardCheck size={14} />
                    Applicants
                  </button>
                  <button
                    onClick={() => handleViewCandidates(drive)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Users size={14} />
                    Evaluate Students
                  </button>
                  <button
                    onClick={() => openEditForm(drive)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 size={14} />
                    Edit
                  </button>
                  <button
                    onClick={() => handleToggleStatus(drive)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {drive.status === "open" ? "Close" : "Reopen"}
                  </button>
                  <button
                    onClick={() => handleDelete(drive.id)}
                    className="rounded-xl bg-red-50 p-2 text-red-600 hover:bg-red-100"
                    title="Delete drive"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                  Min CGPA: {drive.min_cgpa}
                </span>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                  Max Backlogs: {drive.max_backlogs}
                </span>
                {(drive.allowed_branches || []).length > 0 && (
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
                    Branches: {drive.allowed_branches.join(", ")}
                  </span>
                )}
              </div>

              {(drive.required_skills || []).length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-500">
                    Required Skills:
                  </span>
                  {drive.required_skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-purple-50 px-2.5 py-1 text-xs font-medium text-purple-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* APPLICANTS & SHORTLISTING MODAL */}
      {applicantsModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Applicants — {applicantsModal.drive.company_name} (
                  {applicantsModal.drive.role_title})
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Shortlist, select, or record rejection feedback for applicants.
                </p>
              </div>
              <button
                onClick={() => setApplicantsModal(null)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {["all", "applied", "shortlisted", "selected", "rejected"].map(
                (status) => (
                  <button
                    key={status}
                    onClick={() => setApplicantStatusFilter(status)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                      applicantStatusFilter === status
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {status}
                  </button>
                )
              )}
            </div>

            {rejectTarget && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-red-800">
                    Rejecting {rejectTarget.full_name} — Record Feedback
                  </h4>
                  <button
                    onClick={() => setRejectTarget(null)}
                    className="text-red-600"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-red-800">
                      Weak Area Category
                    </label>
                    <select
                      value={rejectionCategory}
                      onChange={(e) => setRejectionCategory(e.target.value)}
                      className="w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-xs outline-none"
                    >
                      <option>Technical Skills Gap</option>
                      <option>Aptitude / Coding Round</option>
                      <option>Communication / HR</option>
                      <option>Project Depth</option>
                      <option>Academic Criteria</option>
                      <option>Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-red-800">
                      Specific Feedback for Student *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Needs stronger SQL joins & React state management"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      className="w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    disabled={updatingAppId === rejectTarget.id}
                    onClick={() =>
                      handleStatusUpdate(rejectTarget.id, "rejected", {
                        rejection_category: rejectionCategory,
                        rejection_reason: rejectionReason,
                      })
                    }
                    className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    Confirm Rejection & Save Feedback
                  </button>
                </div>
              </div>
            )}

            {loadingApplicants ? (
              <p className="py-10 text-center text-sm text-slate-500">
                Loading applicants...
              </p>
            ) : displayedApplicants.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-400">
                No applicants in this status yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {displayedApplicants.map((app) => (
                  <div
                    key={app.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {app.full_name}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                              app.status === "selected"
                                ? "bg-emerald-50 text-emerald-700"
                                : app.status === "shortlisted"
                                ? "bg-indigo-50 text-indigo-700"
                                : app.status === "rejected"
                                ? "bg-red-50 text-red-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {app.status}
                          </span>
                          <span className="text-xs font-semibold text-indigo-600">
                            {app.match_percentage}% match
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {app.email} · {app.branch || "—"} · CGPA{" "}
                          {app.graduation_cgpa ?? "—"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {app.resume_id && (
                          <button
                            onClick={() => handleDownloadApplicantResume(app)}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                          >
                            <Download size={13} />
                            Resume
                          </button>
                        )}
                        <button
                          disabled={updatingAppId === app.id}
                          onClick={() =>
                            handleStatusUpdate(app.id, "shortlisted")
                          }
                          className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
                        >
                          Shortlist
                        </button>
                        <button
                          disabled={updatingAppId === app.id}
                          onClick={() => handleStatusUpdate(app.id, "selected")}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          Select
                        </button>
                        <button
                          disabled={updatingAppId === app.id}
                          onClick={() => {
                            setRejectTarget(app);
                            setRejectionCategory(
                              app.rejection_category || "Technical Skills Gap"
                            );
                            setRejectionReason(app.rejection_reason || "");
                          }}
                          className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-60"
                        >
                          Reject
                        </button>
                      </div>
                    </div>

                    {app.status === "rejected" && app.rejection_reason && (
                      <p className="mt-2 rounded-lg bg-red-50/70 p-2.5 text-xs text-red-700">
                        <strong>{app.rejection_category}:</strong>{" "}
                        {app.rejection_reason}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CANDIDATES EVALUATION MODAL */}
      {candidatesModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  {candidatesModal.drive.company_name} —{" "}
                  {candidatesModal.drive.role_title}
                </h3>
                {candidatesModal.summary && (
                  <p className="mt-1 text-sm text-slate-500">
                    {candidatesModal.summary.eligibleCount} Eligible ·{" "}
                    {candidatesModal.summary.notEligibleCount} Not Eligible (out of{" "}
                    {candidatesModal.summary.totalStudents} students)
                  </p>
                )}
              </div>

              <button
                onClick={() => setCandidatesModal(null)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={eligibleOnlyFilter}
                  onChange={(e) => setEligibleOnlyFilter(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-600"
                />
                Show eligible students only
              </label>
            </div>

            {loadingCandidates ? (
              <p className="py-10 text-center text-sm text-slate-500">
                Evaluating student eligibility & skills...
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead>
                    <tr className="border-b bg-slate-50 text-slate-500">
                      <th className="p-3">Student</th>
                      <th className="p-3">CGPA / Branch</th>
                      <th className="p-3">Eligibility & Reason</th>
                      <th className="p-3">Skill Match</th>
                      <th className="p-3">Missing Skills</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedCandidates.map((c) => (
                      <tr key={c.id} className="border-b border-slate-100">
                        <td className="p-3">
                          <p className="font-semibold text-slate-800">
                            {c.full_name}
                          </p>
                          <p className="text-slate-400">{c.email}</p>
                        </td>
                        <td className="p-3 text-slate-600">
                          {c.graduation_cgpa ?? "—"} · {c.branch || "—"} ·{" "}
                          {c.active_backlogs ?? 0} BL
                        </td>
                        <td className="p-3">
                          {c.eligible ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
                              <CheckCircle2 size={13} /> Eligible
                            </span>
                          ) : (
                            <div>
                              <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 font-semibold text-red-600">
                                <XCircle size={13} /> Not Eligible
                              </span>
                              <ul className="mt-1 space-y-0.5 text-[11px] text-red-600">
                                {c.reasons.map((r, idx) => (
                                  <li key={idx}>• {r}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <strong className="text-indigo-600">
                              {c.matchPercentage}%
                            </strong>
                            <span className="text-slate-400">
                              ({c.matchedSkills.length}/
                              {c.matchedSkills.length + c.missingSkills.length})
                            </span>
                          </div>
                        </td>
                        <td className="p-3">
                          {c.missingSkills.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {c.missingSkills.map((s) => (
                                <span
                                  key={s}
                                  className="rounded bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-emerald-600">None</span>
                          )}
                        </td>
                      </tr>
                    ))}

                    {displayedCandidates.length === 0 && (
                      <tr>
                        <td colSpan="5" className="p-6 text-center text-slate-400">
                          No students match this filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
