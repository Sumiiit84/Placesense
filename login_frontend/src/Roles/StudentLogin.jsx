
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
  X,
  Menu
} from "lucide-react";

export default function Student() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [user, setUser] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [resume, setResume] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);

  // Demo notifications - later connect with backend
  const [notifications] = useState([
    {
      id: 1,
      title: "New Placement Announcement",
      message: "A new company placement drive has been announced.",
      time: "Recently",
      unread: true
    },
    {
      id: 2,
      title: "Resume Reminder",
      message: "Upload your latest resume to your profile.",
      time: "Today",
      unread: true
    },
    {
      id: 3,
      title: "Placement Updates",
      message: "Keep checking for upcoming placement opportunities.",
      time: "Today",
      unread: false
    }
  ]);

  useEffect(() => {
    const stored = sessionStorage.getItem("placesense_user");

    if (!stored) {
      navigate("/login", { replace: true });
      return;
    }

    try {
      const loggedInUser = JSON.parse(stored);

      if (loggedInUser.role?.toLowerCase() !== "student") {
        navigate("/dashboard", { replace: true });
        return;
      }

      setUser(loggedInUser);
    } catch {
      sessionStorage.removeItem("placesense_user");
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  function handleLogout() {
    localStorage.removeItem("placesense_token");
    sessionStorage.removeItem("placesense_token");
    sessionStorage.removeItem("placesense_user");

    navigate("/login", { replace: true });
  }

  function handleResumeUpload(event) {
    const file = event.target.files[0];

    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Please upload a PDF or DOCX file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("File size must be below 5 MB.");
      event.target.value = "";
      return;
    }

    setResume(file);
  }

  if (!user) return null;

  return (
    <main className="min-h-screen bg-slate-50">

      {/* NAVBAR */}
      <header className="sticky top-0 z-40 border-b bg-white px-5 py-4 shadow-sm md:px-10">

        <div className="flex items-center justify-between">

          <div className="flex items-center gap-3">
            <GraduationCap size={35} className="text-indigo-600" />

            <div>
              <h1 className="text-xl font-bold text-slate-900">
                PlaceSense
              </h1>
              <p className="text-xs text-slate-500">
                Student Placement Portal
              </p>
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

                {notifications.some(n => n.unread) && (
                  <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-red-500" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-14 w-80 rounded-2xl border bg-white p-4 shadow-xl">

                  <div className="mb-4 flex justify-between">
                    <h3 className="font-bold text-slate-800">
                      Notifications
                    </h3>
                    <button onClick={() => setShowNotifications(false)}>
                      <X size={18} />
                    </button>
                  </div>

                  {notifications.map(item => (
                    <div key={item.id} className="border-b py-3 last:border-0">
                      <div className="flex items-start gap-2">
                        <span className={`mt-1.5 h-2 w-2 rounded-full ${
                          item.unread ? "bg-indigo-600" : "bg-slate-300"
                        }`} />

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
                      <p className="text-xs text-slate-500">
                        Student Account
                      </p>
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

          <p className="text-sm text-indigo-200">
            STUDENT DASHBOARD
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            Welcome, {user.full_name || "Student"}!
          </h2>

          <p className="mt-3 max-w-xl text-sm text-indigo-100">
            Your career journey starts here. Explore placement
            opportunities, manage your resume and prepare for
            your dream career.
          </p>

        </section>

        {/* OVERVIEW CARDS */}
        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <BriefcaseBusiness className="text-indigo-600" size={28} />
              <TrendingUp className="text-green-500" size={20} />
            </div>
            <h3 className="mt-5 font-semibold text-slate-800">
              Placement Opportunities
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Stay updated with new company placement drives.
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <BrainCircuit className="text-purple-600" size={28} />
            <h3 className="mt-5 font-semibold text-slate-800">
              AI Resume Insights
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Discover your strengths and improve your resume.
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <TrendingUp className="text-green-600" size={28} />
            <h3 className="mt-5 font-semibold text-slate-800">
              Career Readiness
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Monitor your preparation for placement.
            </p>
          </div>

        </section>

        {/* RESUME UPLOAD */}
        <section className="mt-8 rounded-2xl border bg-white p-7 shadow-sm">

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-3">
              <FileText className="text-indigo-600" size={25} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-800">
                My Resume
              </h2>
              <p className="text-sm text-slate-500">
                Upload and manage your latest resume.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 p-8 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100">
              <Upload size={28} className="text-indigo-600" />
            </div>

            <h3 className="mt-4 font-semibold text-slate-800">
              {resume ? "Resume Selected Successfully" : "Upload Your Resume"}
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
              onClick={() => fileInputRef.current.click()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Upload size={17} />
              {resume ? "Replace Resume" : "Choose Resume"}
            </button>

            {resume && (
              <div className="mx-auto mt-5 flex max-w-md items-center justify-between rounded-xl border bg-white p-4 text-left">

                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="shrink-0 text-indigo-600" size={25} />

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {resume.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(resume.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>

                <CheckCircle className="shrink-0 text-green-500" size={22} />

              </div>
            )}

          </div>
        </section>

        {/* QUICK INFORMATION */}
        <section className="mt-8 rounded-2xl border bg-white p-7 shadow-sm">

          <h2 className="text-xl font-bold text-slate-800">
            Placement Updates
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Important announcements from your placement team
            will appear here.
          </p>

          <div className="mt-5 flex items-center gap-3 rounded-xl bg-slate-50 p-5">
            <Bell className="shrink-0 text-indigo-600" size={25} />
            <p className="text-sm text-slate-600">
              You will receive company announcements, interview
              schedules and placement-related updates here.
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
