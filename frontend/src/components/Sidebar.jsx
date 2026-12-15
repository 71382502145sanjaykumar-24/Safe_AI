import React from "react";
import {
  LayoutDashboard,
  Gauge,
  BrainCircuit,
  MapPin,
  BellRing,
  Route,
  FileBarChart2,
  Users,
  Settings,
  ShieldCheck,
  LogOut,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "traffic_authority", "public_user"] },
  { id: "speed", label: "Speed Monitoring", icon: Gauge, roles: ["admin", "traffic_authority", "public_user"] },
  { id: "risk", label: "AI Risk Prediction", icon: BrainCircuit, roles: ["admin", "traffic_authority", "public_user"] },
  { id: "map", label: "Road Risk Map", icon: MapPin, roles: ["admin", "traffic_authority", "public_user"] },
  { id: "alerts", label: "Alerts & Notifications", icon: BellRing, roles: ["admin", "traffic_authority", "public_user"] },
  { id: "roads", label: "Road Management", icon: Route, roles: ["admin", "traffic_authority"] },
  { id: "reports", label: "Reports", icon: FileBarChart2, roles: ["admin", "traffic_authority"] },
  { id: "users", label: "User Management", icon: Users, roles: ["admin"] },
  { id: "settings", label: "Settings", icon: Settings, roles: ["admin", "traffic_authority", "public_user"] },
];

export default function Sidebar({ activePage, onNavigate, user, onLogout, mobileOpen, onCloseMobile }) {
  const role = user?.role || "public_user";
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

  const roleLabels = {
    admin: "System Admin",
    traffic_authority: "Traffic Authority",
    public_user: "Public User",
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-68 bg-[#0b1324] border-r border-slate-800/80 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center shadow-lg shadow-sky-500/20">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-wide text-white">SAFEWAY AI</h1>
              <p className="text-[11px] text-sky-400 font-medium">Smart Road Safety</p>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="lg:hidden text-slate-400 hover:text-white p-1"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-sky-500/15 text-sky-300 border border-sky-500/30 shadow-sm"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent"
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? "text-sky-400" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 bg-[#080f1d]">
          <div className="flex items-center justify-between mb-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30">
              {roleLabels[role] || role}
            </span>
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-500/15 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
