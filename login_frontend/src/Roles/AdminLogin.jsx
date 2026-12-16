import { ShieldCheck } from "lucide-react";
import LoginFrame from "./LoginFrame.jsx";
export default function AdminLogin() {
  return (
    <LoginFrame
      role="Admin"
      Icon={ShieldCheck}
      welcome="Administration"
      subtitle="Manage student records, verify company accounts, publish placement drives, and monitor placement activity."
      tagline="Authorized placement team only"
      footer="Administrator access is managed by the institution."
    />
  );
}
