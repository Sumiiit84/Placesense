import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDownUp, ArrowRight, Bell, BriefcaseBusiness, Building2, CalendarDays,
  Check, CheckCircle2, ChevronDown, CircleHelp, ClipboardList, FileText,
  GraduationCap, LayoutDashboard, LogOut, Mail, Menu, MessageSquare,
  Plus, Search, ShieldCheck, Sparkles, Users, X,
} from "lucide-react";

const roleMenus = {
  Company: ["Dashboard", "Company Profile", "Create Drive", "My Drives", "Eligible Students", "Applications", "Communication"],
  Student: ["Dashboard", "My Profile & Resume", "Eligible Drives", "My Applications", "Interview Schedule", "Announcements"],
  Admin: ["Dashboard", "Manage Companies", "Placement Drives", "Student Directory", "Eligibility & Analytics", "Communications"],
};

const initialDrives = [
  { title: "Software Developer", company: "TCS", ctc: "10 LPA", date: "15 Oct 2026", applications: 124, status: "Active" },
  { title: "System Engineer", company: "Infosys", ctc: "4.5 LPA", date: "12 Oct 2026", applications: 98, status: "Active" },
  { title: "Associate Consultant", company: "Capgemini", ctc: "5 LPA", date: "15 Oct 2026", applications: 76, status: "Active" },
];

const studentDrives = [
  { title: "Software Developer", company: "TCS", ctc: "10 LPA", date: "15 Oct 2026", skills: "Java · DSA · SQL" },
  { title: "Graduate Engineer Trainee", company: "Infosys", ctc: "6.5 LPA", date: "18 Oct 2026", skills: "Python · Communication" },
  { title: "Associate Consultant", company: "Capgemini", ctc: "5 LPA", date: "21 Oct 2026", skills: "SQL · Problem solving" },
];

const approvals = [
  { company: "Northstar Systems", type: "Company registration", submitted: "Today, 10:24 AM", initials: "NS" },
  { company: "Data Analyst · Wipro", type: "Placement drive", submitted: "Yesterday", initials: "W" },
  { company: "Cloud Support Associate · HCL", type: "Placement drive", submitted: "14 Oct 2026", initials: "H" },
];

const iconByName = {
  Dashboard: LayoutDashboard,
  "Company Profile": Building2,
  "Create Drive": Plus,
  "My Drives": BriefcaseBusiness,
  "Eligible Students": GraduationCap,
  Applications: ClipboardList,
  Communication: MessageSquare,
  "My Profile & Resume": FileText,
  "Eligible Drives": BriefcaseBusiness,
  "My Applications": ClipboardList,
  "Interview Schedule": CalendarDays,
  Announcements: Bell,
  "Manage Companies": Building2,
  "Placement Drives": BriefcaseBusiness,
  "Student Directory": Users,
  "Eligibility & Analytics": CheckCircle2,
  Communications: MessageSquare,
};

const kpis = {
  Company: [
    { label: "Active Drives", value: "3", Icon: BriefcaseBusiness, tone: "violet" },
    { label: "Total Applications", value: "124", Icon: FileText, tone: "blue" },
    { label: "Eligible Students", value: "58", Icon: GraduationCap, tone: "green" },
    { label: "Total Shortlisted", value: "18", Icon: CheckCircle2, tone: "amber" },
  ],
  Student: [
    { label: "Eligible Drives", value: "6", Icon: BriefcaseBusiness, tone: "blue" },
    { label: "Applied Drives", value: "4", Icon: FileText, tone: "violet" },
    { label: "Shortlisted", value: "2", Icon: CheckCircle2, tone: "green" },
    { label: "CGPA / Profile Score", value: "8.4 / 82%", Icon: GraduationCap, tone: "amber" },
  ],
  Admin: [
    { label: "Total Students", value: "245", Icon: GraduationCap, tone: "blue" },
    { label: "Partner Companies", value: "18", Icon: Building2, tone: "green" },
    { label: "Active Drives", value: "12", Icon: BriefcaseBusiness, tone: "violet" },
    { label: "Placement Rate", value: "72%", Icon: CheckCircle2, tone: "amber" },
  ],
};

