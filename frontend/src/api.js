const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? "/api" : "http://localhost:5000/api");

let currentRole = "public_user";

export function setApiUserRole(role) {
  currentRole = role || "public_user";
}

async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    "X-User-Role": currentRole,
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data.error) errMsg = data.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(errMsg);
  }
  return res.json();
}

export const api = {
  health: () => request("/health"),
  dashboard: () => request("/dashboard"),
  roads: () => request("/roads"),
  createRoad: (body) => request("/roads", { method: "POST", body: JSON.stringify(body) }),
  updateRoad: (id, body) => request(`/roads/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteRoad: (id) => request(`/roads/${id}`, { method: "DELETE" }),
  speeds: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    ).toString();
    return request(`/speeds${qs ? `?${qs}` : ""}`);
  },
  addSpeed: (body) => request("/speeds", { method: "POST", body: JSON.stringify(body) }),
  simulateTick: (count = 3) =>
    request("/simulate/tick", { method: "POST", body: JSON.stringify({ count }) }),
  resetDemo: () => request("/simulate/reset", { method: "POST" }),
  risks: () => request("/risks"),
  evaluateRisk: (body) =>
    request("/risks/evaluate", { method: "POST", body: JSON.stringify(body) }),
  updateWeather: (roadId, body) =>
    request(`/weather/${roadId}`, { method: "PUT", body: JSON.stringify(body) }),
  alerts: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    ).toString();
    return request(`/alerts${qs ? `?${qs}` : ""}`);
  },
  createAlert: (body) => request("/alerts", { method: "POST", body: JSON.stringify(body) }),
  updateAlert: (id, status) =>
    request(`/alerts/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
  settings: () => request("/settings"),
  updateSettings: (body) =>
    request("/settings", { method: "PUT", body: JSON.stringify(body) }),
  users: () => request("/users"),
  syncSession: (body) =>
    request("/auth/session", { method: "POST", body: JSON.stringify(body) }),
  updateUser: (uid, body) =>
    request(`/users/${uid}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteUser: (uid) => request(`/users/${uid}`, { method: "DELETE" }),
  exportReportUrl: (format = "csv") => `${API_BASE}/reports/export?format=${format}`,
};
