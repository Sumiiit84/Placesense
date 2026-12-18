import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  BrainCircuit,
  LogOut,
  GraduationCap,
  ShieldCheck,
  Building2,
  LayoutDashboard,
  Users,
  Search,
  Bell,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Settings,
  Menu,
  X,
  ArrowUpRight,
  CalendarDays,
  UserCheck,
  CheckCircle2,
  Clock,
  ChevronDown,
  FileText,
  SearchCheck,
  Download,
  XCircle,
  RefreshCw,
} from "lucide-react";

import {
  apiFetch,
  clearStoredAuth,
  downloadAuthorizedFile,
  getAuthToken,
  getDashboardPathForRole,
  getStoredUser,
} from "./api.js";
import DrivesManager from "./components/DrivesManager.jsx";

const roleIcon = {
  student: GraduationCap,
  admin: ShieldCheck,
  company: Building2,
};

export default function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [minimumCgpa, setMinimumCgpa] = useState("0");
  const [branchFilter, setBranchFilter] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("Python, SQL, React");
  const [analyzingId, setAnalyzingId] = useState(null);

  const [overview, setOverview] = useState({
    totalStudents: 0,
    totalCompanies: 0,
    pendingCompanies: 0,
    approvedCompanies: 0,
    uploadedResumes: 0,
    analyzedResumes: 0,
    openDrives: 0,
    placedStudents: 0,
    totalApplications: 0,
  });
  const [analytics, setAnalytics] = useState(null);
  const [exportStatusFilter, setExportStatusFilter] = useState("all");
  const [exportingCsv, setExportingCsv] = useState(false);
  const [students, setStudents] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [companyFilter, setCompanyFilter] = useState("all");
  const [loadingData, setLoadingData] = useState(true);
  const [actionFeedback, setActionFeedback] = useState(null);

  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: "Admin Portal Active",
      message: "Connected to live PostgreSQL student and company records.",
      time: "Today",
      unread: true,
    },
  ]);

  async function loadAdminData() {
    setLoadingData(true);
    try {
      const [overviewData, studentsData, companiesData, analyticsData] =
        await Promise.all([
          apiFetch("/api/admin/overview"),
          apiFetch("/api/admin/students"),
          apiFetch("/api/admin/companies"),
          apiFetch("/api/applications/analytics"),
        ]);
      setOverview(overviewData);
      setStudents(studentsData.students || []);
      setCompanies(companiesData.companies || []);
      setAnalytics(analyticsData);

      const pendingCount = overviewData.pendingCompanies ?? 0;
      if (pendingCount > 0) {
        setNotifications([
          {
            id: 1,
            title: "Company Verification Pending",
            message: `${pendingCount} company account(s) awaiting your approval.`,
            time: "Now",
            unread: true,
          },
        ]);
      }
    } catch (error) {
      if (error.status === 401) {
        clearStoredAuth();
        navigate("/login", { replace: true });
        return;
      }
      setActionFeedback({ type: "error", text: error.message });
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    const token = getAuthToken();
    const stored = getStoredUser();

    if (!token || !stored) {
      navigate("/login", { replace: true });
      return;
    }

    if (String(stored.role).toLowerCase() !== "admin") {
      navigate(getDashboardPathForRole(stored.role), { replace: true });
      return;
    }

    setUser(stored);
    loadAdminData();
  }, [navigate]);

  function handleLogout() {
    clearStoredAuth();
    navigate("/login", { replace: true });
  }

  async function handleApprovalChange(companyId, approval_status) {
    setActionFeedback(null);
    try {
      const data = await apiFetch(`/api/admin/companies/${companyId}/approval`, {
        method: "PATCH",
        body: JSON.stringify({ approval_status }),
      });
      setActionFeedback({
        type: "success",
        text: data.message || `Company ${approval_status}.`,
      });
      await loadAdminData();
    } catch (error) {
      setActionFeedback({ type: "error", text: error.message });
    }
  }

  async function handleDownloadStudentResume(student) {
    if (!student.resume_id) return;
    try {
      await downloadAuthorizedFile(
        `/api/resumes/download/${student.resume_id}`,
        student.resume_file_name || "resume"
      );
    } catch (error) {
      setActionFeedback({ type: "error", text: error.message });
    }
  }

  async function handleAnalyzeStudentResume(student) {
    if (!student.resume_id) return;
    setAnalyzingId(student.resume_id);
    setActionFeedback(null);
    try {
      const data = await apiFetch(`/api/resumes/${student.resume_id}/analyze`, {
        method: "POST",
      });
      setActionFeedback({
        type: "success",
        text: `${student.full_name}: ${data.message}`,
      });
      await loadAdminData();
      if (selectedStudent?.id === student.id && data.analysis) {
        setSelectedStudent((prev) => ({
          ...prev,
          skills: data.analysis.skills || [],
          skill_categories: data.analysis.skill_categories || {},
          education: data.analysis.education || [],
          projects: data.analysis.projects || [],
          experience: data.analysis.experience || [],
          certifications: data.analysis.certifications || [],
          analysis_status: data.analysis.analysis_status,
        }));
      }
    } catch (error) {
      setActionFeedback({ type: "error", text: error.message });
    } finally {
      setAnalyzingId(null);
    }
  }

  async function handleExportReport() {
    setExportingCsv(true);
    setActionFeedback(null);
    try {
      const query =
        exportStatusFilter !== "all"
          ? `?status=${encodeURIComponent(exportStatusFilter)}`
          : "";
      await downloadAuthorizedFile(
        `/api/applications/export${query}`,
        "placesense_applications_report.csv"
      );
      setActionFeedback({
        type: "success",
        text: "Placement applications CSV report downloaded.",
      });
    } catch (error) {
      setActionFeedback({ type: "error", text: error.message });
    } finally {
      setExportingCsv(false);
    }
  }

  const skillRequirements = useMemo(
    () =>
      requiredSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [requiredSkills]
  );

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    const branchQ = branchFilter.trim().toLowerCase();
    const minCgpa = Number(minimumCgpa) || 0;

    return students
      .map((student) => {
        const studentSkills = Array.isArray(student.skills) ? student.skills : [];
        const studentSkillLower = new Set(studentSkills.map((s) => s.toLowerCase()));

        const matchedSkills = skillRequirements.filter((req) =>
          studentSkillLower.has(req.toLowerCase())
        );
        const missingSkills = skillRequirements.filter(
          (req) => !studentSkillLower.has(req.toLowerCase())
        );
        const matchPercentage = skillRequirements.length
          ? Math.round((matchedSkills.length / skillRequirements.length) * 100)
          : 0;

        const cgpaVal =
          student.graduation_cgpa !== null && student.graduation_cgpa !== undefined
            ? Number(student.graduation_cgpa)
            : null;

        const isEligible = cgpaVal !== null && cgpaVal >= minCgpa;

        return {
          ...student,
          skills: studentSkills,
          matchedSkills,
          missingSkills,
          matchPercentage,
          cgpaVal,
          isEligible,
        };
      })
      .filter((student) => {
        const matchesQuery =
          !query ||
          student.full_name?.toLowerCase().includes(query) ||
          student.email?.toLowerCase().includes(query) ||
          student.roll_no?.toLowerCase().includes(query) ||
          student.branch?.toLowerCase().includes(query) ||
          student.skills.some((s) => s.toLowerCase().includes(query));

        const matchesBranch =
          !branchQ || student.branch?.toLowerCase().includes(branchQ);

        return matchesQuery && matchesBranch;
      })
      .sort((a, b) => b.matchPercentage - a.matchPercentage);
  }, [students, search, minimumCgpa, branchFilter, skillRequirements]);

  const filteredCompanies = useMemo(() => {
    if (companyFilter === "all") return companies;
    return companies.filter((c) => c.approval_status === companyFilter);
  }, [companies, companyFilter]);

  const stats = [
    {
      title: "Total Students",
      value: String(overview.totalStudents),
      change: `${overview.uploadedResumes} resumes uploaded`,
      icon: GraduationCap,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Uploaded Resumes",
      value: String(overview.uploadedResumes),
      change: `${overview.analyzedResumes ?? 0} AI-analyzed`,
      icon: FileText,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Registered Companies",
      value: String(overview.totalCompanies),
      change: `${overview.approvedCompanies} approved`,
      icon: Building2,
      color: "bg-amber-50 text-amber-600",
    },
    {
      title: "Placed Students",
      value: String(overview.placedStudents ?? 0),
      change: `${overview.totalApplications ?? 0} total applications`,
      icon: UserCheck,
      color: "bg-purple-50 text-purple-600",
    },
  ];

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Students", icon: Users },
    { name: "Companies", icon: Building2 },
    { name: "Placement Drives", icon: BriefcaseBusiness },
    { name: "Analytics", icon: ChartNoAxesCombined },
    { name: "Settings", icon: Settings },
  ];

  const unreadCount = notifications.filter((n) => n.unread).length;

  function markNotificationsRead() {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
  }

  function renderDashboard() {
    const resumeCoverage = overview.totalStudents
      ? Math.round((overview.uploadedResumes / overview.totalStudents) * 100)
      : 0;

    return (
      <>
        {/* Welcome banner */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-950 via-indigo-800 to-indigo-600 p-7 text-white shadow-lg">
          <div className="relative z-10 max-w-xl">
            <p className="text-xs font-semibold tracking-[3px] text-indigo-200">
              PLACEMENT MANAGEMENT SYSTEM
            </p>
            <h2 className="mt-3 text-3xl font-bold">
              Manage Talent. Build Careers.
            </h2>
            <p className="mt-3 text-sm leading-6 text-indigo-100">
              Welcome to PlaceSense Administration. Review student academic
              records, verify company accounts, and manage resumes from one place.
            </p>
          </div>
          <ShieldCheck
            size={110}
            className="absolute right-8 top-8 hidden text-white/15 sm:block"
          />
        </section>

        {/* Statistics */}
        <section className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div
                key={index}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    {stat.title}
                  </p>
                  <div className={`rounded-xl p-3 ${stat.color}`}>
                    <Icon size={22} />
                  </div>
                </div>
                <h3 className="mt-5 text-3xl font-bold text-slate-900">
                  {stat.value}
                </h3>
                <p className="mt-2 text-xs font-medium text-emerald-600">
                  {stat.change}
                </p>
              </div>
            );
          })}
        </section>

        {/* Student Directory & Smart Talent Finder */}
        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <SearchCheck className="text-indigo-600" size={23} />
                <h2 className="text-xl font-bold text-slate-900">
                  Smart Talent Finder
                </h2>
              </div>
              <p className="mt-2 text-sm text-slate-500">
                Match real AI-extracted student skills and CGPA against required skills.
              </p>
            </div>

            <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600">
              <BrainCircuit size={14} className="mr-1 inline" />
              AI Skill Matching
            </span>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 focus-within:border-indigo-500 sm:col-span-2">
              <Search size={20} className="text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, email, roll no, branch, or skill..."
                className="w-full bg-transparent text-sm outline-none"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-500">
                  Min CGPA
                </label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  value={minimumCgpa}
                  onChange={(e) => setMinimumCgpa(e.target.value)}
                  className="w-20 bg-transparent text-sm font-semibold outline-none"
                />
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <input
                type="text"
                placeholder="Branch..."
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-slate-50 p-4">
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Required Skills (comma-separated)
            </label>
            <input
              type="text"
              value={requiredSkills}
              onChange={(e) => setRequiredSkills(e.target.value)}
              placeholder="Python, SQL, React"
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="mt-6 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">Matching Students</h3>
            <span className="text-xs text-slate-500">
              {filteredStudents.length} results
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <th className="p-4">Student</th>
                  <th className="p-4">Extracted Skills</th>
                  <th className="p-4">Matched</th>
                  <th className="p-4">Skill Match</th>
                  <th className="p-4">CGPA</th>
                  <th className="p-4">Resume</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map((student) => (
                  <tr
                    key={student.id}
                    className="border-b border-slate-100 text-xs hover:bg-slate-50"
                  >
                    <td className="p-4">
                      <p className="font-semibold text-slate-800">
                        {student.full_name}
                      </p>
                      <p className="mt-1 text-slate-400">
                        {student.email}
                        {student.branch ? ` · ${student.branch}` : ""}
                      </p>
                    </td>

                    <td className="max-w-52 p-4 text-slate-600">
                      {student.skills.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {student.skills.slice(0, 5).map((skill) => (
                            <span
                              key={skill}
                              className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                            >
                              {skill}
                            </span>
                          ))}
                          {student.skills.length > 5 && (
                            <span className="text-[11px] text-slate-400">
                              +{student.skills.length - 5}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">
                          {student.resume_id ? "Not analyzed" : "No resume"}
                        </span>
                      )}
                    </td>

                    <td className="p-4">
                      <div className="flex flex-wrap gap-1">
                        {student.matchedSkills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700"
                          >
                            {skill}
                          </span>
                        ))}
                        {student.matchedSkills.length === 0 && (
                          <span className="text-slate-400">—</span>
                        )}
                      </div>
                    </td>

                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-indigo-600"
                            style={{ width: `${student.matchPercentage}%` }}
                          />
                        </div>
                        <strong className="text-indigo-600">
                          {student.matchPercentage}%
                        </strong>
                      </div>
                    </td>

                    <td className="p-4">
                      <span
                        className={`font-semibold ${
                          student.isEligible ? "text-emerald-700" : "text-slate-700"
                        }`}
                      >
                        {student.cgpaVal !== null ? student.cgpaVal : "—"}
                      </span>
                    </td>

                    <td className="p-4">
                      {student.resume_id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleDownloadStudentResume(student)}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 hover:bg-emerald-100"
                          >
                            <Download size={13} />
                            {student.resume_file_type?.toUpperCase() || "File"}
                          </button>
                          <button
                            onClick={() => handleAnalyzeStudentResume(student)}
                            disabled={analyzingId === student.resume_id}
                            title="Run AI resume analysis"
                            className="rounded-md bg-purple-50 p-1.5 text-purple-700 hover:bg-purple-100 disabled:opacity-50"
                          >
                            <RefreshCw
                              size={13}
                              className={
                                analyzingId === student.resume_id
                                  ? "animate-spin"
                                  : ""
                              }
                            />
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400">Not uploaded</span>
                      )}
                    </td>

                    <td className="p-4">
                      <button
                        onClick={() => setSelectedStudent(student)}
                        className="flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-2 font-semibold text-indigo-600 hover:bg-indigo-100"
                      >
                        View <ArrowUpRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}

                {!loadingData && filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-slate-400">
                      No students found yet. Register a student account to see live records.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Quick Overview */}
        <section className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-lg font-bold text-slate-900">
              Pending Company Approvals
            </h3>
            {companies.filter((c) => c.approval_status === "pending").length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No pending company requests right now.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {companies
                  .filter((c) => c.approval_status === "pending")
                  .slice(0, 4)
                  .map((company) => (
                    <div
                      key={company.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {company.company_name || company.full_name}
                        </p>
                        <p className="text-xs text-slate-400">{company.email}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApprovalChange(company.id, "approved")}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleApprovalChange(company.id, "rejected")}
                          className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-lg font-bold text-slate-900">Resume Readiness</h3>
            <h2 className="mt-6 text-4xl font-bold text-indigo-600">
              {resumeCoverage}%
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Registered students who have uploaded a resume
            </p>
            <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${resumeCoverage}%` }}
              />
            </div>
            <div className="mt-4 flex justify-between text-xs text-slate-500">
              <span>{overview.uploadedResumes} Resumes</span>
              <span>{overview.totalStudents} Total Students</span>
            </div>
          </div>
        </section>
      </>
    );
  }

  if (!user) return null;

  const RoleIcon = roleIcon[user.role] ?? GraduationCap;

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-950 px-4 py-6 text-white transition-transform duration-300 lg:static lg:translate-x-0 ${
          mobileMenu ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-10 flex items-center gap-3 px-2">
          <div className="rounded-xl bg-indigo-600 p-3">
            <BrainCircuit size={25} />
          </div>
          <div>
            <h1 className="text-xl font-bold">PlaceSense</h1>
            <p className="text-[10px] tracking-[2px] text-slate-400">
              ADMIN PORTAL
            </p>
          </div>
          <button
            className="ml-auto lg:hidden"
            onClick={() => setMobileMenu(false)}
          >
            <X />
          </button>
        </div>

        <p className="mb-4 px-3 text-[10px] font-bold tracking-[2px] text-slate-500">
          MAIN MENU
        </p>

        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                onClick={() => {
                  setActivePage(item.name);
                  setMobileMenu(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                  activePage === item.name
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-950/30"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {item.name}
                {item.name === "Companies" && overview.pendingCompanies > 0 && (
                  <span className="ml-auto rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                    {overview.pendingCompanies}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-slate-800 pt-5">
          <div className="flex items-center gap-3 px-2 py-4">
            <div className="rounded-full bg-indigo-100 p-3 text-indigo-700">
              <ShieldCheck size={20} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {user.full_name || "Administrator"}
              </p>
              <p className="text-xs text-slate-400">Placement Team</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-400 transition hover:bg-red-500/10"
          >
            <LogOut size={19} />
            Sign out
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="min-w-0 flex-1">
        {/* HEADER */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenu(true)}
              className="text-slate-600 lg:hidden"
            >
              <Menu size={24} />
            </button>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{activePage}</h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Welcome back to PlaceSense Administration
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Notification */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen);
                  markNotificationsRead();
                }}
                className="relative rounded-xl border border-slate-200 p-3 text-slate-600 hover:bg-slate-50"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 top-14 z-50 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-bold">Notifications</h3>
                    <button
                      onClick={() => setNotificationsOpen(false)}
                      className="text-slate-400"
                    >
                      <X size={17} />
                    </button>
                  </div>

                  {notifications.map((note) => (
                    <div key={note.id} className="border-t border-slate-100 py-3">
                      <p className="text-sm font-semibold text-slate-800">
                        {note.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {note.message}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        {note.time}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Admin profile */}
            <div className="hidden items-center gap-3 sm:flex">
              <div className="rounded-full bg-indigo-100 p-2.5 text-indigo-600">
                <RoleIcon size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {user.full_name || "Administrator"}
                </p>
                <p className="text-xs capitalize text-slate-400">{user.role}</p>
              </div>
              <ChevronDown size={16} className="text-slate-400" />
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="p-5 md:p-8">
          {actionFeedback && (
            <div
              className={`mb-5 flex items-center justify-between rounded-xl border p-4 text-sm ${
                actionFeedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              <span>{actionFeedback.text}</span>
              <button onClick={() => setActionFeedback(null)}>
                <X size={16} />
              </button>
            </div>
          )}

          {activePage === "Dashboard" && renderDashboard()}

          {activePage === "Students" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-bold">Student Management</h2>
              <p className="mt-2 text-sm text-slate-500">
                Review student academic records and uploaded resumes.
              </p>

              <div className="mt-5 flex items-center gap-3 rounded-xl border p-3">
                <Search size={18} />
                <input
                  className="w-full outline-none"
                  placeholder="Search students by name, email, roll no, or branch..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="mt-5 space-y-3">
                {filteredStudents.map((student) => (
                  <div
                    key={student.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {student.full_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {student.email} · {student.branch || "Branch not set"} ·
                        CGPA: {student.graduation_cgpa ?? "—"}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {student.resume_id && (
                        <button
                          onClick={() => handleDownloadStudentResume(student)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <Download size={14} />
                          Resume
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedStudent(student)}
                        className="rounded-lg bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
                      >
                        View Profile
                      </button>
                    </div>
                  </div>
                ))}

                {!loadingData && filteredStudents.length === 0 && (
                  <p className="py-6 text-center text-sm text-slate-400">
                    No matching students found.
                  </p>
                )}
              </div>
            </div>
          )}

          {activePage === "Companies" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Company Verification & Management
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Approve company accounts before they can post placement drives.
                  </p>
                </div>

                <div className="flex gap-2">
                  {["all", "pending", "approved", "rejected"].map((status) => (
                    <button
                      key={status}
                      onClick={() => setCompanyFilter(status)}
                      className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                        companyFilter === status
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {filteredCompanies.map((company) => (
                  <div
                    key={company.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900">
                          {company.company_name || company.full_name}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            company.approval_status === "approved"
                              ? "bg-emerald-50 text-emerald-700"
                              : company.approval_status === "rejected"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {company.approval_status}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-slate-500">
                        Contact: {company.full_name} ({company.email})
                        {company.industry ? ` · ${company.industry}` : ""}
                        {company.hr_contact ? ` · HR: ${company.hr_contact}` : ""}
                      </p>

                      {company.website && (
                        <p className="mt-1 text-xs text-indigo-600">
                          {company.website}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {company.approval_status !== "approved" && (
                        <button
                          onClick={() =>
                            handleApprovalChange(company.id, "approved")
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 size={14} />
                          Approve
                        </button>
                      )}
                      {company.approval_status !== "rejected" && (
                        <button
                          onClick={() =>
                            handleApprovalChange(company.id, "rejected")
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                        >
                          <XCircle size={14} />
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {!loadingData && filteredCompanies.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-400">
                    No companies found in this category.
                  </p>
                )}
              </div>
            </div>
          )}

          {activePage === "Placement Drives" && (
            <DrivesManager
              role="admin"
              approvedCompanies={companies.filter(
                (c) => c.approval_status === "approved"
              )}
              onDrivesChanged={loadAdminData}
            />
          )}

          {activePage === "Analytics" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-white p-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Placement Analytics & Weak-Area Reports
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Track placement rate, rejection weak areas, skill gaps, and export CSV reports.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={exportStatusFilter}
                    onChange={(e) => setExportStatusFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="applied">Applied</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="selected">Selected</option>
                    <option value="rejected">Rejected</option>
                  </select>

                  <button
                    onClick={handleExportReport}
                    disabled={exportingCsv}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    <Download size={15} />
                    {exportingCsv ? "Exporting..." : "Export CSV Report"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border bg-white p-5">
                  <p className="text-xs text-slate-500">Placement Rate</p>
                  <h3 className="mt-2 text-3xl font-bold text-indigo-600">
                    {analytics?.placementRate ?? 0}%
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {analytics?.placedStudents ?? 0} of {analytics?.totalStudents ?? 0} students placed
                  </p>
                </div>
                <div className="rounded-2xl border bg-white p-5">
                  <p className="text-xs text-slate-500">Total Applications</p>
                  <h3 className="mt-2 text-3xl font-bold text-slate-900">
                    {analytics?.funnel?.total ?? 0}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {analytics?.funnel?.applied ?? 0} awaiting review
                  </p>
                </div>
                <div className="rounded-2xl border bg-white p-5">
                  <p className="text-xs text-slate-500">Shortlisted</p>
                  <h3 className="mt-2 text-3xl font-bold text-amber-600">
                    {analytics?.funnel?.shortlisted ?? 0}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">In interview rounds</p>
                </div>
                <div className="rounded-2xl border bg-white p-5">
                  <p className="text-xs text-slate-500">Selected / Rejected</p>
                  <h3 className="mt-2 text-3xl font-bold text-emerald-600">
                    {analytics?.funnel?.selected ?? 0}{" "}
                    <span className="text-lg text-red-500">
                      / {analytics?.funnel?.rejected ?? 0}
                    </span>
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">Offers vs rejections</p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Common Rejection Weak Areas */}
                <div className="rounded-2xl border bg-white p-6">
                  <h3 className="text-lg font-bold text-slate-900">
                    Most Common Weak Areas (Rejections)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Aggregated from rejection feedback across drives.
                  </p>

                  {(analytics?.weakAreas || []).length === 0 ? (
                    <p className="mt-5 text-sm text-slate-400">
                      No rejections recorded yet.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {analytics.weakAreas.map((w) => {
                        const maxCount = analytics.weakAreas[0]?.count || 1;
                        const pct = Math.round((w.count / maxCount) * 100);
                        return (
                          <div key={w.category}>
                            <div className="flex justify-between text-xs font-semibold text-slate-700">
                              <span>{w.category}</span>
                              <span>{w.count}</span>
                            </div>
                            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-red-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {(analytics?.recentRejections || []).length > 0 && (
                    <div className="mt-6 border-t pt-4">
                      <p className="text-xs font-bold text-slate-700">
                        Recent Rejection Feedback
                      </p>
                      <div className="mt-3 space-y-2">
                        {analytics.recentRejections.slice(0, 4).map((r) => (
                          <div
                            key={r.id}
                            className="rounded-xl bg-slate-50 p-3 text-xs"
                          >
                            <p className="font-semibold text-slate-800">
                              {r.student_name} · {r.company_name} ({r.role_title})
                            </p>
                            <p className="mt-1 text-red-700">
                              <strong>{r.rejection_category}:</strong>{" "}
                              {r.rejection_reason}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Top Missing Skills Across Open Drives */}
                <div className="rounded-2xl border bg-white p-6">
                  <h3 className="text-lg font-bold text-slate-900">
                    Top Missing Skills (Open Drives)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Skills most frequently lacking in student resumes for active drives.
                  </p>

                  {(analytics?.topMissingSkills || []).length === 0 ? (
                    <p className="mt-5 text-sm text-slate-400">
                      Create open drives with required skills to view skill gaps.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {analytics.topMissingSkills.map((item) => {
                        const maxCount = analytics.topMissingSkills[0]?.count || 1;
                        const pct = Math.round((item.count / maxCount) * 100);
                        return (
                          <div key={item.skill}>
                            <div className="flex justify-between text-xs font-semibold text-slate-700">
                              <span>{item.skill}</span>
                              <span>{item.count} student-drive gaps</span>
                            </div>
                            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-amber-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Drive-wise Summary Table */}
              <div className="rounded-2xl border bg-white p-6">
                <h3 className="text-lg font-bold text-slate-900">
                  Drive-wise Application Summary
                </h3>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead>
                      <tr className="border-b bg-slate-50 text-slate-500">
                        <th className="p-3">Drive</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Total Applied</th>
                        <th className="p-3">Shortlisted</th>
                        <th className="p-3">Selected</th>
                        <th className="p-3">Rejected</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(analytics?.driveStats || []).map((d) => (
                        <tr key={d.id} className="border-b border-slate-100">
                          <td className="p-3 font-semibold text-slate-800">
                            {d.company_name} — {d.role_title}
                          </td>
                          <td className="p-3 capitalize text-slate-600">
                            {d.status}
                          </td>
                          <td className="p-3">{d.total_applications}</td>
                          <td className="p-3 text-indigo-600 font-semibold">
                            {d.shortlisted}
                          </td>
                          <td className="p-3 text-emerald-600 font-semibold">
                            {d.selected}
                          </td>
                          <td className="p-3 text-red-600 font-semibold">
                            {d.rejected}
                          </td>
                        </tr>
                      ))}
                      {(analytics?.driveStats || []).length === 0 && (
                        <tr>
                          <td colSpan="6" className="p-6 text-center text-slate-400">
                            No drives created yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activePage === "Settings" && (
            <div className="rounded-2xl border bg-white p-8">
              <Settings size={40} className="text-indigo-600" />
              <h2 className="mt-4 text-xl font-bold">Admin Settings</h2>
              <p className="mt-2 text-sm text-slate-500">
                Administrator account: {user.email || user.full_name}
              </p>
              <button
                onClick={handleLogout}
                className="mt-6 rounded-xl bg-red-50 px-5 py-3 text-sm font-semibold text-red-600"
              >
                <LogOut size={16} className="mr-2 inline" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </main>

      {/* STUDENT PROFILE MODAL */}
      {selectedStudent && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Student Profile & AI Insights</h2>
              <button
                onClick={() => setSelectedStudent(null)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X />
              </button>
            </div>

            <div className="mt-6">
              <h3 className="text-lg font-bold">{selectedStudent.full_name}</h3>
              <p className="mt-1 text-sm text-slate-500">
                {selectedStudent.email}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Roll No / PRN</p>
                  <p className="mt-1 font-bold">
                    {selectedStudent.roll_no || "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Branch / Year</p>
                  <p className="mt-1 font-bold">
                    {selectedStudent.branch || "—"}
                    {selectedStudent.graduation_year
                      ? ` (${selectedStudent.graduation_year})`
                      : ""}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">10th / 12th %</p>
                  <p className="mt-1 font-bold">
                    {selectedStudent.tenth_percent ?? "—"}% /{" "}
                    {selectedStudent.twelfth_percent ?? "—"}%
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">CGPA / Backlogs</p>
                  <p className="mt-1 font-bold">
                    {selectedStudent.graduation_cgpa ?? "—"} /{" "}
                    {selectedStudent.active_backlogs ?? 0} backlogs
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-semibold text-slate-500">
                  ACTIVE RESUME
                </p>
                {selectedStudent.resume_id ? (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                    <span className="truncate text-sm font-medium text-slate-800">
                      {selectedStudent.resume_file_name}
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          handleAnalyzeStudentResume(selectedStudent)
                        }
                        disabled={analyzingId === selectedStudent.resume_id}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100 disabled:opacity-60"
                      >
                        <RefreshCw
                          size={14}
                          className={
                            analyzingId === selectedStudent.resume_id
                              ? "animate-spin"
                              : ""
                          }
                        />
                        Analyze
                      </button>
                      <button
                        onClick={() =>
                          handleDownloadStudentResume(selectedStudent)
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <Download size={14} />
                        Download
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-400">
                    No resume uploaded yet.
                  </p>
                )}
              </div>

              {/* AI Extracted Skills & Match */}
              <div className="mt-5 space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-slate-800">
                    Extracted Skills ({selectedStudent.skills.length})
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedStudent.skills.length > 0 ? (
                      selectedStudent.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400">
                        No extracted skills yet.
                      </p>
                    )}
                  </div>
                </div>

                {skillRequirements.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-emerald-50 p-4">
                      <p className="text-xs font-semibold text-emerald-700">
                        Matched ({selectedStudent.matchedSkills.length}/
                        {skillRequirements.length}) — {selectedStudent.matchPercentage}%
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {selectedStudent.matchedSkills.map((s) => (
                          <span
                            key={s}
                            className="rounded bg-white px-2 py-0.5 text-xs text-emerald-700"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl bg-red-50 p-4">
                      <p className="text-xs font-semibold text-red-700">
                        Missing Skills
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {selectedStudent.missingSkills.length > 0 ? (
                          selectedStudent.missingSkills.map((s) => (
                            <span
                              key={s}
                              className="rounded bg-white px-2 py-0.5 text-xs text-red-600"
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-emerald-700">
                            All matched!
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {(selectedStudent.projects || []).length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-800">
                      Projects
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                      {selectedStudent.projects.map((p, idx) => (
                        <li key={idx} className="rounded-lg bg-slate-50 p-2.5">
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(selectedStudent.experience || []).length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-800">
                      Experience
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                      {selectedStudent.experience.map((exp, idx) => (
                        <li key={idx} className="rounded-lg bg-slate-50 p-2.5">
                          {exp}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