function getDisplayName(role, user) {
  if (role === "Company") return user?.company_name || user?.full_name || "TechCorp";
  if (role === "Admin") return user?.full_name || "Placement Cell";
  return user?.full_name || "Sumeet Dongare";
}

function StatCard({ item }) {
  return (
    <article className="ps-stat-card">
      <div className={`ps-stat-icon ${item.tone}`}><item.Icon size={20} strokeWidth={2.1} /></div>
      <p>{item.label}</p>
      <strong>{item.value}</strong>
    </article>
  );
}

function StatusPill({ children, tone = "green" }) {
  return <span className={`ps-status ${tone}`}>{children}</span>;
}

function PageHeading({ title, subtitle, action }) {
  return <div className="ps-page-heading"><div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>;
}

function CompanyHome({ drives, onCreate, onNavigate, query }) {
  const visibleDrives = drives.filter((drive) => `${drive.title} ${drive.company} ${drive.ctc}`.toLowerCase().includes(query.toLowerCase()));
  return <>
    <PageHeading title="Company Dashboard" subtitle="Welcome back, TechCorp" />
    <div className="ps-kpi-grid">{kpis.Company.map((item) => <StatCard key={item.label} item={item} />)}</div>
    <div className="ps-columns company-columns">
      <section className="ps-card ps-recent-card">
        <div className="ps-card-heading"><h2>Your Recent Drives</h2><button className="ps-text-button" onClick={() => onNavigate("My Drives")}>View all <ArrowRight size={15} /></button></div>
        <div className="ps-drive-stack">{visibleDrives.map((drive) => <article className="ps-drive-card" key={drive.title}>
          <div><h3>{drive.title}</h3><p className="ps-drive-company">{drive.ctc} <span>·</span> {drive.company}</p><p className="ps-drive-meta">{drive.date}</p><p className="ps-drive-meta">{drive.applications} Applications</p></div>
          <StatusPill>{drive.status}</StatusPill>
        </article>)}{visibleDrives.length === 0 && <div className="ps-empty-state">No drives match “{query}”. Try another search.</div>}</div>
      </section>
      <section className="ps-card ps-quick-card"><h2>Quick Actions</h2>
        <button className="ps-action-button" onClick={onCreate}><Plus /><span>Create New Drive</span><ArrowRight className="ps-action-arrow" /></button>
        <button className="ps-action-button" onClick={() => onNavigate("Eligible Students")}><GraduationCap /><span>View Eligible Students</span><ArrowRight className="ps-action-arrow" /></button>
        <button className="ps-action-button" onClick={() => onNavigate("Company Profile")}><Users /><span>Manage Profile</span><ArrowRight className="ps-action-arrow" /></button>
        <div className="ps-tip"><Sparkles size={17} /><div><strong>Hiring insight</strong><p>Your developer drive has 26 new applications this week.</p></div></div>
      </section>
    </div>
  </>;
}

