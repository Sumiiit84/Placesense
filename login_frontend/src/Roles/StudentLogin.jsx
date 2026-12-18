import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  GraduationCap,
  LogOut,
  UserCircle,
  Bell,
  FileText,
  Upload,
  BriefcaseBusiness,
  BrainCircuit,
  TrendingUp,
  CheckCircle,
  Download,
  Save,
  Sparkles,
  RefreshCw,
  FolderGit2,
  Award,
  X,
  CheckCircle2,
  XCircle,
  BookOpen,
  MapPin,
  Send,
  MessageSquareWarning,
} from "lucide-react";
import {
  apiFetch,
  clearStoredAuth,
  downloadAuthorizedFile,
  getAuthToken,
  getDashboardPathForRole,
  getStoredUser,
} from "../api.js";

const emptyAcademicProfile = {
  roll_no: "",
  branch: "MCA",
  graduation_year: "",
  tenth_percent: "",
  twelfth_percent: "",
  graduation_cgpa: "",
  active_backlogs: "0",
  phone: "",
};

export default function Student() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [user, setUser] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const [academicForm, setAcademicForm] = useState(emptyAcademicProfile);
  const [profileLoading, setProfileLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState(null);

  const [activeResume, setActiveResume] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [analyzingResume, setAnalyzingResume] = useState(false);
  const [resumeMessage, setResumeMessage] = useState(null);

  const [drives, setDrives] = useState([]);
  const [drivesLoading, setDrivesLoading] = useState(true);
  const [eligibleDrivesOnly, setEligibleDrivesOnly] = useState(false);
  const [expandedTopicsDriveId, setExpandedTopicsDriveId] = useState(null);
  const [applications, setApplications] = useState([]);
  const [applyingDriveId, setApplyingDriveId] = useState(null);
  const [driveActionMessage, setDriveActionMessage] = useState(null);

  const [notifications] = useState([
    {
      id: 1,
      title: "AI Resume Analysis Ready",
      message: "Upload your PDF or DOCX resume to extract skills, projects, and education.",
      time: "Today",
      unread: true,
    },
    {
      id: 2,
      title: "Complete Academic Profile",
      message: "Save your CGPA, 10th/12th marks, and branch for eligibility checks.",
      time: "Today",
      unread: true,
    },
  ]);

  useEffect(() => {
    const token = getAuthToken();
    const stored = getStoredUser();

    if (!token || !stored) {
      navigate("/login", { replace: true });
      return;
    }

    if (stored.role?.toLowerCase() !== "student") {
      navigate(getDashboardPathForRole(stored.role), { replace: true });
      return;
    }

    setUser(stored);

    async function loadProfile() {
      try {
        const data = await apiFetch("/api/student/profile");
        if (data.profile) {
          const p = data.profile;
          setAcademicForm({
            roll_no: p.roll_no ?? "",
            branch: p.branch ?? "MCA",
            graduation_year: p.graduation_year ?? "",
            tenth_percent: p.tenth_percent ?? "",
            twelfth_percent: p.twelfth_percent ?? "",
            graduation_cgpa: p.graduation_cgpa ?? "",
            active_backlogs: p.active_backlogs ?? "0",
            phone: p.phone ?? "",
          });
        }
        setActiveResume(data.activeResume || null);
        setAnalysis(data.analysis || null);
      } catch (error) {
        if (error.status === 401) {
          clearStoredAuth();
          navigate("/login", { replace: true });
          return;
        }
        setProfileMessage({ type: "error", text: error.message });
      } finally {
        setProfileLoading(false);
      }
    }

    async function loadDrives() {
      setDrivesLoading(true);
      try {
        const [drivesData, appsData] = await Promise.all([
          apiFetch("/api/drives"),
          apiFetch("/api/applications/me"),
        ]);
        setDrives(drivesData.drives || []);
        setApplications(appsData.applications || []);
      } catch {
        // Ignore silent drive load failure when unauthorized (handled in loadProfile)
      } finally {
        setDrivesLoading(false);
      }
    }

    loadProfile();
    loadDrives();
  }, [navigate]);

  async function refreshDrives() {
    try {
      const [drivesData, appsData] = await Promise.all([
        apiFetch("/api/drives"),
        apiFetch("/api/applications/me"),
      ]);
      setDrives(drivesData.drives || []);
      setApplications(appsData.applications || []);
    } catch {
      // ignore
    }
  }

  async function handleApplyToDrive(driveId) {
    setApplyingDriveId(driveId);
    setDriveActionMessage(null);
    try {
      const data = await apiFetch("/api/applications", {
        method: "POST",
        body: JSON.stringify({ drive_id: driveId }),
      });
      setDriveActionMessage({
        type: "success",
        text: data.message || "Application submitted!",
      });
      await refreshDrives();
    } catch (error) {
      setDriveActionMessage({ type: "error", text: error.message });
    } finally {
      setApplyingDriveId(null);
    }
  }

  function handleLogout() {
    clearStoredAuth();
    navigate("/login", { replace: true });
  }

  async function handleSaveAcademicProfile(event) {
    event.preventDefault();
    setSavingProfile(true);
    setProfileMessage(null);

    try {
      const data = await apiFetch("/api/student/profile", {
        method: "PUT",
        body: JSON.stringify(academicForm),
      });
      setProfileMessage({
        type: "success",
        text: data.message || "Academic profile saved!",
      });
      await refreshDrives();
    } catch (error) {
      setProfileMessage({ type: "error", text: error.message });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleResumeUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (!allowedTypes.includes(file.type)) {
      setResumeMessage({
        type: "error",
        text: "Please upload a PDF or DOCX file.",
      });
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setResumeMessage({
        type: "error",
        text: "File size must be below 5 MB.",
      });
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);

    setUploadingResume(true);
    setResumeMessage(null);

    try {
      const data = await apiFetch("/api/resumes/upload", {
        method: "POST",
        body: formData,
      });
      setActiveResume(data.resume);
      if (data.analysis) {
        setAnalysis(data.analysis);
      }
      setResumeMessage({
        type: data.analysis?.analysis_status === "completed" ? "success" : "warning",
        text: data.message || "Resume uploaded successfully!",
      });
      await refreshDrives();
    } catch (error) {
      setResumeMessage({ type: "error", text: error.message });
    } finally {
      setUploadingResume(false);
      event.target.value = "";
    }
  }

  async function handleReanalyzeResume() {
    if (!activeResume) return;
    setAnalyzingResume(true);
    setResumeMessage(null);

    try {
      const data = await apiFetch(`/api/resumes/${activeResume.id}/analyze`, {
        method: "POST",
      });
      setAnalysis(data.analysis);
      setResumeMessage({
        type: "success",
        text: data.message || "Resume analyzed successfully!",
      });
      await refreshDrives();
    } catch (error) {
      if (error.data?.analysis) {
        setAnalysis(error.data.analysis);
      }
      setResumeMessage({ type: "error", text: error.message });
    } finally {
      setAnalyzingResume(false);
    }
  }

  async function handleDownloadResume() {
    if (!activeResume) return;
    try {
      await downloadAuthorizedFile(
        `/api/resumes/download/${activeResume.id}`,
        activeResume.file_name
      );
    } catch (error) {
      setResumeMessage({ type: "error", text: error.message });
    }
  }

  if (!user) return null;

  const isAcademicComplete = Boolean(
    academicForm.branch &&
      academicForm.graduation_cgpa !== "" &&
      academicForm.graduation_year !== ""
  );

  const extractedSkills = Array.isArray(analysis?.skills) ? analysis.skills : [];
  const skillCategories = analysis?.skill_categories || {};
  const hasAnalysis = analysis?.analysis_status === "completed";
  const eligibleDriveCount = drives.filter(
    (d) => d.status === "open" && d.evaluation?.eligible
  ).length;
  const visibleDrives = eligibleDrivesOnly
    ? drives.filter((d) => d.evaluation?.eligible)
    : drives;

  return (
    <main className="min-h-screen bg-slate-50">
      {/* NAVBAR */}
      <header className="sticky top-0 z-40 border-b bg-white px-5 py-4 shadow-sm md:px-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <GraduationCap size={35} className="text-indigo-600" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">PlaceSense</h1>
              <p className="text-xs text-slate-500">Student Placement Portal</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* NOTIFICATION */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfile(false);
                }}
                className="relative rounded-xl p-3 text-slate-600 hover:bg-indigo-50"
              >
                <Bell size={21} />
                {notifications.some((n) => n.unread) && (
                  <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-red-500" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-14 w-80 rounded-2xl border bg-white p-4 shadow-xl">
                  <div className="mb-4 flex justify-between">
                    <h3 className="font-bold text-slate-800">Notifications</h3>
                    <button onClick={() => setShowNotifications(false)}>
                      <X size={18} />
                    </button>
                  </div>

                  {notifications.map((item) => (
                    <div key={item.id} className="border-b py-3 last:border-0">
                      <div className="flex items-start gap-2">
                        <span
                          className={`mt-1.5 h-2 w-2 rounded-full ${
                            item.unread ? "bg-indigo-600" : "bg-slate-300"
                          }`}
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {item.title}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {item.message}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {item.time}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* PROFILE */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfile(!showProfile);
                  setShowNotifications(false);
                }}
                className="flex items-center gap-2 rounded-xl p-2 hover:bg-slate-100"
              >
                <UserCircle size={30} className="text-indigo-600" />
                <span className="hidden text-sm font-semibold text-slate-700 sm:block">
                  Profile
                </span>
              </button>

              {showProfile && (
                <div className="absolute right-0 top-14 w-72 rounded-2xl border bg-white p-5 shadow-xl">
                  <div className="mb-4 flex items-center gap-3">
                    <UserCircle size={40} className="text-indigo-600" />
                    <div>
                      <p className="font-bold text-slate-800">
                        {user.full_name || "Student"}
                      </p>
                      <p className="text-xs text-slate-500">Student Account</p>
                    </div>
                  </div>

                  <hr />

                  <p className="mt-4 text-xs font-semibold text-slate-400">
                    REGISTERED EMAIL
                  </p>
                  <p className="mt-1 break-all text-sm text-slate-700">
                    {user.email || "Email not available"}
                  </p>

                  <button
                    onClick={handleLogout}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 py-3 text-sm font-semibold text-red-600 hover:bg-red-100"
                  >
                    <LogOut size={17} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <div className="mx-auto max-w-7xl px-5 py-8 md:px-10">
        {/* WELCOME */}
        <section className="rounded-3xl bg-gradient-to-r from-indigo-700 to-purple-700 p-8 text-white shadow-lg">
          <p className="text-sm text-indigo-200">STUDENT DASHBOARD</p>
          <h2 className="mt-2 text-3xl font-bold">
            Welcome, {user.full_name || "Student"}!
          </h2>
          <p className="mt-3 max-w-xl text-sm text-indigo-100">
            Keep your academic record and resume up to date so PlaceSense AI
            can extract your skills and match you with eligible drives.
          </p>
        </section>

        {/* OVERVIEW CARDS */}
        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <BriefcaseBusiness className="text-indigo-600" size={28} />
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  isAcademicComplete
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {isAcademicComplete ? "Profile Ready" : "Incomplete"}
              </span>
            </div>
            <h3 className="mt-5 font-semibold text-slate-800">Academic Profile</h3>
            <p className="mt-2 text-sm text-slate-500">
              {isAcademicComplete
                ? `${academicForm.branch} · CGPA ${academicForm.graduation_cgpa} · ${academicForm.active_backlogs} backlogs`
                : "Enter your CGPA, marks, and branch below."}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <BrainCircuit className="text-purple-600" size={28} />
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  hasAnalysis
                    ? "bg-emerald-50 text-emerald-700"
                    : activeResume
                    ? "bg-amber-50 text-amber-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {hasAnalysis
                  ? `${extractedSkills.length} Skills Found`
                  : activeResume
                  ? "Pending AI"
                  : "No Resume"}
              </span>
            </div>
            <h3 className="mt-5 font-semibold text-slate-800">
              AI Resume Insights
            </h3>
            <p className="mt-2 truncate text-sm text-slate-500">
              {hasAnalysis
                ? extractedSkills.slice(0, 4).join(", ") || "Analyzed"
                : activeResume
                ? activeResume.file_name
                : "Upload a PDF or DOCX resume to extract skills."}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <TrendingUp className="text-green-600" size={28} />
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                {eligibleDriveCount} Eligible
              </span>
            </div>
            <h3 className="mt-5 font-semibold text-slate-800">
              Drive & Skill Matching
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {drives.length > 0
                ? `${eligibleDriveCount} of ${drives.filter((d) => d.status === "open").length} open drives match your profile.`
                : "No active drives posted yet."}
            </p>
          </div>
        </section>

        {/* ACADEMIC PROFILE + RESUME */}
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          {/* ACADEMIC PROFILE FORM */}
          <section className="rounded-2xl border bg-white p-7 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-50 p-3">
                <GraduationCap className="text-indigo-600" size={25} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Academic Details
                </h2>
                <p className="text-sm text-slate-500">
                  Used for automated company drive eligibility checks.
                </p>
              </div>
            </div>

            {profileLoading ? (
              <p className="mt-6 text-sm text-slate-500">Loading profile...</p>
            ) : (
              <form onSubmit={handleSaveAcademicProfile} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Roll No / PRN
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 2601054"
                      value={academicForm.roll_no}
                      onChange={(e) =>
                        setAcademicForm((p) => ({ ...p, roll_no: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Branch / Course
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. MCA, CSE, IT"
                      value={academicForm.branch}
                      onChange={(e) =>
                        setAcademicForm((p) => ({ ...p, branch: e.target.value }))
                      }
                      required
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Passing Year
                    </label>
                    <input
                      type="number"
                      min="2000"
                      max="2040"
                      placeholder="e.g. 2028"
                      value={academicForm.graduation_year}
                      onChange={(e) =>
                        setAcademicForm((p) => ({
                          ...p,
                          graduation_year: e.target.value,
                        }))
                      }
                      required
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      placeholder="10-digit mobile number"
                      value={academicForm.phone}
                      onChange={(e) =>
                        setAcademicForm((p) => ({ ...p, phone: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      10th Percentage (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      placeholder="e.g. 84.5"
                      value={academicForm.tenth_percent}
                      onChange={(e) =>
                        setAcademicForm((p) => ({
                          ...p,
                          tenth_percent: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      12th / Diploma (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      placeholder="e.g. 79.2"
                      value={academicForm.twelfth_percent}
                      onChange={(e) =>
                        setAcademicForm((p) => ({
                          ...p,
                          twelfth_percent: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Graduation / Current CGPA
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      placeholder="e.g. 8.45"
                      value={academicForm.graduation_cgpa}
                      onChange={(e) =>
                        setAcademicForm((p) => ({
                          ...p,
                          graduation_cgpa: e.target.value,
                        }))
                      }
                      required
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Active Backlogs
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={academicForm.active_backlogs}
                      onChange={(e) =>
                        setAcademicForm((p) => ({
                          ...p,
                          active_backlogs: e.target.value,
                        }))
                      }
                      required
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {profileMessage && (
                  <p
                    className={`rounded-xl border p-3 text-sm ${
                      profileMessage.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {profileMessage.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Save size={16} />
                  {savingProfile ? "Saving..." : "Save Academic Details"}
                </button>
              </form>
            )}
          </section>

          {/* RESUME UPLOAD */}
          <section className="rounded-2xl border bg-white p-7 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-50 p-3">
                <FileText className="text-indigo-600" size={25} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800">My Resume</h2>
                <p className="text-sm text-slate-500">
                  Uploading automatically runs AI skill & section extraction.
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 p-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100">
                <Upload size={28} className="text-indigo-600" />
              </div>

              <h3 className="mt-4 font-semibold text-slate-800">
                {activeResume ? "Active Resume Uploaded" : "Upload Your Resume"}
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Supported formats: PDF, DOCX (Maximum 5 MB)
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx"
                onChange={handleResumeUpload}
                className="hidden"
              />

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={uploadingResume}
                  onClick={() => fileInputRef.current.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Upload size={17} />
                  {uploadingResume
                    ? "Uploading & Analyzing..."
                    : activeResume
                    ? "Replace Resume"
                    : "Choose Resume"}
                </button>

                {activeResume && (
                  <button
                    type="button"
                    disabled={analyzingResume}
                    onClick={handleReanalyzeResume}
                    className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
                  >
                    <RefreshCw
                      size={16}
                      className={analyzingResume ? "animate-spin" : ""}
                    />
                    {analyzingResume ? "Analyzing..." : "Re-analyze"}
                  </button>
                )}
              </div>

              {activeResume && (
                <div className="mx-auto mt-5 flex items-center justify-between gap-3 rounded-xl border bg-white p-4 text-left">
                  <div className="flex min-w-0 items-center gap-3">
                    <FileText className="shrink-0 text-indigo-600" size={24} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {activeResume.file_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {(activeResume.file_size / 1024).toFixed(1)} KB ·{" "}
                        {String(activeResume.file_type || "").toUpperCase()}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <CheckCircle className="text-green-500" size={20} />
                    <button
                      type="button"
                      onClick={handleDownloadResume}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      <Download size={14} />
                      Download
                    </button>
                  </div>
                </div>
              )}

              {resumeMessage && (
                <p
                  className={`mt-4 rounded-xl border p-3 text-sm ${
                    resumeMessage.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : resumeMessage.type === "warning"
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  {resumeMessage.text}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* AI RESUME INSIGHTS SECTION */}
        <section className="mt-8 rounded-2xl border bg-white p-7 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-purple-50 p-3">
                <Sparkles className="text-purple-600" size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  AI Resume Analysis Results
                </h2>
                <p className="text-sm text-slate-500">
                  Automatically extracted skills, education, projects, and experience.
                </p>
              </div>
            </div>

            {analysis && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  hasAnalysis
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {hasAnalysis
                  ? `${extractedSkills.length} Skills Extracted`
                  : `Status: ${analysis.analysis_status}`}
              </span>
            )}
          </div>

          {!activeResume ? (
            <p className="mt-5 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
              Upload your PDF or DOCX resume above to view your extracted skills and resume insights.
            </p>
          ) : !hasAnalysis ? (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
              <p className="font-semibold">AI analysis not completed yet.</p>
              {analysis?.error_message && (
                <p className="mt-1 text-xs">{analysis.error_message}</p>
              )}
              <p className="mt-2 text-xs">
                Make sure the Python AI service is running on port 8000, then click{" "}
                <strong>Re-analyze</strong> above.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {/* Skills grouped by category */}
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Extracted Skills ({extractedSkills.length})
                </h3>
                {Object.keys(skillCategories).length > 0 ? (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {Object.entries(skillCategories).map(([category, items]) => (
                      <div
                        key={category}
                        className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                      >
                        <p className="text-xs font-semibold text-slate-500">
                          {category}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {items.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md bg-indigo-100 px-2.5 py-1 text-xs font-medium text-indigo-700"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-500">
                    No dictionary skills detected yet.
                  </p>
                )}
              </div>

              {/* Education, Projects, Experience */}
              <div className="grid gap-5 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-200 p-5">
                  <div className="flex items-center gap-2 font-bold text-slate-800">
                    <GraduationCap size={18} className="text-indigo-600" />
                    Education
                  </div>
                  <ul className="mt-3 space-y-2 text-xs text-slate-600">
                    {(analysis.education || []).length > 0 ? (
                      analysis.education.map((item, idx) => (
                        <li key={idx} className="rounded-lg bg-slate-50 p-2.5">
                          {item}
                        </li>
                      ))
                    ) : (
                      <li className="text-slate-400">No education entries extracted.</li>
                    )}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 p-5">
                  <div className="flex items-center gap-2 font-bold text-slate-800">
                    <FolderGit2 size={18} className="text-purple-600" />
                    Projects
                  </div>
                  <ul className="mt-3 space-y-2 text-xs text-slate-600">
                    {(analysis.projects || []).length > 0 ? (
                      analysis.projects.map((item, idx) => (
                        <li key={idx} className="rounded-lg bg-slate-50 p-2.5">
                          {item}
                        </li>
                      ))
                    ) : (
                      <li className="text-slate-400">No projects extracted.</li>
                    )}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 p-5">
                  <div className="flex items-center gap-2 font-bold text-slate-800">
                    <Award size={18} className="text-emerald-600" />
                    Experience & Certifications
                  </div>
                  <ul className="mt-3 space-y-2 text-xs text-slate-600">
                    {[...(analysis.experience || []), ...(analysis.certifications || [])]
                      .length > 0 ? (
                      [...(analysis.experience || []), ...(analysis.certifications || [])].map(
                        (item, idx) => (
                          <li key={idx} className="rounded-lg bg-slate-50 p-2.5">
                            {item}
                          </li>
                        )
                      )
                    ) : (
                      <li className="text-slate-400">
                        No experience or certifications extracted.
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* PLACEMENT DRIVES & SKILL GAP ANALYSIS */}
        <section className="mt-8 rounded-2xl border bg-white p-7 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-50 p-3">
                <BriefcaseBusiness className="text-indigo-600" size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Placement Drives & Skill Gap Analysis
                </h2>
                <p className="text-sm text-slate-500">
                  Check your eligibility, skill match %, missing skills, and suggested topics to learn.
                </p>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={eligibleDrivesOnly}
                onChange={(e) => setEligibleDrivesOnly(e.target.checked)}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              Eligible drives only
            </label>
          </div>

          {driveActionMessage && (
            <div
              className={`mt-4 flex items-center justify-between rounded-xl border p-3.5 text-sm ${
                driveActionMessage.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              <span>{driveActionMessage.text}</span>
              <button onClick={() => setDriveActionMessage(null)}>
                <X size={16} />
              </button>
            </div>
          )}

          {drivesLoading ? (
            <p className="mt-6 text-sm text-slate-500">
              Evaluating placement drives...
            </p>
          ) : visibleDrives.length === 0 ? (
            <p className="mt-6 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
              {drives.length === 0
                ? "No placement drives have been published yet."
                : "No drives match the eligible-only filter."}
            </p>
          ) : (
            <div className="mt-6 space-y-5">
              {visibleDrives.map((drive) => {
                const ev = drive.evaluation || {
                  eligible: false,
                  reasons: [],
                  matchPercentage: 0,
                  matchedSkills: [],
                  missingSkills: [],
                  suggestedTopics: [],
                };
                const isExpanded = expandedTopicsDriveId === drive.id;

                return (
                  <div
                    key={drive.id}
                    className="rounded-2xl border border-slate-200 p-6 transition hover:border-indigo-200"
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
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              ev.eligible
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-600"
                            }`}
                          >
                            {ev.eligible ? (
                              <CheckCircle2 size={13} />
                            ) : (
                              <XCircle size={13} />
                            )}
                            {ev.eligible ? "Eligible" : "Not Eligible"}
                          </span>
                          {drive.status === "closed" && (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                              Closed
                            </span>
                          )}
                        </div>

                        <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          {drive.package_lpa && (
                            <span className="font-medium text-slate-700">
                              CTC: {drive.package_lpa}
                            </span>
                          )}
                          {drive.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={12} /> {drive.location}
                            </span>
                          )}
                          {drive.application_deadline && (
                            <span>
                              Deadline:{" "}
                              {String(drive.application_deadline).slice(0, 10)}
                            </span>
                          )}
                          <span>Min CGPA: {drive.min_cgpa}</span>
                          <span>Max Backlogs: {drive.max_backlogs}</span>
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-3">
                        <div className="min-w-[150px] rounded-xl bg-indigo-50 px-4 py-3 text-right">
                          <p className="text-[11px] font-semibold text-indigo-600">
                            SKILL MATCH
                          </p>
                          <p className="text-2xl font-bold text-indigo-700">
                            {ev.matchPercentage}%
                          </p>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-indigo-100">
                            <div
                              className="h-full rounded-full bg-indigo-600"
                              style={{ width: `${ev.matchPercentage}%` }}
                            />
                          </div>
                        </div>

                        {drive.application ? (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold capitalize ${
                              drive.application.status === "selected"
                                ? "bg-emerald-600 text-white"
                                : drive.application.status === "shortlisted"
                                ? "bg-indigo-600 text-white"
                                : drive.application.status === "rejected"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            Status: {drive.application.status}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={
                              !ev.eligible ||
                              drive.status !== "open" ||
                              applyingDriveId === drive.id
                            }
                            onClick={() => handleApplyToDrive(drive.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                          >
                            <Send size={13} />
                            {applyingDriveId === drive.id
                              ? "Applying..."
                              : drive.status !== "open"
                              ? "Drive Closed"
                              : !ev.eligible
                              ? "Not Eligible"
                              : "Apply Now"}
                          </button>
                        )}
                      </div>
                    </div>

                    {drive.application?.status === "rejected" &&
                      drive.application?.rejection_reason && (
                        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
                          <MessageSquareWarning
                            size={16}
                            className="mt-0.5 shrink-0 text-red-600"
                          />
                          <div>
                            <p className="font-bold">
                              Rejection Feedback ({drive.application.rejection_category || "Feedback"})
                            </p>
                            <p className="mt-0.5">
                              {drive.application.rejection_reason}
                            </p>
                          </div>
                        </div>
                      )}

                    {!ev.eligible && ev.reasons.length > 0 && (
                      <div className="mt-4 rounded-xl border border-red-100 bg-red-50/70 p-3.5 text-xs text-red-700">
                        <p className="font-semibold">Why you are not eligible:</p>
                        <ul className="mt-1 space-y-0.5">
                          {ev.reasons.map((reason, idx) => (
                            <li key={idx}>• {reason}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {drive.job_description && (
                      <p className="mt-4 text-sm text-slate-600">
                        {drive.job_description}
                      </p>
                    )}

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl bg-emerald-50/70 p-4">
                        <p className="text-xs font-semibold text-emerald-700">
                          Skills You Have ({ev.matchedSkills.length})
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {ev.matchedSkills.length > 0 ? (
                            ev.matchedSkills.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-emerald-700 shadow-xs"
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-500">
                              No required skills matched yet.
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl bg-amber-50/70 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-amber-800">
                            Missing Skills ({ev.missingSkills.length})
                          </p>
                          {ev.suggestedTopics.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTopicsDriveId(
                                  isExpanded ? null : drive.id
                                )
                              }
                              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                            >
                              <BookOpen size={13} />
                              {isExpanded ? "Hide Topics" : "Suggested Topics"}
                            </button>
                          )}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {ev.missingSkills.length > 0 ? (
                            ev.missingSkills.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-amber-800 shadow-xs"
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-emerald-700">
                              You have all required skills!
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {isExpanded && ev.suggestedTopics.length > 0 && (
                      <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                        <p className="text-xs font-bold text-indigo-900">
                          Recommended Learning Roadmap
                        </p>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          {ev.suggestedTopics.map((item) => (
                            <div
                              key={item.skill}
                              className="rounded-xl bg-white p-3.5 shadow-xs"
                            >
                              <p className="text-xs font-bold text-slate-800">
                                {item.skill}
                              </p>
                              <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                                {item.topics.map((topic, idx) => (
                                  <li key={idx}>• {topic}</li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* MY APPLICATIONS & FEEDBACK TRACKER */}
        <section className="mt-8 rounded-2xl border bg-white p-7 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                My Applications & Feedback
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Track shortlisting progress and view placement feedback.
              </p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {applications.length} Applied
            </span>
          </div>

          {applications.length === 0 ? (
            <p className="mt-5 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
              You haven&apos;t applied to any placement drives yet. Eligible open
              drives above have an <strong>Apply Now</strong> button.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">
                        {app.role_title} — {app.company_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Applied on{" "}
                        {new Date(app.applied_at).toLocaleDateString()} · Skill
                        Match: {app.match_percentage}%
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                        app.status === "selected"
                          ? "bg-emerald-50 text-emerald-700"
                          : app.status === "shortlisted"
                          ? "bg-indigo-50 text-indigo-700"
                          : app.status === "rejected"
                          ? "bg-red-50 text-red-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>

                  {app.status === "rejected" && app.rejection_reason && (
                    <div className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                      <strong>
                        {app.rejection_category || "Feedback"}:
                      </strong>{" "}
                      {app.rejection_reason}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* QUICK INFORMATION */}
        <section className="mt-8 rounded-2xl border bg-white p-7 shadow-sm">
          <h2 className="text-xl font-bold text-slate-800">Placement Updates</h2>
          <p className="mt-2 text-sm text-slate-500">
            Important announcements from your placement team will appear here.
          </p>
          <div className="mt-5 flex items-center gap-3 rounded-xl bg-slate-50 p-5">
            <Bell className="shrink-0 text-indigo-600" size={25} />
            <p className="text-sm text-slate-600">
              You will receive company announcements, interview schedules, and
              placement-related updates here.
            </p>
          </div>
        </section>

        <footer className="mt-10 pb-5 text-center text-xs text-slate-400">
          © 2026 PlaceSense. Student Placement Portal.
        </footer>
      </div>
    </main>
  );
}
