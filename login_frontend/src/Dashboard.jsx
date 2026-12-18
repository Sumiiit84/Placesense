
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  BrainCircuit, LogOut, GraduationCap, ShieldCheck, Building2, LayoutDashboard, Users,
  Search, Bell, BriefcaseBusiness, ChartNoAxesCombined, Settings, Menu, X, Filter,
  ArrowUpRight, TrendingUp, CalendarDays, UserCheck, CheckCircle2, Clock, AlertCircle,
  ChevronDown, FileText, SearchCheck,
  Target, CircleCheck,
} from "lucide-react";

const roleIcon = {
  student: GraduationCap,
  admin: ShieldCheck,
  company: Building2,
};

// This is a now Demo data
const demoStudents = [
  {
    id: 1,
    full_name: "Rahul Sharma",
    email: "rahul@gmail.com",
    course: "MCA",
    skills: ["Python", "React", "SQL", "Java"],
    cgpa: 8.5,
    status: "Active",
  },
  {
    id: 2,
    full_name: "Priya Patil",
    email: "priya@gmail.com",
    course: "MCA",
    skills: ["Python", "Machine Learning", "SQL"],
    cgpa: 9.1,
    status: "Active",
  },
  {
    id: 3,
    full_name: "Amit Joshi",
    email: "amit@gmail.com",
    course: "MCA",
    skills: ["Java", "Spring Boot", "MySQL"],
    cgpa: 7.8,
    status: "Active",
  },
  {
    id: 4,
    full_name: "Sneha Kulkarni",
    email: "sneha@gmail.com",
    course: "MCA",
    skills: ["React", "JavaScript", "Node.js", "MongoDB"],
    cgpa: 8.7,
    status: "Active",
  },
  {
    id: 5,
    full_name: "Akash More",
    email: "akash@gmail.com",
    course: "MCA",
    skills: ["Python", "Django", "PostgreSQL"],
    cgpa: 8.2,
    status: "Active",
  },
];