function StudentHome({ applied, onApply, onNavigate, query }) {
  const filtered = studentDrives.filter((drive) => `${drive.title} ${drive.company} ${drive.skills}`.toLowerCase().includes(query.toLowerCase()));
  return <>
    <PageHeading title="Good morning, Sumeet!" subtitle="Here's your placement overview" action={<button className="ps-outline-button" onClick={() => onNavigate("My Profile & Resume")}><FileText size={16} /> Complete profile</button>} />
    <div className="ps-kpi-grid">{kpis.Student.map((item) => <StatCard key={item.label} item={item} />)}</div>
    <div className="ps-columns student-columns">
      <section className="ps-card ps-student-drives"><div className="ps-card-heading"><div><h2>Eligible drives</h2><p className="ps-section-note">Opportunities that match your profile</p></div><span className="ps-count-pill">{filtered.length} matches</span></div>
        {filtered.length ? filtered.map((drive) => <article className="ps-student-drive" key={drive.title}><div className="ps-company-mark">{drive.company.slice(0, 1)}</div><div className="ps-student-drive-info"><h3>{drive.title}</h3><p>{drive.company} <span>·</span> {drive.ctc}</p><small>{drive.skills}</small></div><div className="ps-student-drive-end"><span>{drive.date}</span><button className={applied.includes(drive.title) ? "ps-applied-button" : "ps-primary-button"} disabled={applied.includes(drive.title)} onClick={() => onApply(drive.title)}>{applied.includes(drive.title) ? <><Check size={15} /> Applied</> : "Apply"}</button></div></article>) : <div className="ps-empty-state">No drives match “{query}”. Try another search.</div>}
      </section>
      <div className="ps-student-side"><section className="ps-card ps-interview-card"><div className="ps-card-heading"><h2>Upcoming interview</h2><CalendarDays size={19} className="ps-muted-icon" /></div><div className="ps-interview-date"><span>OCT</span><strong>19</strong></div><div><h3>Frontend Developer</h3><p>BrightLabs · Technical round</p></div><div className="ps-interview-time">Monday, 2:30 PM <span>Online</span></div><button className="ps-link-button" onClick={() => onNavigate("Interview Schedule")}>View interview details <ArrowRight size={15} /></button></section>
        <section className="ps-card ps-next-step"><div className="ps-next-icon"><Sparkles size={18} /></div><h3>Make your profile stand out</h3><p>Your profile is 82% complete. Add your latest project to improve your match score.</p><button className="ps-text-button" onClick={() => onNavigate("My Profile & Resume")}>Update profile <ArrowRight size={15} /></button></section></div>
    </div>
  </>;
}

function AdminHome({ decisions, onDecision, onNavigate }) {
  return <>
    <PageHeading title="Admin Dashboard" subtitle="Overview of placement activities and statistics" action={<span className="ps-updated"><span /> Updated just now</span>} />
    <div className="ps-kpi-grid">{kpis.Admin.map((item) => <StatCard key={item.label} item={item} />)}</div>
    <div className="ps-columns admin-columns">
      <section className="ps-card ps-approval-card"><div className="ps-card-heading"><div><h2>Pending approvals</h2><p className="ps-section-note">Review company registrations and placement drives</p></div><StatusPill tone="amber">{approvals.length - decisions.length} pending</StatusPill></div>
        <div className="ps-approval-table"><div className="ps-table-head"><span>REQUEST</span><span>SUBMITTED</span><span>ACTION</span></div>
          {approvals.map((approval, index) => <div className={`ps-approval-row ${decisions[index] ? "resolved" : ""}`} key={approval.company}><div className="ps-request-cell"><div className="ps-company-mark">{approval.initials}</div><div><strong>{approval.company}</strong><small>{approval.type}</small></div></div><span className="ps-submitted-cell">{decisions[index] ? <StatusPill tone={decisions[index] === "Approved" ? "green" : "red"}>{decisions[index]}</StatusPill> : approval.submitted}</span><div className="ps-approval-actions">{!decisions[index] && <><button aria-label={`Approve ${approval.company}`} className="ps-approve-button" onClick={() => onDecision(index, "Approved")}><Check size={15} /> Approve</button><button aria-label={`Reject ${approval.company}`} className="ps-reject-button" onClick={() => onDecision(index, "Rejected")}><X size={15} /></button></>}</div></div>)}
        </div>
      </section>
      <div className="ps-admin-side"><section className="ps-card ps-summary-card"><div className="ps-card-heading"><h2>Placement summary</h2><button aria-label="More summary options" className="ps-icon-button"><ArrowDownUp size={17} /></button></div><div className="ps-summary-main"><div className="ps-donut"><div><strong>72%</strong><span>Placed</span></div></div><div className="ps-summary-legend"><p><i className="blue" />Placed <strong>176</strong></p><p><i className="amber" />Seeking <strong>69</strong></p><p><i className="gray" />In progress <strong>42</strong></p></div></div><div className="ps-summary-foot"><span>Class of 2026</span><span>+8.4% <small>vs last year</small></span></div></section>
        <section className="ps-card ps-admin-actions"><h2>Quick actions</h2><button onClick={() => onNavigate("Manage Companies")}><Building2 /> Review companies <ArrowRight /></button><button onClick={() => onNavigate("Placement Drives")}><BriefcaseBusiness /> Manage drives <ArrowRight /></button><button onClick={() => onNavigate("Eligibility & Analytics")}><ClipboardList /> View analytics <ArrowRight /></button></section></div>
    </div>
  </>;
}

