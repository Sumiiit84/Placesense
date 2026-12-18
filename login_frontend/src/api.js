export const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

export function getAuthToken() {
  return (
    localStorage.getItem("placesense_token") ||
    sessionStorage.getItem("placesense_token") ||
    ""
  );
}

export function getStoredUser() {
  const raw = sessionStorage.getItem("placesense_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    sessionStorage.removeItem("placesense_user");
    return null;
  }
}

export function setStoredAuth(token, user, remember = true) {
  if (token) {
    if (remember) {
      localStorage.setItem("placesense_token", token);
      sessionStorage.removeItem("placesense_token");
    } else {
      sessionStorage.setItem("placesense_token", token);
      localStorage.removeItem("placesense_token");
    }
  }

  if (user) {
    sessionStorage.setItem("placesense_user", JSON.stringify(user));
  }
}

export function clearStoredAuth() {
  localStorage.removeItem("placesense_token");
  sessionStorage.removeItem("placesense_token");
  sessionStorage.removeItem("placesense_user");
}

export function getDashboardPathForRole(role) {
  const normalized = String(role || "").toLowerCase();
  if (normalized === "student") return "/student";
  if (normalized === "company") return "/company";
  if (normalized === "admin") return "/dashboard";
  return "/login";
}

export async function apiFetch(path, options = {}) {
  const token = getAuthToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(options.headers || {}),
  };

  if (!isFormData && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || "Request failed");
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export async function downloadAuthorizedFile(path, fallbackFileName = "resume") {
  const token = getAuthToken();
  const response = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Failed to download file");
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = match?.[1] || fallbackFileName;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
