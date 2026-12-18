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
  X,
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
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeMessage, setResumeMessage] = useState(null);

  const [notifications] = useState([
    {
      id: 1,
      title: "Complete Academic Profile",
      message: "Save your CGPA, 10th/12th marks, and branch for eligibility checks.",
      time: "Today",
      unread: true,
    },
    {
      id: 2,
      title: "Resume Upload",
      message: "Upload your latest PDF or DOCX resume.",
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

    loadProfile();
  }, [navigate]);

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
      setResumeMessage({
        type: "success",
        text: data.message || "Resume uploaded successfully!",
      });
    } catch (error) {
      setResumeMessage({ type: "error", text: error.message });
    } finally {
      setUploadingResume(false);
      event.target.value = "";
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
            Keep your academic record and resume up to date so PlaceSense can match
            you with eligible drives and analyze your skills.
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
                  activeResume
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {activeResume ? "Uploaded" : "Pending"}
              </span>
            </div>
            <h3 className="mt-5 font-semibold text-slate-800">
              Resume Status
            </h3>
            <p className="mt-2 truncate text-sm text-slate-500">
              {activeResume
                ? activeResume.file_name
                : "Upload a PDF or DOCX resume to unlock AI analysis."}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <TrendingUp className="text-green-600" size={28} />
            <h3 className="mt-5 font-semibold text-slate-800">
              AI Skill & Drive Matching
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Automated resume parsing and drive eligibility checks unlock in Modules 2 & 3.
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
                  Upload and manage your latest resume (stored securely on server).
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

              <button
                type="button"
                disabled={uploadingResume}
                onClick={() => fileInputRef.current.click()}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Upload size={17} />
                {uploadingResume
                  ? "Uploading..."
                  : activeResume
                  ? "Replace Resume"
                  : "Choose Resume"}
              </button>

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
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  {resumeMessage.text}
                </p>
              )}
            </div>
          </section>
        </div>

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
