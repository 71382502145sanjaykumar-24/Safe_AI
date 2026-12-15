import React, { useEffect, useState } from "react";
import { Plus, Trash2, CloudRain, Save } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { RiskBadge } from "../components/Badges";

export default function RoadManagementPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [roads, setRoads] = useState([]);
  const [form, setForm] = useState({
    name: "",
    highwayCode: "",
    regionType: "rural",
    speedLimitKmh: 50,
    roadCondition: "moderate",
    lat: 12.82,
    lng: 80.04,
  });
  const [msg, setMsg] = useState("");

  const loadRoads = async () => {
    const res = await api.roads();
    setRoads(res.roads || []);
  };

  useEffect(() => {
    loadRoads();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg("");
    await api.createRoad(form);
    setForm({ ...form, name: "", highwayCode: "" });
    setMsg("Road section added and AI risk score computed.");
    await loadRoads();
  };

  const handleUpdateRoad = async (id, patch) => {
    await api.updateRoad(id, patch);
    setMsg("Road section updated.");
    await loadRoads();
  };

  const handleWeatherUpdate = async (id, condition, visibilityMeters) => {
    await api.updateWeather(id, { condition, visibilityMeters: Number(visibilityMeters) });
    setMsg("Weather & visibility updated; risk scores recalculated.");
    await loadRoads();
  };

  const handleDelete = async (id) => {
    await api.deleteRoad(id);
    await loadRoads();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Road Management & Speed Limits</h2>
        <p className="text-xs text-slate-400">
          Add, edit, or remove monitored road sections, configure speed limits, and simulate weather conditions
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
          {msg}
        </div>
      )}

      {/* Add New Road Section */}
      <div className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Plus className="w-4 h-4 text-sky-400" />
          <h3 className="text-sm font-semibold text-white">Add Monitored Road Section</h3>
        </div>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs text-slate-400 mb-1">Road Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Chengalpattu Rural Bypass"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Highway Code</label>
            <input
              type="text"
              required
              placeholder="SH-58"
              value={form.highwayCode}
              onChange={(e) => setForm({ ...form, highwayCode: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Region Type</label>
            <select
              value={form.regionType}
              onChange={(e) => setForm({ ...form, regionType: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-xs text-white"
            >
              <option value="rural">Rural Road</option>
              <option value="highway">Highway</option>
              <option value="ghat_curve">Ghat / Curve</option>
              <option value="school_zone">School Zone</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Speed Limit (km/h)</label>
            <input
              type="number"
              min="20"
              max="120"
              value={form.speedLimitKmh}
              onChange={(e) => setForm({ ...form, speedLimitKmh: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="py-2 px-4 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
          >
            Add Corridor
          </button>
        </form>
      </div>

      {/* Existing Roads */}
      <div className="grid gap-4">
        {roads.map((r) => (
          <div
            key={r.id}
            className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-bold text-white">{r.name}</h4>
                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {r.highwayCode}
                </span>
                <RiskBadge
                  category={r.riskAssessment?.riskCategory}
                  score={r.riskAssessment?.riskScore}
                />
              </div>
              <p className="text-xs text-slate-400">
                Type: {r.regionType} • Length: {r.lengthKm} km • Surface: {r.surfaceType}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 text-slate-300">
                Limit:
                <input
                  type="number"
                  defaultValue={r.speedLimitKmh}
                  onBlur={(e) => handleUpdateRoad(r.id, { speedLimitKmh: Number(e.target.value) })}
                  className="w-16 px-2 py-1 rounded bg-[#101b33] border border-slate-700 text-white"
                />
                km/h
              </label>

              <label className="flex items-center gap-1.5 text-slate-300">
                Condition:
                <select
                  value={r.roadCondition}
                  onChange={(e) => handleUpdateRoad(r.id, { roadCondition: e.target.value })}
                  className="px-2 py-1 rounded bg-[#101b33] border border-slate-700 text-white"
                >
                  <option value="good">Good</option>
                  <option value="moderate">Moderate</option>
                  <option value="poor">Poor</option>
                  <option value="damaged">Damaged</option>
                </select>
              </label>

              <label className="flex items-center gap-1.5 text-slate-300">
                <CloudRain className="w-3.5 h-3.5 text-sky-400" />
                <select
                  value={r.weather?.condition || "clear"}
                  onChange={(e) =>
                    handleWeatherUpdate(r.id, e.target.value, r.weather?.visibilityMeters || 600)
                  }
                  className="px-2 py-1 rounded bg-[#101b33] border border-slate-700 text-white"
                >
                  <option value="clear">Clear</option>
                  <option value="cloudy">Cloudy</option>
                  <option value="night_low_light">Night</option>
                  <option value="rain">Rain</option>
                  <option value="fog">Fog</option>
                  <option value="storm">Storm</option>
                </select>
              </label>

              {isAdmin && (
                <button
                  onClick={() => handleDelete(r.id)}
                  className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15"
                  title="Delete road section"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
