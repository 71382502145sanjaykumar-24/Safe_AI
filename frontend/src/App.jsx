import React, { useState } from "react";
import { Menu } from "lucide-react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import SpeedMonitoringPage from "./pages/SpeedMonitoringPage";
import RiskPredictionPage from "./pages/RiskPredictionPage";
import RoadMapPage from "./pages/RoadMapPage";
import AlertsPage from "./pages/AlertsPage";
import RoadManagementPage from "./pages/RoadManagementPage";
import ReportsPage from "./pages/ReportsPage";
import UserManagementPage from "./pages/UserManagementPage";
import SettingsPage from "./pages/SettingsPage";

function Shell() {
  const { user, logout } = useAuth();
  const [activePage, setActivePage] = useState("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <DashboardPage onNavigate={setActivePage} />;
      case "speed":
        return <SpeedMonitoringPage />;
      case "risk":
        return <RiskPredictionPage />;
      case "map":
        return <RoadMapPage />;
      case "alerts":
        return <AlertsPage />;
      case "roads":
        return <RoadManagementPage />;
      case "reports":
        return <ReportsPage />;
      case "users":
        return <UserManagementPage />;
      case "settings":
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigate={setActivePage} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#060b16] text-slate-100 flex">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        user={user}
        onLogout={logout}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#0b1324] border-b border-slate-800">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg text-slate-300 hover:bg-slate-800"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold text-white">SAFEWAY AI</span>
          <span className="text-[11px] px-2 py-0.5 rounded bg-sky-500/15 text-sky-300">
            Demo Mode
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
