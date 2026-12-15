"""SAFEWAY AI - Flask REST API Server."""

from __future__ import annotations

import csv
import io
import os
import sys
import uuid
from datetime import datetime, timezone
from functools import wraps
from pathlib import Path
from typing import Any, Callable, Dict, List

from dotenv import load_dotenv
from flask import Flask, Response, jsonify, request, send_from_directory
from flask_cors import CORS

# Ensure project root is on sys.path so ai_model can be imported cleanly
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.store import SafeWayStore, _utc_now  # noqa: E402

load_dotenv(ROOT_DIR / ".env")

DIST_DIR = ROOT_DIR / "frontend" / "dist"
app = Flask(__name__, static_folder=str(DIST_DIR), static_url_path="")
cors_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]
CORS(app, resources={r"/api/*": {"origins": cors_origins}})

store = SafeWayStore()
SENSOR_API_KEY = os.getenv("SENSOR_API_KEY", "safeway-demo-sensor-key-change-me")


def _get_request_role() -> str:
    """Read role from X-User-Role header (backed by Firebase/Demo auth on client)."""
    role = request.headers.get("X-User-Role", "public_user").strip().lower()
    if role in ("admin", "traffic_authority", "public_user"):
        return role
    return "public_user"


def require_roles(*allowed_roles: str) -> Callable:
    """Decorator enforcing role-based access control on API endpoints."""

    def decorator(fn: Callable) -> Callable:
        @wraps(fn)
        def wrapper(*args: Any, **kwargs: Any) -> Any:
            role = _get_request_role()
            if role not in allowed_roles:
                return (
                    jsonify(
                        {
                            "error": "Forbidden: insufficient role permissions.",
                            "requiredRoles": list(allowed_roles),
                            "currentRole": role,
                        }
                    ),
                    403,
                )
            return fn(*args, **kwargs)

        return wrapper

    return decorator


@app.get("/api/health")
def health_check() -> Any:
    return jsonify(
        {
            "status": "ok",
            "service": "SAFEWAY AI Backend API",
            "version": "1.0.0",
            "firebaseConnected": store.firebase_enabled,
            "demonstrationMode": True,
            "physicalSensorsConnected": False,
            "mlArchitecture": store.ml_arch.get_architecture_metadata(),
            "timestamp": _utc_now(),
        }
    )


@app.get("/api/dashboard")
def get_dashboard() -> Any:
    roads = store.state["road_sections"]
    readings = store.state["speed_readings"]
    assessments = store.state["risk_assessments"]
    alerts = store.state["alerts"]

    violations = [r for r in readings if r["status"] in ("warning", "high_speed")]
    high_risk = [a for a in assessments if a["riskCategory"] == "high"]
    avg_speed = round(sum(r["speedKmh"] for r in readings) / len(readings), 1) if readings else 0.0

    risk_dist = {
        "low": sum(1 for a in assessments if a["riskCategory"] == "low"),
        "medium": sum(1 for a in assessments if a["riskCategory"] == "medium"),
        "high": sum(1 for a in assessments if a["riskCategory"] == "high"),
    }

    # Build chronological speed trend from last 20 readings
    recent_readings = readings[-20:]
    speed_trend = [
        {
            "time": r["timestamp"][11:19],
            "speedKmh": r["speedKmh"],
            "speedLimitKmh": r["speedLimitKmh"],
            "roadName": r["roadName"],
            "status": r["status"],
            "source": r["source"],
        }
        for r in recent_readings
    ]

    # Per-road summary stats
    road_stats = []
    for rs in roads:
        rid = rs["id"]
        rs_readings = [r for r in readings if r["roadSectionId"] == rid]
        rs_risk = next((a for a in assessments if a["roadSectionId"] == rid), None)
        rs_weather = store.state["weather_conditions"].get(rid, {})
        road_stats.append(
            {
                **rs,
                "readingCount": len(rs_readings),
                "violationCount": sum(1 for r in rs_readings if r["status"] != "normal"),
                "avgSpeedKmh": round(sum(r["speedKmh"] for r in rs_readings) / len(rs_readings), 1)
                if rs_readings
                else 0.0,
                "riskScore": rs_risk["riskScore"] if rs_risk else 0,
                "riskCategory": rs_risk["riskCategory"] if rs_risk else "low",
                "weather": rs_weather,
            }
        )

    return jsonify(
        {
            "kpis": {
                "totalRoadSections": len(roads),
                "totalSpeedReadings": len(readings),
                "speedViolations": len(violations),
                "highRiskSections": len(high_risk),
                "avgSpeedKmh": avg_speed,
                "activeAlerts": sum(1 for a in alerts if a["status"] == "active"),
            },
            "riskDistribution": risk_dist,
            "speedTrend": speed_trend,
            "recentAlerts": alerts[:8],
            "roads": road_stats,
            "simulationEnabled": store.state["alert_settings"].get("simulationEnabled", True),
        }
    )