function CreateDriveModal({ onClose, onSubmit }) {
  const [title, setTitle] = useState("");
  const [ctc, setCtc] = useState("");
  const [date, setDate] = useState("");
  return <div className="ps-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><form className="ps-modal" onSubmit={(event) => { event.preventDefault(); onSubmit({ title, ctc, date }); }}>
    <div className="ps-modal-heading"><div><span className="ps-modal-icon"><Plus size={19} /></span><h2>Create a placement drive</h2><p>Add a new opportunity for eligible students.</p></div><button type="button" className="ps-icon-button" aria-label="Close" onClick={onClose}><X size={19} /></button></div>
    <label>Role title<input autoFocus required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Software Developer" /></label><div className="ps-form-row"><label>CTC<input required value={ctc} onChange={(event) => setCtc(event.target.value)} placeholder="e.g. 8 LPA" /></label><label>Application deadline<input type="date" required value={date} onChange={(event) => setDate(event.target.value)} /></label></div><div className="ps-modal-actions"><button type="button" className="ps-outline-button" onClick={onClose}>Cancel</button><button className="ps-primary-button" type="submit">Publish drive <ArrowRight size={16} /></button></div>
  </form></div>;
}

function SectionPlaceholder({ role, section, onBack }) {
  const Icon = iconByName[section] || CircleHelp;
  return <><PageHeading title={section} subtitle={`Manage ${section.toLowerCase()} for your ${role.toLowerCase()} workspace`} /><div className="ps-card ps-section-placeholder"><div className="ps-section-illustration"><Icon size={27} /></div><h2>{section}</h2><p>This workspace is ready for your {section.toLowerCase()} tools. Jump back to the dashboard to see your placement overview.</p><button className="ps-primary-button" onClick={onBack}>Back to dashboard <ArrowRight size={16} /></button></div></>;
}

