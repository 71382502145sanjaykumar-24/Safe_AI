import React, { useEffect, useState } from "react";
import { Gauge, PlusCircle, Play, Filter } from "lucide-react";
import { api } from "../api";
import { SourceBadge, SpeedStatusBadge } from "../components/Badges";

export default function SpeedMonitoringPage() {
  const [roads, setRoads] = useState([]);
  const [readings, setReadings] = useState([]);
  const [roadFilter, setRoadFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");

  // Manual entry form
  const [selectedRoad, setSelectedRoad] = useState("");
  const [speedKmh, setSpeedKmh] = useState("74");
  const [vehicleType, setVehicleType] = useState("Car");
  const [feedback, setFeedback] = useState(null);

  const loadData = async () => {
    const [rRes, sRes] = await Promise.all([
      api.roads(),
      api.speeds({ roadSectionId: roadFilter, status: statusFilter, source: sourceFilter, limit: 100 }),
    ]);
    setRoads(rRes.roads);
    setReadings(sRes.readings);
    if (!selectedRoad && rRes.roads.length > 0) {
      setSelectedRoad(rRes.roads[0].id);
    }
  };

  useEffect(() => {
    loadData();
  }, [roadFilter, statusFilter, sourceFilter]);

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await api.addSpeed({
        roadSectionId: selectedRoad,
        speedKmh: Number(speedKmh),
        vehicleType,
      });
      const r = res.reading;
      setFeedback({
        type: r.status === "normal" ? "ok" : "warn",
        text: `Recorded ${r.speedKmh} km/h (${r.status.replace("_", " ").toUpperCase()}) on ${r.roadName}`,
      });
      await loadData();
    } catch (err) {
      setFeedback({ type: "err", text: err.message });
    }
  };

  const handleSimulate = async () => {
    await api.simulateTick(5);
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Smart Speed Monitoring</h2>
          <p className="text-xs text-slate-400">
            Monitor simulated traffic telemetry, log manual speed readings, and detect limit violations
          </p>
        </div>
        <button
          onClick={handleSimulate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
        >
          <Play className="w-3.5 h-3.5" /> Generate 5 Simulated Readings
        </button>
      </div>

      {/* Manual Speed Entry Form */}
      <div className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <PlusCircle className="w-4 h-4 text-sky-400" />
          <h3 className="text-sm font-semibold text-white">Manual Speed Reading Entry</h3>
        </div>
        <form onSubmit={handleManualSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Road Section</label>
            <select
              value={selectedRoad}
              onChange={(e) => setSelectedRoad(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-sm text-white"
            >
              {roads.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} (Limit: {r.speedLimitKmh} km/h)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Vehicle Speed (km/h)</label>
            <input
              type="number"
              min="5"
              max="220"
              step="0.5"
              required
              value={speedKmh}
              onChange={(e) => setSpeedKmh(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Vehicle Type</label>
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-sm text-white"
            >
              <option>Car</option>
              <option>Two-Wheeler</option>
              <option>Bus</option>
              <option>Truck</option>
              <option>LCV</option>
            </select>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
          >
            Log Reading
          </button>
        </form>
        {feedback && (
          <div
            className={`mt-3 p-2.5 rounded-lg text-xs border ${
              feedback.type === "ok"
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                : feedback.type === "warn"
                ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                : "bg-rose-500/15 border-rose-500/30 text-rose-300"
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>

      {/* Filters & Readings Table */}
      <div className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Gauge className="w-4 h-4 text-sky-400" />
            Recorded Speed Feed ({readings.length})
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={roadFilter}
              onChange={(e) => setRoadFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#101b33] border border-slate-700 text-xs text-slate-200"
            >
              <option value="">All Roads</option>
              {roads.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.highwayCode} — {r.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#101b33] border border-slate-700 text-xs text-slate-200"
            >
              <option value="">All Statuses</option>
              <option value="normal">Normal</option>
              <option value="warning">Warning</option>
              <option value="high_speed">High Speed</option>
            </select>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#101b33] border border-slate-700 text-xs text-slate-200"
            >
              <option value="">All Sources</option>
              <option value="simulated">Simulated</option>
              <option value="manual">Manual</option>
              <option value="sensor_api">Sensor API</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-2.5">Road Section</th>
                <th className="pb-2.5">Vehicle</th>
                <th className="pb-2.5">Speed</th>
                <th className="pb-2.5">Limit</th>
                <th className="pb-2.5">Status</th>
                <th className="pb-2.5">Source</th>
                <th className="pb-2.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {readings.map((r) => (
                <tr key={r.id} className="hover:bg-slate-800/30">
                  <td className="py-2.5 pr-3 font-medium text-white">{r.roadName}</td>
                  <td className="py-2.5 text-slate-300">{r.vehicleType}</td>
                  <td className="py-2.5 font-bold text-white">{r.speedKmh} km/h</td>
                  <td className="py-2.5 text-slate-400">{r.speedLimitKmh} km/h</td>
                  <td className="py-2.5">
                    <SpeedStatusBadge status={r.status} />
                  </td>
                  <td className="py-2.5">
                    <SourceBadge source={r.source} />
                  </td>
                  <td className="py-2.5 text-slate-400">
                    {new Date(r.timestamp).toLocaleTimeString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
