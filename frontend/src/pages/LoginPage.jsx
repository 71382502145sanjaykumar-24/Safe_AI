import React, { useState } from "react";
import { ShieldCheck, Lock, Mail, User, ArrowRight, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { loginDemoRole, loginWithEmail, registerUser, isFirebaseConfigured, loading } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("admin@safeway.ai");
  const [password, setPassword] = useState("demo1234");
  const [role, setRole] = useState("public_user");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (mode === "login") {
        await loginWithEmail(email, password);
      } else {
        await registerUser({ name, email, password, role });
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    }
  };

  return (
    <div className="relative min-h-screen bg-[#120408] flex items-center justify-center p-4 overflow-hidden">
      {/* Subtle atmospheric AI background */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20 blur-[2px] scale-105"
        style={{ backgroundImage: "url('/images/ai-network.jpg')" }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#140408]/95 via-[#22070f]/85 to-[#0c0205]/95" />

      <div className="relative z-10 w-full max-w-5xl space-y-5">
        <div className="grid lg:grid-cols-2 gap-6 bg-[#16060b]/90 backdrop-blur-md border border-amber-500/25 rounded-2xl p-6 lg:p-8 shadow-2xl shadow-red-950/60">
        {/* Left Hero / Hackathon Demo Role Cards */}
        <div className="flex flex-col justify-between space-y-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              IIT Madras Hackathon Prototype
            </div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-red-700 via-red-600 to-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/20 border border-amber-400/40">
                <ShieldCheck className="w-6 h-6 text-amber-100" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-200 bg-clip-text text-transparent tracking-tight">
                  SAFEWAY AI
                </h1>
                <p className="text-xs text-red-200/75">
                  Smart Speed Monitoring & Road Safety System
                </p>
              </div>
            </div>
            <p className="text-sm text-rose-100/80 leading-relaxed">
              Preventive traffic intelligence for rural roads and highways. Monitor vehicle
              speeds, evaluate explainable 0–100 road risk scores, and issue real-time safety
              warnings.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400/85">
              Quick Demonstration Access (No Hardware Required)
            </p>
            <div className="grid gap-2.5">
              {[
                {
                  role: "admin",
                  title: "Admin",
                  desc: "Manage road sections, speed limits, users, alerts & reports",
                  badge: "Full Control",
                },
                {
                  role: "traffic_authority",
                  title: "Traffic Authority",
                  desc: "Monitor speeding patterns, weather conditions & high-risk corridors",
                  badge: "Operations",
                },
                {
                  role: "public_user",
                  title: "Public User",
                  desc: "View road safety advisories, speed awareness alerts & risk map",
                  badge: "Commuter",
                },
              ].map((item) => (
                <button
                  key={item.role}
                  type="button"
                  disabled={loading}
                  onClick={() => loginDemoRole(item.role)}
                  className="text-left p-3.5 rounded-xl bg-[#210910] hover:bg-[#2d0c16] border border-red-900/60 hover:border-amber-400/60 transition-all group flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{item.title}</span>
                      <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-xs text-rose-200/70 mt-0.5">{item.desc}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-amber-400/70 group-hover:text-amber-300 transition-colors shrink-0" />
                </button>
              ))}
            </div>
          </div>

          <div className="text-[11px] text-rose-200/75 bg-[#120408]/80 border border-red-900/50 rounded-xl p-3">
            Auth Mode:{" "}
            <span className="text-amber-300 font-medium">
              {isFirebaseConfigured
                ? "Firebase Authentication Connected"
                : "Offline Demonstration Mode (Firebase optional via .env)"}
            </span>
          </div>
        </div>

        {/* Right Form */}
        <div className="bg-[#100408]/95 border border-red-900/50 rounded-xl p-6 flex flex-col justify-center">
          <div className="flex gap-2 mb-6 bg-[#1a070d] p-1 rounded-xl border border-red-900/60">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${
                mode === "login"
                  ? "bg-gradient-to-r from-red-700 to-amber-600 text-white shadow"
                  : "text-rose-200/70 hover:text-amber-200"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${
                mode === "register"
                  ? "bg-gradient-to-r from-red-700 to-amber-600 text-white shadow"
                  : "text-rose-200/70 hover:text-amber-200"
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-200 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-medium text-amber-200/90 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-amber-400/70 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#1a070d] border border-red-900/60 text-sm text-white placeholder:text-rose-300/40 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-amber-200/90 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-amber-400/70 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@safeway.ai"
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#1a070d] border border-red-900/60 text-sm text-white placeholder:text-rose-300/40 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-amber-200/90 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-amber-400/70 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#1a070d] border border-red-900/60 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {mode === "register" && (
              <div>
                <label className="block text-xs font-medium text-amber-200/90 mb-1.5">
                  Account Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1a070d] border border-red-900/60 text-sm text-white focus:outline-none focus:border-amber-400"
                >
                  <option value="public_user">Public User (Commuter)</option>
                  <option value="traffic_authority">Traffic Authority</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-gradient-to-r from-red-700 via-red-600 to-amber-500 hover:from-red-600 hover:to-amber-400 text-white font-semibold text-sm shadow-lg shadow-red-900/40 border border-amber-400/30 transition-all disabled:opacity-60"
            >
              {loading
                ? "Authenticating..."
                : mode === "login"
                ? "Sign In to SAFEWAY AI"
                : "Create Account"}
            </button>
          </form>
        </div>
        </div>

        {/* 3-Card AI Platform Visual Showcase */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              src: "/images/ai-guardian.jpg",
              title: "Smart Speed Telemetry",
              subtitle: "Real-time speed monitoring & violation detection",
            },
            {
              src: "/images/ai-telemetry.jpg",
              title: "Explainable AI Risk Engine",
              subtitle: "Transparent 0–100 corridor safety scoring",
            },
            {
              src: "/images/ai-network.jpg",
              title: "Preventive Safety Network",
              subtitle: "Highway & rural road warning intelligence",
            },
          ].map((card) => (
            <div
              key={card.title}
              className="group relative h-32 rounded-2xl overflow-hidden border border-amber-500/25 bg-[#16060b] shadow-lg shadow-red-950/50"
            >
              <img
                src={card.src}
                alt={card.title}
                className="w-full h-full object-cover opacity-75 group-hover:scale-105 group-hover:opacity-90 transition-all duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#120408] via-[#120408]/55 to-transparent" />
              <div className="absolute bottom-2.5 left-3.5 right-3.5">
                <p className="text-xs font-bold text-white">{card.title}</p>
                <p className="text-[11px] text-amber-300/90 truncate">{card.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