@app.get("/api/roads")
def list_roads() -> Any:
    enriched: List[Dict[str, Any]] = []
    for rs in store.state["road_sections"]:
        rid = rs["id"]
        risk = next((a for a in store.state["risk_assessments"] if a["roadSectionId"] == rid), None)
        weather = store.state["weather_conditions"].get(rid, {})
        history = store.state["accident_history"].get(rid, {})
        enriched.append(
            {
                **rs,
                "riskAssessment": risk,
                "weather": weather,
                "accidentHistory": history,
            }
        )
    return jsonify({"roads": enriched})


@app.post("/api/roads")
@require_roles("admin", "traffic_authority")
def create_road() -> Any:
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    if not name:
        return jsonify({"error": "Road section name is required."}), 400

    rid = f"rs-{uuid.uuid4().hex[:8]}"
    now = _utc_now()
    road = {
        "id": rid,
        "name": name,
        "highwayCode": str(data.get("highwayCode", "SH-NEW")).strip(),
        "regionType": str(data.get("regionType", "rural")).lower(),
        "lat": float(data.get("lat", 12.85)),
        "lng": float(data.get("lng", 80.05)),
        "speedLimitKmh": int(data.get("speedLimitKmh", 50)),
        "roadCondition": str(data.get("roadCondition", "moderate")).lower(),
        "surfaceType": str(data.get("surfaceType", "Asphalt")).strip(),
        "lengthKm": float(data.get("lengthKm", 5.0)),
        "isSampleData": bool(data.get("isSampleData", True)),
        "createdAt": now,
        "updatedAt": now,
    }
    store.state["road_sections"].append(road)
    store.state["weather_conditions"][rid] = {
        "id": f"wc-{uuid.uuid4().hex[:6]}",
        "roadSectionId": rid,
        "condition": str(data.get("weatherCondition", "clear")).lower(),
        "visibilityMeters": int(data.get("visibilityMeters", 800)),
        "temperatureC": 29,
        "precipitationMm": 0.0,
        "isSimulated": True,
        "updatedAt": now,
    }
    store.state["accident_history"][rid] = {
        "id": f"ah-{uuid.uuid4().hex[:6]}",
        "roadSectionId": rid,
        "historicalIncidentsCount": int(data.get("historicalIncidentsCount", 0)),
        "severityIndex": 0.2,
        "note": "User-added road section baseline",
        "isSampleData": True,
        "updatedAt": now,
    }
    store._sync_doc("road_sections", rid, road)
    store.recompute_all_risks(generate_alerts=True)
    return jsonify({"road": road}), 201


@app.put("/api/roads/<road_id>")
@require_roles("admin", "traffic_authority")
def update_road(road_id: str) -> Any:
    data = request.get_json(silent=True) or {}
    road = next((r for r in store.state["road_sections"] if r["id"] == road_id), None)
    if not road:
        return jsonify({"error": "Road section not found."}), 404

    for field in ("name", "highwayCode", "regionType", "roadCondition", "surfaceType"):
        if field in data and data[field] is not None:
            road[field] = str(data[field]).strip()
    if "speedLimitKmh" in data:
        road["speedLimitKmh"] = int(data["speedLimitKmh"])
    if "lat" in data:
        road["lat"] = float(data["lat"])
    if "lng" in data:
        road["lng"] = float(data["lng"])
    if "lengthKm" in data:
        road["lengthKm"] = float(data["lengthKm"])
    road["updatedAt"] = _utc_now()

    store._sync_doc("road_sections", road_id, road)
    store.recompute_all_risks(generate_alerts=True)
    return jsonify({"road": road})


@app.delete("/api/roads/<road_id>")
@require_roles("admin")
def delete_road(road_id: str) -> Any:
    before = len(store.state["road_sections"])
    store.state["road_sections"] = [r for r in store.state["road_sections"] if r["id"] != road_id]
    if len(store.state["road_sections"]) == before:
        return jsonify({"error": "Road section not found."}), 404
    store.state["weather_conditions"].pop(road_id, None)
    store.state["accident_history"].pop(road_id, None)
    store._delete_doc("road_sections", road_id)
    store.recompute_all_risks(generate_alerts=False)
    return jsonify({"deleted": road_id})


