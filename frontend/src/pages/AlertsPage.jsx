import React, { useEffect, useState } from "react";
import { BellRing, CheckCircle2, PlusCircle } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { SourceBadge } from "../components/Badges";

export default function AlertsPage() {
  const { user } = useAuth();
  const canManage = user?.role === "admin" || user?.role === "traffic_authority";
  const [alerts, setAlerts] = useState([]);
  const [roads, setRoads] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [roadSectionId, setRoadSectionId] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [alertType, setAlertType] = useState("road_condition");
  const [message, setMessage] = useState("");

  const loadAlerts = async () => {
    const [aRes, rRes] = await Promise.all([
      api.alerts({ status: statusFilter }),
      api.roads(),
    ]);
    setAlerts(aRes.alerts || []);
    setRoads(rRes.roads || []);
    if (!roadSectionId && rRes.roads?.length) setRoadSectionId(rRes.roads[0].id);
  };

  useEffect(() => {
    loadAlerts();
  }, [statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    await api.createAlert({ roadSectionId, severity, alertType, message });
    setMessage("");
    await loadAlerts();
  };

  const handleStatusChange = async (id, status) => {
    await api.updateAlert(id, status);
    await loadAlerts();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Intelligent Warning System</h2>
          <p className="text-xs text-slate-400">
            Speed-limit violations, road-condition warnings, weather advisories, and alert history
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[#0b1324] border border-slate-700 text-xs text-white"
        >
          <option value="">All Alert Statuses</option>
          <option value="active">Active</option>
          <option value="acknowledged">Acknowledged</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      {canManage && (
        <div className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <PlusCircle className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-semibold text-white">Issue Authority Safety Advisory</h3>
          </div>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select
              value={roadSectionId}
              onChange={(e) => setRoadSectionId(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-xs text-white"
            >
              {roads.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <select
              value={alertType}
              onChange={(e) => setAlertType(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-xs text-white"
            >
              <option value="road_condition">Road Condition Warning</option>
              <option value="weather_visibility">Weather / Fog Advisory</option>
              <option value="high_risk_corridor">High-Risk Corridor Alert</option>
            </select>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-xs text-white"
            >
              <option value="low">Low Severity</option>
              <option value="medium">Medium Severity</option>
              <option value="high">High Severity</option>
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Advisory message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-xs text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
              >
                Send
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-3">
        {alerts.length === 0 ? (
          <div className="p-8 text-center text-slate-400 bg-[#0b1324] rounded-2xl border border-slate-800 text-sm">
            No alerts matching filter.
          </div>
        ) : (
          alerts.map((a) => (
            <div
              key={a.id}
              className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <BellRing
                    className={`w-4 h-4 ${
                      a.severity === "high" ? "text-rose-400" : "text-amber-400"
                    }`}
                  />
                  <span className="text-sm font-semibold text-white">{a.roadName}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      a.severity === "high"
                        ? "bg-rose-500/20 text-rose-300"
                        : a.severity === "medium"
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-sky-500/20 text-sky-300"
                    }`}
                  >
                    {a.severity}
                  </span>
                  <SourceBadge source={a.source} />
                  <span className="text-[11px] text-slate-400">
                    {new Date(a.timestamp).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-slate-300">{a.message}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize ${
                    a.status === "resolved"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : a.status === "acknowledged"
                      ? "bg-sky-500/15 text-sky-300"
                      : "bg-rose-500/15 text-rose-300"
                  }`}
                >
                  {a.status}
                </span>
                {canManage && a.status !== "resolved" && (
                  <>
                    {a.status === "active" && (
                      <button
                        onClick={() => handleStatusChange(a.id, "acknowledged")}
                        className="px-2.5 py-1 rounded-lg bg-[#101b33] hover:bg-slate-700 text-xs text-slate-200 border border-slate-700"
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      onClick={() => handleStatusChange(a.id, "resolved")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-xs text-emerald-300 border border-emerald-500/30"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
