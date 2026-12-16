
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
import Dashboard from "./Dashboard.jsx";
import ResetPassword from "./ResetPassword";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<App />} />
        <Route path="/register" element={<Register />} />
        <Route path="/student-login" element={<Student />} />
        <Route path="/student" element={<Dashboard />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
        <Route
          path="/reset-password/:token"
          element={<ResetPassword />}
        />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