@app.get("/api/speeds")
def list_speeds() -> Any:
    road_id = request.args.get("roadSectionId")
    status = request.args.get("status")
    source = request.args.get("source")
    limit = min(int(request.args.get("limit", 100)), 500)

    items = list(reversed(store.state["speed_readings"]))
    if road_id:
        items = [r for r in items if r["roadSectionId"] == road_id]
    if status:
        items = [r for r in items if r["status"] == status]
    if source:
        items = [r for r in items if r["source"] == source]

    return jsonify({"readings": items[:limit], "total": len(items)})


@app.post("/api/speeds")
def add_manual_speed() -> Any:
    data = request.get_json(silent=True) or {}
    road_id = data.get("roadSectionId")
    speed = data.get("speedKmh")
    vehicle_type = str(data.get("vehicleType", "Car")).strip()
    if not road_id or speed is None:
        return jsonify({"error": "roadSectionId and speedKmh are required."}), 400
    try:
        reading = store.add_speed_reading(
            road_section_id=str(road_id),
            speed_kmh=float(speed),
            source="manual",
            vehicle_type=vehicle_type,
        )
        return jsonify({"reading": reading}), 201
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 404


@app.post("/api/simulate/tick")
def simulate_tick() -> Any:
    data = request.get_json(silent=True) or {}
    count = int(data.get("count", 3))
    created = store.generate_simulated_tick(count=count)
    return jsonify({"created": created, "count": len(created)})


@app.post("/api/simulate/reset")
@require_roles("admin")
def simulate_reset() -> Any:
    store.reset_demo_data()
    return jsonify({"status": "reset_complete"})


@app.get("/api/risks")
def list_risks() -> Any:
    return jsonify(
        {
            "assessments": store.state["risk_assessments"],
            "mlArchitecture": store.ml_arch.get_architecture_metadata(),
        }
    )


@app.post("/api/risks/evaluate")
def evaluate_what_if_risk() -> Any:
    """Evaluate a custom what-if scenario using the explainable RoadRiskEngine."""
    data = request.get_json(silent=True) or {}
    speed_limit = float(data.get("speedLimitKmh", 60))
    avg_speed = float(data.get("avgSpeedKmh", 72))
    violation_pct = float(data.get("violationRatePct", 25))

    # Synthesize a small representative sample matching the what-if inputs
    sample_readings = []
    total = 20
    violators = int(round((violation_pct / 100.0) * total))
    for i in range(total):
        if i < violators:
            sample_readings.append({"speedKmh": max(speed_limit + 5, avg_speed + 8)})
        else:
            sample_readings.append({"speedKmh": min(speed_limit - 4, avg_speed)})

    road_section = {
        "id": "what-if-scenario",
        "name": data.get("roadName", "Custom What-If Scenario"),
        "speedLimitKmh": speed_limit,
        "roadCondition": data.get("roadCondition", "moderate"),
        "regionType": data.get("regionType", "rural"),
    }
    weather = {
        "condition": data.get("weatherCondition", "clear"),
        "visibilityMeters": float(data.get("visibilityMeters", 600)),
    }
    history = {
        "historicalIncidentsCount": int(data.get("historicalIncidentsCount", 2)),
    }
    result = store.risk_engine.assess_road_section(road_section, sample_readings, weather, history)
    return jsonify({"assessment": result})


@app.put("/api/weather/<road_id>")
@require_roles("admin", "traffic_authority")
def update_weather(road_id: str) -> Any:
    data = request.get_json(silent=True) or {}
    road = next((r for r in store.state["road_sections"] if r["id"] == road_id), None)
    if not road:
        return jsonify({"error": "Road section not found."}), 404

    wc = store.state["weather_conditions"].get(
        road_id, {"id": f"wc-{uuid.uuid4().hex[:6]}", "roadSectionId": road_id}
    )
    if "condition" in data:
        wc["condition"] = str(data["condition"]).lower()
    if "visibilityMeters" in data:
        wc["visibilityMeters"] = int(data["visibilityMeters"])
    if "temperatureC" in data:
        wc["temperatureC"] = float(data["temperatureC"])
    if "precipitationMm" in data:
        wc["precipitationMm"] = float(data["precipitationMm"])
    wc["isSimulated"] = True
    wc["updatedAt"] = _utc_now()
    store.state["weather_conditions"][road_id] = wc

    if wc["condition"] in ("fog", "storm") or wc["visibilityMeters"] < 250:
        alert = {
            "id": f"al-{uuid.uuid4().hex[:8]}",
            "roadSectionId": road_id,
            "roadName": road["name"],
            "alertType": "weather_visibility",
            "severity": "high" if wc["visibilityMeters"] < 200 else "medium",
            "message": (
                f"Low visibility ({wc['visibilityMeters']}m) and {wc['condition']} conditions "
                f"reported on {road['name']}."
            ),
            "status": "active",
            "source": "simulated",
            "timestamp": _utc_now(),
        }
        store.state["alerts"].insert(0, alert)

    store._sync_doc("weather_conditions", road_id, wc)
    store.recompute_all_risks(generate_alerts=True)
    return jsonify({"weather": wc})


