import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  LogOut,
  Save,
  BriefcaseBusiness,
  Users,
} from "lucide-react";
import {
  apiFetch,
  clearStoredAuth,
  getAuthToken,
  getDashboardPathForRole,
  getStoredUser,
  setStoredAuth,
} from "../api.js";

const initialProfile = {
  company_name: "",
  industry: "",
  website: "",
  hr_contact: "",
  description: "",
};

export default function CompanyDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(initialProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  useEffect(() => {
    const token = getAuthToken();
    const stored = getStoredUser();

    if (!token || !stored) {
      navigate("/login", { replace: true });
      return;
    }

    if (String(stored.role).toLowerCase() !== "company") {
      navigate(getDashboardPathForRole(stored.role), { replace: true });
      return;
    }

    async function loadCompany() {
      try {
        const data = await apiFetch("/api/company/profile");
        const company = data.company;
        if (!company) {
          throw new Error("Company profile not found.");
        }

        const updatedUser = {
          id: company.id,
          full_name: company.full_name,
          email: company.email,
          role: company.role,
          approval_status: company.approval_status,
        };
        setUser(updatedUser);
        setStoredAuth(null, updatedUser);

        setProfile({
          company_name: company.company_name || company.full_name || "",
          industry: company.industry || "",
          website: company.website || "",
          hr_contact: company.hr_contact || "",
          description: company.description || "",
        });
      } catch (error) {
        if (error.status === 401) {
          clearStoredAuth();
          navigate("/login", { replace: true });
          return;
        }
        setStatusMessage({ type: "error", text: error.message });
      } finally {
        setLoading(false);
      }
    }

    loadCompany();
  }, [navigate]);

  function handleLogout() {
    clearStoredAuth();
    navigate("/login", { replace: true });
  }

  async function handleSaveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setStatusMessage(null);

    try {
      const data = await apiFetch("/api/company/profile", {
        method: "PUT",
        body: JSON.stringify(profile),
      });
      setStatusMessage({
        type: "success",
        text: data.message || "Company profile saved.",
      });
    } catch (error) {
      setStatusMessage({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading Company Portal...
      </main>
    );
  }

  if (!user) return null;

  const approval = user.approval_status || "pending";
  const isApproved = approval === "approved";
  const isRejected = approval === "rejected";

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b bg-white px-5 py-4 shadow-sm md:px-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Building2 size={32} className="text-indigo-600" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">PlaceSense</h1>
              <p className="text-xs text-slate-500">Company Recruiter Portal</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                isApproved
                  ? "bg-emerald-50 text-emerald-700"
                  : isRejected
                  ? "bg-red-50 text-red-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {isApproved ? (
                <CheckCircle2 size={14} />
              ) : isRejected ? (
                <AlertTriangle size={14} />
              ) : (
                <Clock size={14} />
              )}
              {isApproved
                ? "Approved"
                : isRejected
                ? "Rejected"
                : "Pending Approval"}
            </span>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
            >
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 md:px-10">
        {!isApproved && (
          <div
            className={`mb-6 flex items-start gap-3 rounded-2xl border p-5 ${
              isRejected
                ? "border-red-200 bg-red-50 text-red-800"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            {isRejected ? (
              <AlertTriangle className="mt-0.5 shrink-0" size={20} />
            ) : (
              <Clock className="mt-0.5 shrink-0" size={20} />
            )}
            <div>
              <h2 className="font-semibold">
                {isRejected
                  ? "Company Account Rejected"
                  : "Pending Placement Admin Approval"}
              </h2>
              <p className="mt-1 text-sm opacity-90">
                {isRejected
                  ? "Your registration was rejected by the placement cell. Please contact the Placement Admin for details."
                  : "You can complete your company profile below while waiting. Posting drives and viewing candidate resumes will unlock as soon as the Placement Admin approves your account."}
              </p>
            </div>
          </div>
        )}

        <section className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-900 to-indigo-700 p-8 text-white shadow-lg">
          <p className="text-xs font-semibold tracking-widest text-indigo-200">
            RECRUITER WORKSPACE
          </p>
          <h2 className="mt-2 text-3xl font-bold">
            Welcome, {profile.company_name || user.full_name}
          </h2>
          <p className="mt-2 text-sm text-indigo-100">
            Signed in as {user.email}
          </p>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm lg:col-span-2"
          >
            <h3 className="text-xl font-bold text-slate-900">Company Profile</h3>
            <p className="mt-1 text-sm text-slate-500">
              Keep your organization details updated for placement cell review.
            </p>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  value={profile.company_name}
                  onChange={(e) =>
                    setProfile((prev) => ({ ...prev, company_name: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Industry
                </label>
                <input
                  type="text"
                  placeholder="e.g. IT Services, FinTech"
                  value={profile.industry}
                  onChange={(e) =>
                    setProfile((prev) => ({ ...prev, industry: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Website
                </label>
                <input
                  type="url"
                  placeholder="https://company.com"
                  value={profile.website}
                  onChange={(e) =>
                    setProfile((prev) => ({ ...prev, website: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  HR Contact / Phone
                </label>
                <input
                  type="text"
                  placeholder="Recruiter name or phone number"
                  value={profile.hr_contact}
                  onChange={(e) =>
                    setProfile((prev) => ({ ...prev, hr_contact: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  About Company
                </label>
                <textarea
                  rows={4}
                  placeholder="Brief description of your organization and hiring focus..."
                  value={profile.description}
                  onChange={(e) =>
                    setProfile((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {statusMessage && (
              <p
                className={`mt-5 rounded-xl border p-3 text-sm ${
                  statusMessage.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {statusMessage.text}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save Company Profile"}
            </button>
          </form>

          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <BriefcaseBusiness className="text-indigo-600" size={26} />
              <h4 className="mt-4 font-bold text-slate-900">Placement Drives</h4>
              <p className="mt-2 text-sm text-slate-500">
                {isApproved
                  ? "Your account is approved! Drive creation and eligibility rules will be enabled in Module 3."
                  : "Available once your company account is approved by the Placement Admin."}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <Users className="text-purple-600" size={26} />
              <h4 className="mt-4 font-bold text-slate-900">Candidate Shortlisting</h4>
              <p className="mt-2 text-sm text-slate-500">
                Review eligible student applications, skill matches, and resumes in Modules 3 & 4.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