export default function RoleDashboard() {
  const navigate = useNavigate();
  const storedUser = useMemo(() => {
    try { return JSON.parse(sessionStorage.getItem("placesense_user") || "null"); } catch { return null; }
  }, []);
  const initialRole = storedUser?.role ? storedUser.role[0].toUpperCase() + storedUser.role.slice(1).toLowerCase() : "Company";
  const [role, setRole] = useState(roleMenus[initialRole] ? initialRole : "Company");
  const [activeSection, setActiveSection] = useState("Dashboard");
  const [drives, setDrives] = useState(initialDrives);
  const [applied, setApplied] = useState(["Software Developer"]);
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [decisions, setDecisions] = useState({});
  const [toast, setToast] = useState("");
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const displayName = getDisplayName(role, storedUser);

  function notify(message) {
    setToast(message);
    window.clearTimeout(notify.timeout);
    notify.timeout = window.setTimeout(() => setToast(""), 2800);
  }

  function switchRole(nextRole) {
    setRole(nextRole);
    setActiveSection("Dashboard");
    setRoleMenuOpen(false);
    setQuery("");
  }

  function logout() {
    localStorage.removeItem("placesense_token");
    sessionStorage.removeItem("placesense_token");
    sessionStorage.removeItem("placesense_user");
    navigate("/login", { replace: true });
  }

  function createDrive(values) {
    const formattedDate = values.date ? new Date(`${values.date}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "To be announced";
    setDrives((current) => [{ title: values.title, company: "TechCorp", ctc: values.ctc, date: formattedDate, applications: 0, status: "Active" }, ...current]);
    setModalOpen(false);
    setActiveSection("Dashboard");
    notify("Your new placement drive is live.");
  }

  const roleSubtitle = role === "Company" ? displayName : role === "Admin" ? "Placement Cell" : "Computer Science · Final Year";

  return <div className="ps-app-shell">
    <aside className="ps-sidebar">
      <div className="ps-brand"><div className="ps-brand-mark"><Users size={19} /></div><div><strong>PlaceSense</strong><span>Smarter Placements</span></div></div>
      <button className="ps-role-switcher" onClick={() => setRoleMenuOpen((open) => !open)} aria-expanded={roleMenuOpen}><span className={`ps-avatar ${role.toLowerCase()}`}>{role === "Company" ? <Building2 size={22} /> : role === "Admin" ? "A" : "S"}</span><span className="ps-role-copy"><strong>{role === "Admin" ? "Admin Panel" : role}</strong><small>{roleSubtitle}</small></span><ChevronDown size={16} className="ps-role-chevron" /></button>
      {roleMenuOpen && <div className="ps-role-menu">{["Company", "Student", "Admin"].filter((item) => item !== role).map((item) => <button key={item} onClick={() => switchRole(item)}><span className={`ps-mini-avatar ${item.toLowerCase()}`}>{item === "Company" ? <Building2 size={14} /> : item === "Admin" ? "A" : "S"}</span><span>Switch to {item}</span></button>)}</div>}
      <div className="ps-sidebar-label">WORKSPACE</div><nav className="ps-navigation">{roleMenus[role].map((item) => { const Icon = iconByName[item] || LayoutDashboard; return <button key={item} className={`ps-nav-item ${activeSection === item ? "active" : ""}`} onClick={() => { setActiveSection(item); if (item === "Create Drive") setModalOpen(true); }}><Icon size={19} strokeWidth={1.9} /><span>{item}</span>{item === "Applications" && role === "Company" && <small>8</small>}</button>; })}</nav>
      <div className="ps-sidebar-bottom"><button className="ps-logout" onClick={logout}><LogOut size={19} /><span>Logout</span></button><div className="ps-sidebar-footer"><div className="ps-footer-avatar">{displayName.slice(0, 1).toUpperCase()}</div><div><strong>{displayName}</strong><span>{role} account</span></div><button aria-label="Account options" onClick={() => notify("You're signed in to PlaceSense.")}><ChevronDown size={16} /></button></div></div>
    </aside>
    <main className="ps-main"><header className="ps-topbar"><label className="ps-search"><Search size={18} /><input placeholder="Search drives, candidates, jobs..." value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>⌘ K</kbd></label><div className="ps-top-actions"><button aria-label="Notifications" className="ps-top-icon" onClick={() => notify("You're all caught up on notifications.")}><Bell size={20} /><i /></button><button aria-label="Messages" className="ps-top-icon" onClick={() => { setActiveSection(role === "Admin" ? "Communications" : role === "Student" ? "Announcements" : "Communication"); }}><MessageSquare size={20} /></button><button className={`ps-top-profile ${role.toLowerCase()}`} aria-label={`${role} profile`} onClick={() => setRoleMenuOpen((open) => !open)}>{role === "Company" ? <Building2 size={20} /> : displayName.slice(0, 1).toUpperCase()}</button></div></header>
      <div className="ps-content">{activeSection !== "Dashboard" ? <SectionPlaceholder role={role} section={activeSection} onBack={() => setActiveSection("Dashboard")} /> : role === "Company" ? <CompanyHome drives={drives} onCreate={() => setModalOpen(true)} onNavigate={setActiveSection} query={query} /> : role === "Student" ? <StudentHome applied={applied} onApply={(title) => { setApplied((current) => [...current, title]); notify(`Application sent for ${title}.`); }} onNavigate={setActiveSection} query={query} /> : <AdminHome decisions={Object.keys(decisions).map(Number)} onDecision={(index, decision) => { setDecisions((current) => ({ ...current, [index]: decision })); notify(`Request ${decision.toLowerCase()}.`); }} onNavigate={setActiveSection} />}</div>
    </main>
    {toast && <div className="ps-toast"><CheckCircle2 size={18} />{toast}</div>}
    {modalOpen && <CreateDriveModal onClose={() => { setModalOpen(false); if (activeSection === "Create Drive") setActiveSection("Dashboard"); }} onSubmit={createDrive} />}
  </div>;
}