@app.get("/api/alerts")
def list_alerts() -> Any:
    status = request.args.get("status")
    severity = request.args.get("severity")
    alerts = store.state["alerts"]
    if status:
        alerts = [a for a in alerts if a["status"] == status]
    if severity:
        alerts = [a for a in alerts if a["severity"] == severity]
    return jsonify({"alerts": alerts})


@app.post("/api/alerts")
@require_roles("admin", "traffic_authority")
def create_alert() -> Any:
    data = request.get_json(silent=True) or {}
    road_id = str(data.get("roadSectionId", "")).strip()
    message = str(data.get("message", "")).strip()
    if not message:
        return jsonify({"error": "Alert message is required."}), 400
    road = next((r for r in store.state["road_sections"] if r["id"] == road_id), None)
    alert = {
        "id": f"al-{uuid.uuid4().hex[:8]}",
        "roadSectionId": road_id or "general",
        "roadName": road["name"] if road else "Network-Wide Advisory",
        "alertType": str(data.get("alertType", "road_condition")),
        "severity": str(data.get("severity", "medium")).lower(),
        "message": message,
        "status": "active",
        "source": "manual",
        "timestamp": _utc_now(),
    }
    store.state["alerts"].insert(0, alert)
    store._sync_doc("alerts", alert["id"], alert)
    store._save()
    return jsonify({"alert": alert}), 201


@app.patch("/api/alerts/<alert_id>")
@require_roles("admin", "traffic_authority")
def update_alert(alert_id: str) -> Any:
    data = request.get_json(silent=True) or {}
    alert = next((a for a in store.state["alerts"] if a["id"] == alert_id), None)
    if not alert:
        return jsonify({"error": "Alert not found."}), 404
    new_status = str(data.get("status", "acknowledged")).lower()
    if new_status not in ("active", "acknowledged", "resolved"):
        return jsonify({"error": "Invalid alert status."}), 400
    alert["status"] = new_status
    store._sync_doc("alerts", alert_id, alert)
    store._save()
    return jsonify({"alert": alert})


@app.get("/api/settings")
def get_settings() -> Any:
    return jsonify({"settings": store.state["alert_settings"]})


@app.put("/api/settings")
@require_roles("admin", "traffic_authority")
def update_settings() -> Any:
    data = request.get_json(silent=True) or {}
    settings = store.state["alert_settings"]
    for key in ("warningThresholdPct", "highSpeedThresholdPct"):
        if key in data:
            settings[key] = float(data[key])
    for key in ("autoAlertOnHighRisk", "autoAlertOnOverspeed", "simulationEnabled"):
        if key in data:
            settings[key] = bool(data[key])
    store._save()
    return jsonify({"settings": settings})


@app.get("/api/users")
@require_roles("admin")
def list_users() -> Any:
    return jsonify({"users": store.state["users"]})


@app.post("/api/auth/session")
def sync_user_session() -> Any:
    """Register or sync an authenticated user profile (no passwords stored)."""
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    name = str(data.get("name", "")).strip() or "SAFEWAY User"
    requested_role = str(data.get("role", "public_user")).lower()
    if requested_role not in ("admin", "traffic_authority", "public_user"):
        requested_role = "public_user"
    if not email:
        return jsonify({"error": "Email is required."}), 400

    existing = next((u for u in store.state["users"] if u["email"].lower() == email), None)
    if existing:
        return jsonify({"user": existing})

    user = {
        "uid": str(data.get("uid") or f"usr-{uuid.uuid4().hex[:8]}"),
        "name": name,
        "email": email,
        "role": requested_role,
        "status": "active",
        "department": str(data.get("department", "Registered User")),
        "createdAt": _utc_now(),
    }
    store.state["users"].append(user)
    store._sync_doc("users", user["uid"], user)
    store._save()
    return jsonify({"user": user}), 201


