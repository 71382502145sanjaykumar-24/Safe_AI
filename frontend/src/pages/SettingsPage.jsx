import React, { useEffect, useState } from "react";
import { Cpu, Database, RotateCcw, Save, Settings } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";

export default function SettingsPage() {
  const { user, isFirebaseConfigured } = useAuth();
  const canEdit = user?.role === "admin" || user?.role === "traffic_authority";
  const isAdmin = user?.role === "admin";
  const [settings, setSettings] = useState(null);
  const [health, setHealth] = useState(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    Promise.all([api.settings(), api.health()]).then(([sRes, hRes]) => {
      setSettings(sRes.settings);
      setHealth(hRes);
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setMsg("");
    await api.updateSettings(settings);
    setMsg("Alert thresholds and simulation settings saved.");
  };

  const handleResetDemo = async () => {
    await api.resetDemo();
    setMsg("Demonstration data reset to initial seed state.");
  };

  if (!settings) {
    return <div className="text-sm text-slate-400">Loading settings...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">System Settings & Architecture Status</h2>
        <p className="text-xs text-slate-400">
          Configure alert thresholds, demonstration mode, Firebase connection, and IoT hardware readiness
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSave}
          className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-semibold text-white">Alert Threshold Configuration</h3>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Warning Threshold (% of Speed Limit)
            </label>
            <input
              type="number"
              disabled={!canEdit}
              value={settings.warningThresholdPct}
              onChange={(e) =>
                setSettings({ ...settings, warningThresholdPct: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-sm text-white disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              High-Speed Violation Threshold (% of Speed Limit)
            </label>
            <input
              type="number"
              disabled={!canEdit}
              value={settings.highSpeedThresholdPct}
              onChange={(e) =>
                setSettings({ ...settings, highSpeedThresholdPct: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#101b33] border border-slate-700 text-sm text-white disabled:opacity-60"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={settings.autoAlertOnOverspeed}
              onChange={(e) =>
                setSettings({ ...settings, autoAlertOnOverspeed: e.target.checked })
              }
            />
            Automatically generate alerts on speed limit violations
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={settings.autoAlertOnHighRisk}
              onChange={(e) =>
                setSettings({ ...settings, autoAlertOnHighRisk: e.target.checked })
              }
            />
            Automatically flag high-risk road corridors (score &ge; 70)
          </label>

          {canEdit && (
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
              >
                <Save className="w-3.5 h-3.5" /> Save Settings
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
                </button>
              )}
            </div>
          )}
        </form>

        <div className="space-y-4">
          <div className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 mb-1">
              <Database className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">Database & Firebase Status</h3>
            </div>
            <p className="text-slate-300">
              Frontend Firebase Auth:{" "}
              <strong className="text-sky-300">
                {isFirebaseConfigured ? "Configured" : "Demo Mode (Local Fallback)"}
              </strong>
            </p>
            <p className="text-slate-300">
              Backend Firestore Sync:{" "}
              <strong className="text-sky-300">
                {health?.firebaseConnected ? "Connected" : "Local JSON Persistence (Demo Mode)"}
              </strong>
            </p>
          </div>

          <div className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 mb-1">
              <Cpu className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-white">IoT Hardware Readiness (ESP32 / Arduino)</h3>
            </div>
            <p className="text-slate-300">
              Physical Sensors Connected:{" "}
              <strong className="text-amber-300">
                {health?.physicalSensorsConnected ? "Yes" : "No (Simulation / Manual Mode Active)"}
              </strong>
            </p>
            <p className="text-slate-400 leading-relaxed">
              Future-ready ingestion endpoint <code className="text-sky-300">POST /api/sensors/speed</code>{" "}
              is active and secured via the <code className="text-sky-300">X-Sensor-Key</code> header for
              ESP32 Doppler radar or IR break-beam sensor nodes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
