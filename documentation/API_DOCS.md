# SAFEWAY AI — REST API Documentation

Base URL: `http://localhost:5000/api`

Role-based endpoints read `X-User-Role` (`admin`, `traffic_authority`, `public_user`).

## Health & System
- `GET /api/health` — Service status, Firebase connection state, ML architecture metadata, and hardware status (`physicalSensorsConnected: false`).

## Dashboard
- `GET /api/dashboard` — KPIs, risk distribution, speed trend series, recent alerts, and per-road summary stats.

## Road Sections
- `GET /api/roads` — List all road sections with latest risk assessment, weather, and sample accident history.
- `POST /api/roads` *(Admin, Traffic Authority)* — Create a road section.
- `PUT /api/roads/<road_id>` *(Admin, Traffic Authority)* — Update road section details or speed limit.
- `DELETE /api/roads/<road_id>` *(Admin)* — Delete a road section.

## Smart Speed Monitoring & Simulation
- `GET /api/speeds?roadSectionId=&status=&source=&limit=` — Filterable speed readings.
- `POST /api/speeds` — Submit a manual speed reading (`source: "manual"`).
- `POST /api/simulate/tick` — Generate simulated traffic readings (`{ "count": 3 }`).
- `POST /api/simulate/reset` *(Admin)* — Reset demonstration data to initial seed.

## AI Road Risk Prediction
- `GET /api/risks` — List current risk assessments and ML pipeline metadata.
- `POST /api/risks/evaluate` — Run a non-mutating what-if risk evaluation with custom speed, condition, weather, and visibility inputs.

## Weather & Alerts
- `PUT /api/weather/<road_id>` *(Admin, Traffic Authority)* — Update weather and visibility conditions and recalculate risk.
- `GET /api/alerts?status=&severity=` — List alerts.
- `POST /api/alerts` *(Admin, Traffic Authority)* — Create a manual advisory alert.
- `PATCH /api/alerts/<alert_id>` *(Admin, Traffic Authority)* — Update alert status (`active`, `acknowledged`, `resolved`).
- `GET /api/settings` / `PUT /api/settings` *(Admin, Traffic Authority)* — Configure speed warning thresholds and simulation toggles.

## Users & Reports
- `POST /api/auth/session` — Sync/register user profile (no passwords stored).
- `GET /api/users` *(Admin)*, `PATCH /api/users/<uid>` *(Admin)*, `DELETE /api/users/<uid>` *(Admin)*
- `GET /api/reports/export?format=csv|json` *(Admin, Traffic Authority)* — Download safety report.

## IoT Hardware Ingestion (Future-Ready)
- `POST /api/sensors/speed` — Requires header `X-Sensor-Key: <SENSOR_API_KEY>`. Body: `{ "roadSectionId": "...", "speedKmh": 78.5, "vehicleType": "Car" }`.