@app.patch("/api/users/<uid>")
@require_roles("admin")
def update_user(uid: str) -> Any:
    data = request.get_json(silent=True) or {}
    user = next((u for u in store.state["users"] if u["uid"] == uid), None)
    if not user:
        return jsonify({"error": "User not found."}), 404
    if "role" in data and data["role"] in ("admin", "traffic_authority", "public_user"):
        user["role"] = data["role"]
    if "status" in data and data["status"] in ("active", "suspended"):
        user["status"] = data["status"]
    if "name" in data and data["name"]:
        user["name"] = str(data["name"]).strip()
    store._sync_doc("users", uid, user)
    store._save()
    return jsonify({"user": user})


@app.delete("/api/users/<uid>")
@require_roles("admin")
def delete_user(uid: str) -> Any:
    before = len(store.state["users"])
    store.state["users"] = [u for u in store.state["users"] if u["uid"] != uid]
    if len(store.state["users"]) == before:
        return jsonify({"error": "User not found."}), 404
    store._delete_doc("users", uid)
    store._save()
    return jsonify({"deleted": uid})


@app.post("/api/sensors/speed")
def ingest_iot_sensor_speed() -> Any:
    """Future-ready ESP32/Arduino hardware sensor ingestion endpoint."""
    provided_key = request.headers.get("X-Sensor-Key", "")
    if provided_key != SENSOR_API_KEY:
        return jsonify({"error": "Unauthorized sensor key."}), 401

    data = request.get_json(silent=True) or {}
    road_id = data.get("roadSectionId")
    speed = data.get("speedKmh")
    if not road_id or speed is None:
        return jsonify({"error": "roadSectionId and speedKmh are required."}), 400
    try:
        reading = store.add_speed_reading(
            road_section_id=str(road_id),
            speed_kmh=float(speed),
            source="sensor_api",
            vehicle_type=str(data.get("vehicleType", "Detected Vehicle")),
        )
        return jsonify({"reading": reading, "accepted": True}), 201
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 404


@app.get("/api/reports/export")
@require_roles("admin", "traffic_authority")
def export_report() -> Any:
    fmt = request.args.get("format", "csv").lower()
    if fmt == "json":
        payload = {
            "generatedAt": _utc_now(),
            "note": "Includes simulated/demonstration data where labeled.",
            "roadSections": store.state["road_sections"],
            "riskAssessments": store.state["risk_assessments"],
            "recentSpeedReadings": store.state["speed_readings"][-100:],
            "alerts": store.state["alerts"],
        }
        return Response(
            json_dumps := __import__("json").dumps(payload, indent=2),
            mimetype="application/json",
            headers={"Content-Disposition": "attachment; filename=safeway-ai-report.json"},
        )

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Road Section ID",
            "Road Name",
            "Highway Code",
            "Region Type",
            "Speed Limit (km/h)",
            "Road Condition",
            "Risk Score (0-100)",
            "Risk Category",
            "Avg Speed (km/h)",
            "Violation Rate (%)",
            "Sample Data",
        ]
    )
    for rs in store.state["road_sections"]:
        risk = next((a for a in store.state["risk_assessments"] if a["roadSectionId"] == rs["id"]), {})
        metrics = risk.get("metrics", {})
        writer.writerow(
            [
                rs["id"],
                rs["name"],
                rs["highwayCode"],
                rs["regionType"],
                rs["speedLimitKmh"],
                rs["roadCondition"],
                risk.get("riskScore", 0),
                risk.get("riskCategory", "low"),
                metrics.get("avgSpeedKmh", 0),
                metrics.get("violationRatePct", 0),
                "Yes" if rs.get("isSampleData", True) else "No",
            ]
        )
    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=safeway-ai-report.csv"},
    )


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path: str) -> Any:
    """Serve built frontend SPA when Flask handles root/non-API routes."""
    if path.startswith("api/"):
        return jsonify({"error": "API endpoint not found."}), 404
    if DIST_DIR.exists():
        target = DIST_DIR / path
        if path and target.is_file():
            return send_from_directory(str(DIST_DIR), path)
        index_file = DIST_DIR / "index.html"
        if index_file.exists():
            return send_from_directory(str(DIST_DIR), "index.html")
    return jsonify({"service": "SAFEWAY AI Backend API", "status": "ok", "docs": "/api/health"})


if __name__ == "__main__":
    port = int(os.getenv("FLASK_PORT", "5000"))
    app.run(host="0.0.0.0", port=port, debug=True)
