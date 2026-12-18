import React from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
// USED APP FOR A LOGIN PAGE
import App from "./App.jsx";
import Register from "./Register.jsx";
import Student from "./Roles/StudentLogin.jsx";
import CompanyDashboard from "./Roles/CompanyDashboard.jsx";
import Dashboard from "./Dashboard.jsx";
import ResetPassword from "./ResetPassword";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<App />} />
        <Route path="/register" element={<Register />} />
        <Route path="/student" element={<Student />} />
        <Route path="/student/dashboard" element={<Navigate to="/student" replace />} />
        <Route path="/company" element={<CompanyDashboard />} />
        <Route path="/company/dashboard" element={<Navigate to="/company" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/admin/dashboard" element={<Navigate to="/dashboard" replace />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
