"""Automated tests for SAFEWAY AI backend & explainable risk engine."""

import sys
from pathlib import Path

import pytest

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app import app  # noqa: E402


@pytest.fixture()
def client():
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "ok"
    assert data["physicalSensorsConnected"] is False
    assert data["demonstrationMode"] is True


def test_dashboard_and_roads(client):
    dash = client.get("/api/dashboard")
    assert dash.status_code == 200
    d_json = dash.get_json()
    assert d_json["kpis"]["totalRoadSections"] >= 6
    assert "riskDistribution" in d_json

    roads = client.get("/api/roads")
    assert roads.status_code == 200
    assert len(roads.get_json()["roads"]) >= 6


def test_manual_speed_and_alert_generation(client):
    res = client.post(
        "/api/speeds",
        json={
            "roadSectionId": "rs-omr-kelambakkam",
            "speedKmh": 78,
            "vehicleType": "Car",
        },
    )
    assert res.status_code == 201
    reading = res.get_json()["reading"]
    assert reading["status"] == "high_speed"
    assert reading["source"] == "manual"


def test_rbac_enforcement(client):
    res = client.post(
        "/api/roads",
        headers={"X-User-Role": "public_user"},
        json={"name": "Unauthorized Road"},
    )
    assert res.status_code == 403

    res_admin = client.post(
        "/api/roads",
        headers={"X-User-Role": "admin"},
        json={"name": "Test Rural Corridor", "speedLimitKmh": 50},
    )
    assert res_admin.status_code == 201
    rid = res_admin.get_json()["road"]["id"]

    del_res = client.delete(f"/api/roads/{rid}", headers={"X-User-Role": "admin"})
    assert del_res.status_code == 200


def test_what_if_risk_evaluation(client):
    res = client.post(
        "/api/risks/evaluate",
        json={
            "speedLimitKmh": 50,
            "avgSpeedKmh": 75,
            "violationRatePct": 60,
            "roadCondition": "poor",
            "weatherCondition": "fog",
            "visibilityMeters": 120,
            "historicalIncidentsCount": 4,
        },
    )
    assert res.status_code == 200
    assessment = res.get_json()["assessment"]
    assert 0 <= assessment["riskScore"] <= 100
    assert assessment["riskCategory"] == "high"
    assert len(assessment["factors"]) == 5


def test_iot_sensor_endpoint_security(client):
    unauth = client.post(
        "/api/sensors/speed",
        json={"roadSectionId": "rs-nh48-sriperumbudur", "speedKmh": 85},
    )
    assert unauth.status_code == 401

    auth = client.post(
        "/api/sensors/speed",
        headers={"X-Sensor-Key": "safeway-demo-sensor-key-change-me"},
        json={"roadSectionId": "rs-nh48-sriperumbudur", "speedKmh": 85},
    )
    assert auth.status_code == 201
    assert auth.get_json()["reading"]["source"] == "sensor_api"
