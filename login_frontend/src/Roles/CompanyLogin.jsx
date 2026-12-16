import { Building2 } from "lucide-react";
import LoginFrame from "./LoginFrame.jsx";
export default function CompanyLogin() {
  return (
    <LoginFrame
      role="Company"
      Icon={Building2}
      welcome="Recruiter workspace"
      subtitle="Manage placement drives, review eligible student profiles, and track applications from your company workspace."
      tagline="Connect with campus talent"
      footer="Company accounts may require approval from the Placement Admin."
    />
  );
}
