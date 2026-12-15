"""Data Store & Demonstration Seeder for SAFEWAY AI.

Supports Firebase Firestore when FIREBASE_SERVICE_ACCOUNT_PATH is configured,
and falls back to a local JSON-persisted demonstration store so the platform
works seamlessly offline or in hackathon demo mode.
"""

from __future__ import annotations

import json
import os
import random
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from ai_model import MLRiskArchitecture, RoadRiskEngine


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _classify_speed(speed_kmh: float, limit_kmh: float, warning_pct: float = 100.0, high_pct: float = 120.0) -> str:
    ratio_pct = (speed_kmh / max(limit_kmh, 1.0)) * 100.0
    if ratio_pct >= high_pct:
        return "high_speed"
    if ratio_pct > warning_pct:
        return "warning"
    return "normal"


class SafeWayStore:
    """Unified data store for SAFEWAY AI collections."""

    def __init__(self, data_file: Optional[str] = None) -> None:
        if data_file:
            self.data_file = Path(data_file)
        elif os.getenv("VERCEL"):
            self.data_file = Path("/tmp/safeway_demo_data.json")
        else:
            self.data_file = Path(__file__).parent / "demo_data.json"
        self.risk_engine = RoadRiskEngine()
        self.ml_arch = MLRiskArchitecture()
        self.firestore_db = None
        self.firebase_enabled = False
        self._init_firebase()
        self.state: Dict[str, Any] = self._load_or_seed()

    def _init_firebase(self) -> None:
        cred_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "").strip()
        if not cred_path or not Path(cred_path).exists():
            return
        try:
            import firebase_admin
            from firebase_admin import credentials, firestore

            if not firebase_admin._apps:
                cred = credentials.Certificate(cred_path)
                firebase_admin.initialize_app(cred)
            self.firestore_db = firestore.client()
            self.firebase_enabled = True
        except Exception:
            self.firestore_db = None
            self.firebase_enabled = False

    def _sync_doc(self, collection: str, doc_id: str, payload: Dict[str, Any]) -> None:
        if self.firestore_db is not None:
            try:
                self.firestore_db.collection(collection).document(doc_id).set(payload, merge=True)
            except Exception:
                pass

    def _delete_doc(self, collection: str, doc_id: str) -> None:
        if self.firestore_db is not None:
            try:
                self.firestore_db.collection(collection).document(doc_id).delete()
            except Exception:
                pass

    def _save(self) -> None:
        try:
            self.data_file.parent.mkdir(parents=True, exist_ok=True)
            with open(self.data_file, "w", encoding="utf-8") as f:
                json.dump(self.state, f, indent=2)
        except OSError:
            # Read-only filesystem fallback: keep state in memory
            pass

    def _load_or_seed(self) -> Dict[str, Any]:
        if self.data_file.exists():
            try:
                with open(self.data_file, "r", encoding="utf-8") as f:
                    data = json.load(f)
                if isinstance(data, dict) and "road_sections" in data:
                    return data
            except Exception:
                pass
        return self._create_seed_state()

    def reset_demo_data(self) -> Dict[str, Any]:
        self.state = self._create_seed_state()
        self._save()
        return self.state

    def _create_seed_state(self) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)

        users = [
            {
                "uid": "demo-admin-01",
                "name": "Dr. Kavitha Raman",
                "email": "admin@safeway.ai",
                "role": "admin",
                "status": "active",
                "department": "SAFEWAY Operations Control",
                "createdAt": (now - timedelta(days=30)).isoformat(),
            },
            {
                "uid": "demo-authority-01",
                "name": "Inspector Arjun Nair",
                "email": "authority@safeway.ai",
                "role": "traffic_authority",
                "status": "active",
                "department": "State Highway Traffic Patrol",
                "createdAt": (now - timedelta(days=20)).isoformat(),
            },
            {
                "uid": "demo-public-01",
                "name": "Meera Sundaram",
                "email": "citizen@safeway.ai",
                "role": "public_user",
                "status": "active",
                "department": "Commuter",
                "createdAt": (now - timedelta(days=10)).isoformat(),
            },
        ]

        road_sections = [
            {
                "id": "rs-nh48-sriperumbudur",
                "name": "NH-48 Sriperumbudur Express Corridor",
                "highwayCode": "NH-48",
                "regionType": "highway",
                "lat": 12.9675,
                "lng": 79.9419,
                "speedLimitKmh": 80,
                "roadCondition": "good",
                "surfaceType": "Asphalt",
                "lengthKm": 14.5,
                "isSampleData": True,
                "createdAt": (now - timedelta(days=15)).isoformat(),
                "updatedAt": now.isoformat(),
            },
            {
                "id": "rs-ecr-mahabalipuram",
                "name": "ECR Coastal Curve (Kovalam - Mahabalipuram)",
                "highwayCode": "SH-49",
                "regionType": "ghat_curve",
                "lat": 12.6918,
                "lng": 80.2145,
                "speedLimitKmh": 60,
                "roadCondition": "moderate",
                "surfaceType": "Bitumen",
                "lengthKm": 9.2,
                "isSampleData": True,
                "createdAt": (now - timedelta(days=14)).isoformat(),
                "updatedAt": now.isoformat(),
            },
            {
                "id": "rs-omr-kelambakkam",
                "name": "OMR Kelambakkam School & Junction Zone",
                "highwayCode": "SH-49A",
                "regionType": "school_zone",
                "lat": 12.7852,
                "lng": 80.2206,
                "speedLimitKmh": 40,
                "roadCondition": "moderate",
                "surfaceType": "Asphalt",
                "lengthKm": 3.4,
                "isSampleData": True,
                "createdAt": (now - timedelta(days=12)).isoformat(),
                "updatedAt": now.isoformat(),
            },
            {
                "id": "rs-rural-thiruporur",
                "name": "Thiruporur - Chengalpattu Rural Link Road",
                "highwayCode": "MDR-114",
                "regionType": "rural",
                "lat": 12.7245,
                "lng": 80.1862,
                "speedLimitKmh": 50,
                "roadCondition": "poor",
                "surfaceType": "Weathered Tar",
                "lengthKm": 11.8,
                "isSampleData": True,
                "createdAt": (now - timedelta(days=11)).isoformat(),
                "updatedAt": now.isoformat(),
            },
            {
                "id": "rs-nh32-tindivanam",
                "name": "NH-32 Tindivanam Rural Bypass",
                "highwayCode": "NH-32",
                "regionType": "highway",
                "lat": 12.2304,
                "lng": 79.6528,
                "speedLimitKmh": 70,
                "roadCondition": "damaged",
                "surfaceType": "Patched Asphalt",
                "lengthKm": 16.0,
                "isSampleData": True,
                "createdAt": (now - timedelta(days=9)).isoformat(),
                "updatedAt": now.isoformat(),
            },
            {
                "id": "rs-rural-kanchipuram",
                "name": "Walajabad - Kanchipuram Agricultural Corridor",
                "highwayCode": "ODR-42",
                "regionType": "rural",
                "lat": 12.7931,
                "lng": 79.8214,
                "speedLimitKmh": 45,
                "roadCondition": "good",
                "surfaceType": "Concrete",
                "lengthKm": 7.6,
                "isSampleData": True,
                "createdAt": (now - timedelta(days=7)).isoformat(),
                "updatedAt": now.isoformat(),
            },
        ]

        weather_conditions = {
            "rs-nh48-sriperumbudur": {
                "id": "wc-1",
                "roadSectionId": "rs-nh48-sriperumbudur",
                "condition": "clear",
                "visibilityMeters": 900,
                "temperatureC": 31,
                "precipitationMm": 0.0,
                "isSimulated": True,
                "updatedAt": now.isoformat(),
            },
            "rs-ecr-mahabalipuram": {
                "id": "wc-2",
                "roadSectionId": "rs-ecr-mahabalipuram",
                "condition": "rain",
                "visibilityMeters": 320,
                "temperatureC": 27,
                "precipitationMm": 6.4,
                "isSimulated": True,
                "updatedAt": now.isoformat(),
            },
            "rs-omr-kelambakkam": {
                "id": "wc-3",
                "roadSectionId": "rs-omr-kelambakkam",
                "condition": "cloudy",
                "visibilityMeters": 650,
                "temperatureC": 29,
                "precipitationMm": 0.5,
                "isSimulated": True,
                "updatedAt": now.isoformat(),
            },
            "rs-rural-thiruporur": {
                "id": "wc-4",
                "roadSectionId": "rs-rural-thiruporur",
                "condition": "fog",
                "visibilityMeters": 140,
                "temperatureC": 23,
                "precipitationMm": 0.0,
                "isSimulated": True,
                "updatedAt": now.isoformat(),
            },
            "rs-nh32-tindivanam": {
                "id": "wc-5",
                "roadSectionId": "rs-nh32-tindivanam",
                "condition": "storm",
                "visibilityMeters": 180,
                "temperatureC": 25,
                "precipitationMm": 14.2,
                "isSimulated": True,
                "updatedAt": now.isoformat(),
            },
            "rs-rural-kanchipuram": {
                "id": "wc-6",
                "roadSectionId": "rs-rural-kanchipuram",
                "condition": "clear",
                "visibilityMeters": 850,
                "temperatureC": 30,
                "precipitationMm": 0.0,
                "isSimulated": True,
                "updatedAt": now.isoformat(),
            },
        }

        accident_history = {
            "rs-nh48-sriperumbudur": {
                "id": "ah-1",
                "roadSectionId": "rs-nh48-sriperumbudur",
                "historicalIncidentsCount": 1,
                "severityIndex": 0.2,
                "note": "Sample baseline record for demonstration",
                "isSampleData": True,
                "updatedAt": now.isoformat(),
            },
            "rs-ecr-mahabalipuram": {
                "id": "ah-2",
                "roadSectionId": "rs-ecr-mahabalipuram",
                "historicalIncidentsCount": 3,
                "severityIndex": 0.55,
                "note": "Sample baseline record for coastal curve demo",
                "isSampleData": True,
                "updatedAt": now.isoformat(),
            },
            "rs-omr-kelambakkam": {
                "id": "ah-3",
                "roadSectionId": "rs-omr-kelambakkam",
                "historicalIncidentsCount": 2,
                "severityIndex": 0.4,
                "note": "Sample baseline record for school zone demo",
                "isSampleData": True,
                "updatedAt": now.isoformat(),
            },
            "rs-rural-thiruporur": {
                "id": "ah-4",
                "roadSectionId": "rs-rural-thiruporur",
                "historicalIncidentsCount": 4,
                "severityIndex": 0.72,
                "note": "Sample baseline record for rural corridor demo",
                "isSampleData": True,
                "updatedAt": now.isoformat(),
            },
            "rs-nh32-tindivanam": {
                "id": "ah-5",
                "roadSectionId": "rs-nh32-tindivanam",
                "historicalIncidentsCount": 5,
                "severityIndex": 0.85,
                "note": "Sample baseline record for damaged bypass demo",
                "isSampleData": True,
                "updatedAt": now.isoformat(),
            },
            "rs-rural-kanchipuram": {
                "id": "ah-6",
                "roadSectionId": "rs-rural-kanchipuram",
                "historicalIncidentsCount": 0,
                "severityIndex": 0.1,
                "note": "Sample baseline record for rural agricultural road",
                "isSampleData": True,
                "updatedAt": now.isoformat(),
            },
        }

        rng = random.Random(42)
        vehicle_types = ["Car", "Two-Wheeler", "Bus", "Truck", "LCV"]
        speed_profiles = {
            "rs-nh48-sriperumbudur": (72, 11),
            "rs-ecr-mahabalipuram": (63, 12),
            "rs-omr-kelambakkam": (42, 9),
            "rs-rural-thiruporur": (56, 14),
            "rs-nh32-tindivanam": (82, 16),
            "rs-rural-kanchipuram": (38, 7),
        }

        speed_readings: List[Dict[str, Any]] = []
        for idx in range(42):
            rs = road_sections[idx % len(road_sections)]
            mean, sd = speed_profiles[rs["id"]]
            speed = round(max(18.0, rng.gauss(mean, sd)), 1)
            limit = rs["speedLimitKmh"]
            status = _classify_speed(speed, limit)
            ts = (now - timedelta(minutes=(42 - idx) * 6)).isoformat()
            speed_readings.append(
                {
                    "id": f"sr-seed-{idx + 1:03d}",
                    "roadSectionId": rs["id"],
                    "roadName": rs["name"],
                    "speedKmh": speed,
                    "speedLimitKmh": limit,
                    "status": status,
                    "source": "simulated",
                    "vehicleType": rng.choice(vehicle_types),
                    "timestamp": ts,
                }
            )

        state = {
            "users": users,
            "road_sections": road_sections,
            "speed_readings": speed_readings,
            "weather_conditions": weather_conditions,
            "accident_history": accident_history,
            "risk_assessments": [],
            "alerts": [],
            "alert_settings": {
                "warningThresholdPct": 100,
                "highSpeedThresholdPct": 120,
                "autoAlertOnHighRisk": True,
                "autoAlertOnOverspeed": True,
                "simulationEnabled": True,
            },
        }
        self.state = state
        self.recompute_all_risks(generate_alerts=True)
        return self.state

    def recompute_all_risks(self, generate_alerts: bool = False) -> List[Dict[str, Any]]:
        assessments: List[Dict[str, Any]] = []
        for rs in self.state["road_sections"]:
            rid = rs["id"]
            readings = [r for r in self.state["speed_readings"] if r["roadSectionId"] == rid][-30:]
            weather = self.state["weather_conditions"].get(
                rid, {"condition": "clear", "visibilityMeters": 800}
            )
            history = self.state["accident_history"].get(
                rid, {"historicalIncidentsCount": 0}
            )
            assessment = self.risk_engine.assess_road_section(rs, readings, weather, history)
            assessment["id"] = f"ra-{rid}"
            assessments.append(assessment)
            self._sync_doc("risk_assessments", assessment["id"], assessment)

            if generate_alerts and assessment["riskCategory"] == "high":
                self._ensure_high_risk_alert(rs, assessment)

        self.state["risk_assessments"] = assessments
        self._save()
        return assessments

    def _ensure_high_risk_alert(self, rs: Dict[str, Any], assessment: Dict[str, Any]) -> None:
        existing = [
            a
            for a in self.state["alerts"]
            if a["roadSectionId"] == rs["id"]
            and a["alertType"] == "high_risk_corridor"
            and a["status"] == "active"
        ]
        if existing:
            return
        alert = {
            "id": f"al-{uuid.uuid4().hex[:8]}",
            "roadSectionId": rs["id"],
            "roadName": rs["name"],
            "alertType": "high_risk_corridor",
            "severity": "high",
            "message": (
                f"High Risk Score ({assessment['riskScore']}/100) detected on {rs['name']}. "
                f"Primary factor: {assessment['factors'][0]['factor']}."
            ),
            "status": "active",
            "source": "simulated",
            "timestamp": _utc_now(),
        }
        self.state["alerts"].insert(0, alert)
        self._sync_doc("alerts", alert["id"], alert)

    def add_speed_reading(
        self,
        road_section_id: str,
        speed_kmh: float,
        source: str = "manual",
        vehicle_type: str = "Car",
    ) -> Dict[str, Any]:
        rs = next((r for r in self.state["road_sections"] if r["id"] == road_section_id), None)
        if not rs:
            raise ValueError(f"Unknown roadSectionId: {road_section_id}")

        settings = self.state["alert_settings"]
        status = _classify_speed(
            float(speed_kmh),
            float(rs["speedLimitKmh"]),
            float(settings["warningThresholdPct"]),
            float(settings["highSpeedThresholdPct"]),
        )

        reading = {
            "id": f"sr-{uuid.uuid4().hex[:8]}",
            "roadSectionId": rs["id"],
            "roadName": rs["name"],
            "speedKmh": round(float(speed_kmh), 1),
            "speedLimitKmh": int(rs["speedLimitKmh"]),
            "status": status,
            "source": source,
            "vehicleType": vehicle_type,
            "timestamp": _utc_now(),
        }
        self.state["speed_readings"].append(reading)
        if len(self.state["speed_readings"]) > 500:
            self.state["speed_readings"] = self.state["speed_readings"][-500:]
        self._sync_doc("speed_readings", reading["id"], reading)

        if status in ("warning", "high_speed") and settings.get("autoAlertOnOverspeed", True):
            alert = {
                "id": f"al-{uuid.uuid4().hex[:8]}",
                "roadSectionId": rs["id"],
                "roadName": rs["name"],
                "alertType": "speed_violation",
                "severity": "high" if status == "high_speed" else "medium",
                "message": (
                    f"{vehicle_type} recorded at {reading['speedKmh']} km/h in a "
                    f"{rs['speedLimitKmh']} km/h zone on {rs['name']} [{source.upper()}]."
                ),
                "status": "active",
                "source": source,
                "timestamp": _utc_now(),
            }
            self.state["alerts"].insert(0, alert)
            if len(self.state["alerts"]) > 200:
                self.state["alerts"] = self.state["alerts"][:200]
            self._sync_doc("alerts", alert["id"], alert)

        self.recompute_all_risks(generate_alerts=settings.get("autoAlertOnHighRisk", True))
        return reading

    def generate_simulated_tick(self, count: int = 3) -> List[Dict[str, Any]]:
        created: List[Dict[str, Any]] = []
        vehicle_types = ["Car", "Two-Wheeler", "Bus", "Truck", "LCV"]
        for _ in range(max(1, min(count, 20))):
            rs = random.choice(self.state["road_sections"])
            limit = float(rs["speedLimitKmh"])
            # Realistic distribution: ~70% normal, ~20% warning, ~10% high_speed
            roll = random.random()
            if roll < 0.70:
                speed = random.uniform(limit * 0.6, limit * 0.98)
            elif roll < 0.90:
                speed = random.uniform(limit * 1.02, limit * 1.19)
            else:
                speed = random.uniform(limit * 1.22, limit * 1.48)
            created.append(
                self.add_speed_reading(
                    road_section_id=rs["id"],
                    speed_kmh=round(speed, 1),
                    source="simulated",
                    vehicle_type=random.choice(vehicle_types),
                )
            )
        return created