export default function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [requiredSkills, setRequiredSkills] = useState(
    "Python, SQL, React"
  );

  const [minimumCgpa, setMinimumCgpa] = useState("7.0");

  const [students] = useState(demoStudents);

  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: "New student registration",
      message: "New student profiles require review.",
      time: "Today",
      unread: true,
    },
    {
      id: 2,
      title: "Company verification",
      message: "A company account is awaiting verification.",
      time: "Today",
      unread: true,
    },
    {
      id: 3,
      title: "Placement drive",
      message: "A placement drive deadline is approaching.",
      time: "Yesterday",
      unread: true,
    },
  ]);

  useEffect(() => {
    const stored = sessionStorage.getItem("placesense_user");

    if (!stored) {
      navigate("/login", { replace: true });
      return;
    }

    try {
      const parsedUser = JSON.parse(stored);

      if (parsedUser.role !== "admin") {
        if (parsedUser.role === "student") {
          navigate("/student/dashboard", { replace: true });
        } else if (parsedUser.role === "company") {
          navigate("/company/dashboard", { replace: true });
        } else {
          navigate("/login", { replace: true });
        }
        return;
      }

      setUser(parsedUser);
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

  const skillRequirements = requiredSkills
    .split(",")
    .map(skill => skill.trim().toLowerCase())
    .filter(Boolean);

  const filteredStudents = useMemo(() => {
    return students.map(student => {
      const matchedSkills = skillRequirements.filter(required =>
        student.skills.some(
          skill => skill.toLowerCase() === required
        )
      );

      const missingSkills = skillRequirements.filter(
        required => !matchedSkills.includes(required)
      );

      const matchPercentage = skillRequirements.length
        ? Math.round(
            (matchedSkills.length / skillRequirements.length) * 100
          )
        : 0;

      const isEligible =
        student.cgpa >= Number(minimumCgpa);

      return {
        ...student,
        matchedSkills,
        missingSkills,
        matchPercentage,
        isEligible,
      };
    }).filter(student => {
      const query = search.toLowerCase();

      return (
        student.full_name.toLowerCase().includes(query) ||
        student.email.toLowerCase().includes(query) ||
        student.skills.some(skill =>
          skill.toLowerCase().includes(query)
        )
      );
    }).sort(
      (a, b) => b.matchPercentage - a.matchPercentage
    );
  }, [students, search, requiredSkills, minimumCgpa]);

  const stats = [
    {
      title: "Total Students",
      value: "450",
      change: "+12 this month",
      icon: GraduationCap,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Placed Students",
      value: "186",
      change: "41.3% placement rate",
      icon: UserCheck,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Registered Companies",
      value: "32",
      change: "+4 new companies",
      icon: Building2,
      color: "bg-amber-50 text-amber-600",
    },
    {
      title: "Active Drives",
      value: "08",
      change: "03 closing soon",
      icon: BriefcaseBusiness,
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

  const unreadCount = notifications.filter(
    notification => notification.unread
  ).length;

  function markNotificationsRead() {
    setNotifications(prev =>
      prev.map(item => ({ ...item, unread: false }))
    );
  }

  function renderDashboard() {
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
              Welcome to PlaceSense Administration.
              Monitor student profiles, discover talent and
              manage placement activities from one place.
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

        {/* Smart Search */}
        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <SearchCheck className="text-indigo-600" size={23} />
                <h2 className="text-xl font-bold text-slate-900">
                  Smart Talent Finder
                </h2>
              </div>

              <p className="mt-2 text-sm text-black-500">
                Find students based on company requirements and skill matching.
              </p>
            </div>

            <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600">
              <BrainCircuit size={14} className="mr-1 inline" />
              Smart Matching
            </span>
          </div>

          {/* Search input */}
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 focus-within:border-indigo-500">
            <Search size={20} className="text-slate-400" />

            <input
              type="text"
              placeholder="Search student by name, email or skills..."
              className="w-full bg-transparent text-sm outline-none"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* Requirements */}
          <div className="mt-5 rounded-xl bg-slate-50 p-4">
            <h3 className="mb-3 text-sm font-semibold text-slate-700">
              Company Requirements
            </h3>

            <label className="mb-2 block text-xs text-black-500">
              Required Skills
            </label>

            <input
              value={requiredSkills}
              onChange={e => setRequiredSkills(e.target.value)}
              placeholder="Python, SQL, React"
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-xs text-slate-500">
                  Minimum CGPA
                </label>

                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  value={minimumCgpa}
                  onChange={e => setMinimumCgpa(e.target.value)}
                  className="mt-1 w-24 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {skillRequirements.map(skill => (
                  <span
                    key={skill}
                    className="rounded-md bg-indigo-100 px-3 py-1.5 text-xs font-medium capitalize text-indigo-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="mt-6 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">
              Matching Students
            </h3>

            <span className="text-xs text-slate-500">
              {filteredStudents.length} results
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <th className="p-4">Student</th>
                  <th className="p-4">Skills</th>
                  <th className="p-4">Matched Skills</th>
                  <th className="p-4">Match Score</th>
                  <th className="p-4">CGPA</th>
                  <th className="p-4">Eligibility</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map(student => (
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
                      </p>
                    </td>

                    <td className="max-w-48 whitespace-normal p-4 text-slate-600">
                      {student.skills.join(", ")}
                    </td>

                    <td className="p-4">
                      <div className="flex flex-wrap gap-1">
                        {student.matchedSkills.map(skill => (
                          <span
                            key={skill}
                            className="rounded bg-emerald-50 px-2 py-1 text-emerald-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-indigo-600"
                            style={{
                              width: `${student.matchPercentage}%`,
                            }}
                          />
                        </div>

                        <strong className="text-indigo-600">
                          {student.matchPercentage}%
                        </strong>
                      </div>
                    </td>

                    <td className="p-4 font-semibold">
                      {student.cgpa}
                    </td>

                    <td className="p-4">
                      <span className={`rounded-md px-2 py-1 ${
                        student.isEligible
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-600"
                      }`}>
                        {student.isEligible ? "Eligible" : "Not eligible"}
                      </span>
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

                {filteredStudents.length === 0 && (
                  <tr>
                    <td
                      colSpan="7"
                      className="p-8 text-center text-slate-400"
                    >
                      No matching students found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent Activity and Placement */}
        <section className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-2">

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-lg font-bold text-slate-900">
              Recent Activity
            </h3>

            {[
              {
                title: "New student registration",
                desc: "Student profile submitted",
                icon: Users,
              },
              {
                title: "Company verification",
                desc: "New company awaiting approval",
                icon: Building2,
              },
              {
                title: "Placement drive updated",
                desc: "New drive information added",
                icon: CalendarDays,
              },
            ].map((activity, index) => {
              const Icon = activity.icon;

              return (
                <div
                  key={index}
                  className="flex items-center gap-4 border-b border-slate-100 py-4 last:border-0"
                >
                  <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                    <Icon size={20} />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {activity.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {activity.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-lg font-bold text-slate-900">
              Placement Overview
            </h3>

            <h2 className="mt-6 text-4xl font-bold text-indigo-600">
              41.3%
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Students placed this academic year
            </p>

            <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600"
                style={{ width: "41.3%" }}
              />
            </div>

            <div className="mt-4 flex justify-between text-xs text-slate-500">
              <span>186 Placed</span>
              <span>450 Total Students</span>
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
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-950 px-4 py-6 text-white transition-transform duration-300 lg:static lg:translate-x-0 ${
        mobileMenu ? "translate-x-0" : "-translate-x-full"
      }`}>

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
          {navigation.map(item => {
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
              <p className="text-xs text-slate-400">
                Placement Team
              </p>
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
              <h1 className="text-xl font-bold text-slate-900">
                {activePage}
              </h1>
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

                  {notifications.map(note => (
                    <div
                      key={note.id}
                      className="border-t border-slate-100 py-3"
                    >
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

                  {notifications.length === 0 && (
                    <p className="py-4 text-center text-sm text-slate-400">
                      No notifications.
                    </p>
                  )}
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
                <p className="text-xs capitalize text-slate-400">
                  {user.role}
                </p>
              </div>

              <ChevronDown size={16} className="text-slate-400" />
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="p-5 md:p-8">

          {activePage === "Dashboard" && renderDashboard()}

          {activePage === "Students" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-bold">Student Management</h2>
              <p className="mt-2 text-sm text-slate-500">
                Search and review student profiles.
              </p>

              <div className="mt-5 flex items-center gap-3 rounded-xl border p-3">
                <Search size={18} />
                <input
                  className="w-full outline-none"
                  placeholder="Search students..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              <div className="mt-5 space-y-3">
                {filteredStudents.map(student => (
                  <div
                    key={student.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
                  >
                    <div>
                      <p className="font-semibold">
                        {student.full_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {student.email}
                      </p>
                      <p className="mt-1 text-xs text-indigo-600">
                        {student.skills.join(", ")}
                      </p>
                    </div>

                    <button
                      onClick={() => setSelectedStudent(student)}
                      className="rounded-lg bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-600"
                    >
                      View Profile
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activePage === "Companies" && (
            <div className="rounded-2xl border bg-white p-8">
              <Building2 size={40} className="text-indigo-600" />
              <h2 className="mt-4 text-xl font-bold">
                Company Management
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Manage company registrations, verification and company profiles.
              </p>
              <p className="mt-4 text-sm font-semibold text-amber-600">
                Company API integration pending.
              </p>
            </div>
          )}

          {activePage === "Placement Drives" && (
            <div className="rounded-2xl border bg-white p-8">
              <BriefcaseBusiness size={40} className="text-indigo-600" />
              <h2 className="mt-4 text-xl font-bold">
                Placement Drive Management
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Manage placement opportunities, eligibility criteria and application deadlines.
              </p>
              <p className="mt-4 text-sm font-semibold text-amber-600">
                Placement drive API integration pending.
              </p>
            </div>
          )}

          {activePage === "Analytics" && (
            <div className="rounded-2xl border bg-white p-8">
              <ChartNoAxesCombined size={40} className="text-indigo-600" />
              <h2 className="mt-4 text-xl font-bold">
                Placement Analytics
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Track placement percentages, student skill distribution and company hiring activity.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-indigo-50 p-5">
                  <p className="text-xs text-slate-500">Total Students</p>
                  <h3 className="mt-2 text-2xl font-bold">450</h3>
                </div>
                <div className="rounded-xl bg-emerald-50 p-5">
                  <p className="text-xs text-slate-500">Placed Students</p>
                  <h3 className="mt-2 text-2xl font-bold">186</h3>
                </div>
                <div className="rounded-xl bg-amber-50 p-5">
                  <p className="text-xs text-slate-500">Placement Rate</p>
                  <h3 className="mt-2 text-2xl font-bold">41.3%</h3>
                </div>
              </div>
            </div>
          )}

          {activePage === "Settings" && (
            <div className="rounded-2xl border bg-white p-8">
              <Settings size={40} className="text-indigo-600" />
              <h2 className="mt-4 text-xl font-bold">
                Admin Settings
              </h2>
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
          <div className="w-full max-w-lg rounded-2xl bg-white p-7 shadow-2xl">

            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">
                Student Profile
              </h2>

              <button
                onClick={() => setSelectedStudent(null)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X />
              </button>
            </div>

            <div className="mt-6">
              <h3 className="text-lg font-bold">
                {selectedStudent.full_name}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {selectedStudent.email}
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Course</p>
                  <p className="mt-1 font-bold">
                    {selectedStudent.course}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">CGPA</p>
                  <p className="mt-1 font-bold">
                    {selectedStudent.cgpa}
                  </p>
                </div>
              </div>

              <h3 className="mt-6 font-semibold">All Skills</h3>

              <div className="mt-3 flex flex-wrap gap-2">
                {selectedStudent.skills.map(skill => (
                  <span
                    key={skill}
                    className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>

              <h3 className="mt-6 font-semibold text-emerald-700">
                Matched Skills
              </h3>

              <div className="mt-2 flex flex-wrap gap-2">
                {selectedStudent.matchedSkills.map(skill => (
                  <span
                    key={skill}
                    className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700"
                  >
                    <CheckCircle2 size={13} className="mr-1 inline" />
                    {skill}
                  </span>
                ))}
              </div>

              <h3 className="mt-5 font-semibold text-red-600">
                Missing Skills
              </h3>

              <div className="mt-2 flex flex-wrap gap-2">
                {selectedStudent.missingSkills.map(skill => (
                  <span
                    key={skill}
                    className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600"
                  >
                    {skill}
                  </span>
                ))}
                {selectedStudent.missingSkills.length === 0 && (
                  <p className="text-sm text-emerald-600">
                    All required skills matched!
                  </p>
                )}
              </div>

              <div className="mt-6 rounded-xl bg-indigo-50 p-4">
                <p className="text-xs font-medium text-indigo-700">
                  Overall Skill Match
                </p>

                <h2 className="mt-2 text-3xl font-bold text-indigo-700">
                  {selectedStudent.matchPercentage}%
                </h2>
              </div>

              <p className="mt-4 text-xs text-slate-400">
                Eligibility: {selectedStudent.isEligible
                  ? "Meets minimum CGPA requirement"
                  : "Does not meet minimum CGPA requirement"}
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
