import React, { useEffect, useState } from "react";
import { Download, FileJson, FileSpreadsheet } from "lucide-react";
import { api } from "../api";
import { RiskBadge } from "../components/Badges";

export default function ReportsPage() {
  const [roads, setRoads] = useState([]);

  useEffect(() => {
    api.roads().then((res) => setRoads(res.roads || []));
  }, []);

  const triggerDownload = async (format) => {
    const url = api.exportReportUrl(format);
    const res = await fetch(url, {
      headers: {
        "X-User-Role": JSON.parse(localStorage.getItem("safeway_ai_user") || "{}").role || "admin",
      },
    });
    const blob = await res.blob();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `safeway-ai-report.${format}`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Safety Analytics & Reports</h2>
          <p className="text-xs text-slate-400">
            Export corridor risk scores, speed metrics, and alert summaries for authority review
          </p>
        </div>
        <div className="flex gap-2.5">
          <button
            onClick={() => triggerDownload("csv")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => triggerDownload("json")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
          >
            <FileJson className="w-4 h-4" /> Export JSON
          </button>
        </div>
      </div>

      <div className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-5 overflow-x-auto">
        <div className="flex items-center gap-2 mb-4">
          <Download className="w-4 h-4 text-sky-400" />
          <h3 className="text-sm font-semibold text-white">Report Preview (Includes Sample Data)</h3>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="pb-2.5">Road Section</th>
              <th className="pb-2.5">Code</th>
              <th className="pb-2.5">Limit</th>
              <th className="pb-2.5">Condition</th>
              <th className="pb-2.5">Avg Speed</th>
              <th className="pb-2.5">Violation %</th>
              <th className="pb-2.5">Risk Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {roads.map((r) => (
              <tr key={r.id}>
                <td className="py-3 font-medium text-white">{r.name}</td>
                <td className="py-3 text-slate-300">{r.highwayCode}</td>
                <td className="py-3 text-slate-300">{r.speedLimitKmh} km/h</td>
                <td className="py-3 capitalize text-slate-300">{r.roadCondition}</td>
                <td className="py-3 text-slate-300">{r.riskAssessment?.metrics?.avgSpeedKmh ?? 0} km/h</td>
                <td className="py-3 text-amber-300">{r.riskAssessment?.metrics?.violationRatePct ?? 0}%</td>
                <td className="py-3">
                  <RiskBadge
                    category={r.riskAssessment?.riskCategory}
                    score={r.riskAssessment?.riskScore}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
