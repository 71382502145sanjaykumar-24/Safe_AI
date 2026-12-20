import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Gauge,
  MapPin,
  Play,
  RefreshCw,
  Route,
  ShieldAlert,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { api } from "../api";
import { RiskBadge } from "../components/Badges";

const RISK_COLORS = ["#10b981", "#f59e0b", "#f43f5e"];

export default function DashboardPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [autoSim, setAutoSim] = useState(false);

  const fetchDashboard = async () => {
    try {
      const res = await api.dashboard();
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    if (!autoSim) return;
    const timer = setInterval(async () => {
      await api.simulateTick(2);
      await fetchDashboard();
    }, 5000);
    return () => clearInterval(timer);
  }, [autoSim]);

  const handleSimulateBurst = async () => {
    setSimulating(true);
    try {
      await api.simulateTick(5);
      await fetchDashboard();
    } finally {
      setSimulating(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        Loading live safety telemetry...
      </div>
    );
  }

  const { kpis, riskDistribution, speedTrend, recentAlerts, roads } = data;
  const pieData = [
    { name: "Low Risk", value: riskDistribution.low },
    { name: "Medium Risk", value: riskDistribution.medium },
    { name: "High Risk", value: riskDistribution.high },
  ];

  const cards = [
    {
      label: "Monitored Road Sections",
      value: kpis.totalRoadSections,
      icon: Route,
      accent: "text-emerald-400 bg-emerald-500/15 border-emerald-500/30",
      cardBorder: "border-emerald-500/25",
    },
    {
      label: "Total Speed Readings",
      value: kpis.totalSpeedReadings,
      icon: Activity,
      accent: "text-violet-400 bg-violet-500/15 border-violet-500/30",
      cardBorder: "border-violet-500/25",
    },
    {
      label: "Speed-Limit Violations",
      value: kpis.speedViolations,
      icon: AlertTriangle,
      accent: "text-amber-400 bg-amber-500/15 border-amber-500/30",
      cardBorder: "border-violet-500/20",
    },
    {
      label: "High-Risk Road Sections",
      value: kpis.highRiskSections,
      icon: ShieldAlert,
      accent: "text-rose-400 bg-rose-500/15 border-rose-500/30",
      cardBorder: "border-violet-500/20",
    },
    {
      label: "Avg Vehicle Speed",
      value: `${kpis.avgSpeedKmh} km/h`,
      icon: Gauge,
      accent: "text-emerald-300 bg-emerald-500/15 border-emerald-500/30",
      cardBorder: "border-emerald-500/25",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Demo Simulation Controls */}
      <div className="relative overflow-hidden rounded-2xl border border-violet-500/30 bg-gradient-to-r from-[#130b29] via-[#0e1526] to-[#071f1a] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-violet-950/30">
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-cover bg-center opacity-20"
          style={{
            backgroundImage: "url('/images/ai-guardian.jpg')",
            maskImage: "linear-gradient(to left, rgba(0,0,0,0.9), transparent)",
            WebkitMaskImage: "linear-gradient(to left, rgba(0,0,0,0.9), transparent)",
          }}
        />
        <div className="relative z-10">
          <h2 className="text-xl font-bold bg-gradient-to-r from-emerald-300 via-teal-200 to-violet-300 bg-clip-text text-transparent">
            Live Safety Dashboard
          </h2>
          <p className="text-xs text-slate-300">
            Real-time road safety overview • Demonstration Mode (Simulated + Manual Telemetry)
          </p>
        </div>
        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setAutoSim((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
              autoSim
                ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/50"
                : "bg-[#140e29] text-violet-200 border-violet-500/35 hover:border-emerald-400/50"
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${autoSim ? "bg-emerald-400 animate-ping" : "bg-violet-400"}`} />
            {autoSim ? "Auto-Simulation ON (5s)" : "Start Auto-Simulation"}
          </button>
          <button
            onClick={handleSimulateBurst}
            disabled={simulating}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-emerald-600 to-violet-600 hover:from-emerald-500 hover:to-violet-500 text-white shadow-md shadow-violet-900/40 transition-all disabled:opacity-60"
          >
            <Play className="w-3.5 h-3.5" />
            {simulating ? "Generating..." : "Simulate 5 Readings"}
          </button>
          <button
            onClick={fetchDashboard}
            className="p-2 rounded-xl bg-[#140e29] border border-violet-500/35 text-violet-200 hover:text-emerald-300 hover:border-emerald-400/50 transition-colors"
            title="Refresh Dashboard"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className={`bg-gradient-to-br from-[#0e1024] to-[#0a181a] border ${c.cardBorder} rounded-2xl p-4 flex items-center justify-between shadow-sm`}
            >
              <div>
                <p className="text-xs text-slate-400 font-medium">{c.label}</p>
                <p className="text-2xl font-bold text-white mt-1">{c.value}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${c.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#0d1022] border border-violet-500/25 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Speed Trend vs Configured Limit</h3>
              <p className="text-xs text-slate-400">Latest 20 vehicle speed readings (km/h)</p>
            </div>
            <button
              onClick={() => onNavigate("speed")}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
            >
              View All →
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={speedTrend}>
                <defs>
                  <linearGradient id="speedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2238" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} unit=" km/h" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#130f26",
                    borderColor: "#7c3aed",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="speedKmh"
                  name="Recorded Speed"
                  stroke="#a78bfa"
                  strokeWidth={2.5}
                  fill="url(#speedGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="speedLimitKmh"
                  name="Speed Limit"
                  stroke="#10b981"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#0d1022] border border-emerald-500/25 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Road Risk Distribution</h3>
              <p className="text-xs text-slate-400">By corridor risk category</p>
            </div>
            <button
              onClick={() => onNavigate("risk")}
              className="text-xs text-violet-400 hover:text-violet-300 font-medium"
            >
              Explain →
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="45%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((entry, idx) => (
                    <Cell key={entry.name} fill={RISK_COLORS[idx % RISK_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#1e3a8a",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Corridor Safety Table + Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#0b1324] border border-slate-800/80 rounded-2xl p-5 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Corridor Safety Summary (Sample Data)</h3>
            <button
              onClick={() => onNavigate("map")}
              className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 font-medium"
            >
              <MapPin className="w-3.5 h-3.5" /> Open Risk Map
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2.5 font-medium">Road Section</th>
                  <th className="pb-2.5 font-medium">Limit</th>
                  <th className="pb-2.5 font-medium">Avg Speed</th>
                  <th className="pb-2.5 font-medium">Violations</th>
                  <th className="pb-2.5 font-medium">AI Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {roads.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-800/30">
                    <td className="py-3 pr-3">
                      <p className="font-medium text-white">{r.name}</p>
                      <p className="text-[11px] text-slate-400">
                        {r.highwayCode} • {r.regionType} • {r.weather?.condition || "clear"}
                      </p>
                    </td>
                    <td className="py-3 text-slate-300">{r.speedLimitKmh} km/h</td>
                    <td className="py-3 text-slate-300">{r.avgSpeedKmh} km/h</td>
                    <td className="py-3 text-amber-300 font-semibold">{r.violationCount}</td>
                    <td className="py-3">
                      <RiskBadge category={r.riskCategory} score={r.riskScore} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Recent Alerts</h3>
            <button
              onClick={() => onNavigate("alerts")}
              className="text-xs text-sky-400 hover:text-sky-300 font-medium"
            >
              Manage →
            </button>
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {recentAlerts.length === 0 ? (
              <p className="text-xs text-slate-400">No active alerts.</p>
            ) : (
              recentAlerts.map((a) => (
                <div
                  key={a.id}
                  className="p-3 rounded-xl bg-[#101b33] border border-slate-800 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-semibold uppercase text-[10px] px-2 py-0.5 rounded ${
                        a.severity === "high"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {a.severity}
                    </span>
                    <span className="text-[10px] text-slate-400">{a.status}</span>
                  </div>
                  <p className="text-slate-200 leading-snug">{a.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
