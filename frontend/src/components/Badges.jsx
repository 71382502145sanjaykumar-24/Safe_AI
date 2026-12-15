import React from "react";

export function RiskBadge({ category, score }) {
  const styles = {
    low: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    medium: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    high: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  };
  const label = (category || "low").toUpperCase();
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        styles[category] || styles.low
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          category === "high"
            ? "bg-rose-400 animate-pulse"
            : category === "medium"
            ? "bg-amber-400"
            : "bg-emerald-400"
        }`}
      />
      {label}
      {score !== undefined && ` (${score})`}
    </span>
  );
}

export function SpeedStatusBadge({ status }) {
  const map = {
    normal: {
      cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
      text: "NORMAL",
    },
    warning: {
      cls: "bg-amber-500/15 text-amber-300 border-amber-500/30",
      text: "WARNING",
    },
    high_speed: {
      cls: "bg-rose-500/15 text-rose-300 border-rose-500/30",
      text: "HIGH SPEED",
    },
  };
  const item = map[status] || map.normal;
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${item.cls}`}>
      {item.text}
    </span>
  );
}

export function SourceBadge({ source }) {
  const map = {
    simulated: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    manual: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    sensor_api: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  };
  const labels = {
    simulated: "SIMULATED",
    manual: "MANUAL",
    sensor_api: "SENSOR API",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
        map[source] || map.simulated
      }`}
    >
      {labels[source] || String(source || "SIMULATED").toUpperCase()}
    </span>
  );
}
