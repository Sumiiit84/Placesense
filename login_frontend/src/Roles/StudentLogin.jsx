
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, LogOut } from "lucide-react";

export default function Student() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const stored = sessionStorage.getItem("placesense_user");

    if (!stored) {
      navigate("/login", { replace: true });
      return;
    }

    const loggedInUser = JSON.parse(stored);

    if (loggedInUser.role?.toLowerCase() !== "student") {
      navigate("/dashboard", { replace: true });
      return;
    }

    setUser(loggedInUser);
  }, [navigate]);

  function handleLogout() {
    localStorage.removeItem("placesense_token");
    sessionStorage.removeItem("placesense_token");
    sessionStorage.removeItem("placesense_user");

    navigate("/login", { replace: true });
  }

  if (!user) return null;

  return (
    <main className="min-h-screen bg-slate-100 p-8">

      <header className="flex items-center justify-between rounded-2xl bg-white p-6 shadow">

        <div className="flex items-center gap-3">
          <GraduationCap size={35} className="text-indigo-600" />

          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Student Dashboard
            </h1>

            <p className="text-sm text-slate-500">
              Welcome to PlaceSense
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2 text-red-600 hover:bg-red-100"
        >
          <LogOut size={18} />
          Logout
        </button>

      </header>

      <section className="mt-8 rounded-2xl bg-white p-8 shadow">

        <h2 className="text-xl font-bold text-slate-800">
          Welcome, {user.full_name || "Student"}!
        </h2>

        <p className="mt-2 text-slate-500">
          You have successfully logged into your student portal.
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-3">

          <div className="rounded-xl bg-indigo-50 p-6">
            <h3 className="font-semibold text-indigo-700">
              Placement Drives
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Explore available placement opportunities.
            </p>
          </div>

          <div className="rounded-xl bg-purple-50 p-6">
            <h3 className="font-semibold text-purple-700">
              Resume Insights
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Analyze and improve your resume.
            </p>
          </div>

          <div className="rounded-xl bg-green-50 p-6">
            <h3 className="font-semibold text-green-700">
              Career Readiness
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Track your career preparation.
            </p>
          </div>

        </div>

      </section>

    </main>
  );
}
