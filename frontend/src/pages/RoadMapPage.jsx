import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import { MapPin, Info } from "lucide-react";
import { api } from "../api";
import { RiskBadge } from "../components/Badges";

const RISK_HEX = {
  low: "#10b981",
  medium: "#f59e0b",
  high: "#f43f5e",
};

export default function RoadMapPage() {
  const [roads, setRoads] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.roads().then((res) => {
      setRoads(res.roads || []);
      if (res.roads?.length) setSelected(res.roads[0]);
    });
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Interactive Road Risk Map</h2>
          <p className="text-xs text-slate-400">
            Leaflet + OpenStreetMap corridor visualization • Green = Low, Yellow = Medium, Red = High Risk
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
          <Info className="w-3.5 h-3.5 text-amber-400" />
          Demonstration Data: Sample Tamil Nadu / NH Corridor Locations
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-[500px] rounded-2xl overflow-hidden border border-slate-800 shadow-xl">
          <MapContainer
            center={[12.75, 80.02]}
            zoom={10}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {roads.map((r) => {
              const cat = r.riskAssessment?.riskCategory || "low";
              const score = r.riskAssessment?.riskScore ?? 0;
              const color = RISK_HEX[cat] || RISK_HEX.low;
              return (
                <CircleMarker
                  key={r.id}
                  center={[r.lat, r.lng]}
                  radius={14}
                  pathOptions={{
                    color,
                    fillColor: color,
                    fillOpacity: 0.65,
                    weight: 2,
                  }}
                  eventHandlers={{
                    click: () => setSelected(r),
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-1 min-w-[190px]">
                      <p className="font-bold text-white">{r.name}</p>
                      <p className="text-sky-300">{r.highwayCode} • Demonstration Sample</p>
                      <p>Speed Limit: <strong>{r.speedLimitKmh} km/h</strong></p>
                      <p>Risk Score: <strong>{score}/100 ({cat.toUpperCase()})</strong></p>
                      <p>Condition: {r.roadCondition} | Weather: {r.weather?.condition || "clear"}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>

        <div className="bg-[#0b1324] border border-slate-800/80 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-semibold text-white">Selected Road Section</h3>
          </div>

          {selected ? (
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-base font-bold text-white">{selected.name}</p>
                <p className="text-slate-400">
                  {selected.highwayCode} • {selected.regionType} • {selected.lengthKm} km
                </p>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#101b33] border border-slate-800">
                <span className="text-slate-400">AI Risk Assessment</span>
                <RiskBadge
                  category={selected.riskAssessment?.riskCategory}
                  score={selected.riskAssessment?.riskScore}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-[#101b33] border border-slate-800">
                  <p className="text-slate-400">Speed Limit</p>
                  <p className="text-base font-bold text-white">{selected.speedLimitKmh} km/h</p>
                </div>
                <div className="p-3 rounded-xl bg-[#101b33] border border-slate-800">
                  <p className="text-slate-400">Road Condition</p>
                  <p className="text-base font-bold text-white capitalize">
                    {selected.roadCondition}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#101b33] border border-slate-800">
                  <p className="text-slate-400">Weather</p>
                  <p className="text-sm font-semibold text-white capitalize">
                    {selected.weather?.condition || "clear"}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#101b33] border border-slate-800">
                  <p className="text-slate-400">Visibility</p>
                  <p className="text-sm font-semibold text-white">
                    {selected.weather?.visibilityMeters ?? 800} m
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] text-slate-400">
                Coordinates: {selected.lat}, {selected.lng} (Sample Demonstration Location)
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">Click any marker on the map to inspect details.</p>
          )}

          <div className="pt-2 border-t border-slate-800 space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-400 uppercase">Quick Select</p>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {roads.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setSelected(r)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between ${
                    selected?.id === r.id
                      ? "bg-sky-500/15 text-sky-300"
                      : "text-slate-300 hover:bg-slate-800/50"
                  }`}
                >
                  <span className="truncate">{r.name}</span>
                  <span className="text-[10px] font-semibold uppercase ml-2">
                    {r.riskAssessment?.riskCategory}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
