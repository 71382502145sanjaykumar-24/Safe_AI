# SAFEWAY AI

**AI-Based Smart Speed Monitoring and Road Safety System for Rural Roads and Highways**  
*IIT Madras Hackathon Prototype*

SAFEWAY AI is an intelligent road safety platform that monitors vehicle speeds, evaluates explainable 0–100 road risk scores, visualizes high-risk corridors on an interactive map, and issues preventive warnings—designed for both highways and rural road networks.

---

## Key Features

1. **Smart Speed Monitoring**
   - Live simulated traffic data generator (burst & auto-simulation modes)
   - Manual speed reading entry with configurable per-corridor speed limits
   - Automatic classification into `NORMAL`, `WARNING`, and `HIGH SPEED`
   - Clear source tagging (`SIMULATED`, `MANUAL`, `SENSOR API`)

2. **Explainable AI Road Risk Prediction (0–100)**
   - Transparent baseline scoring model combining:
     - Speeding & traffic variance (0–35 pts)
     - Road surface & corridor geometry (0–20 pts)
     - Weather & visibility conditions (0–20 pts)
     - Sample historical incident context (0–15 pts)
     - Extreme speed outliers (0–10 pts)
   - Interactive **What-If Risk Simulator**
   - Future-ready `scikit-learn` ML pipeline architecture (`ai_model/ml_pipeline.py`) awaiting validated real-world datasets
   - *Note: Risk scores are preventive safety indicators, not confirmed accident forecasts.*

3. **Intelligent Warning System**
   - Automated alerts for speed violations, high-risk corridors, and low-visibility weather
   - Manual authority advisory creation and alert lifecycle (`active` → `acknowledged` → `resolved`)

4. **Live Safety Dashboard & Interactive Road Risk Map**
   - KPI cards, Recharts speed trend graphs, and risk distribution charts
   - Leaflet + OpenStreetMap corridor markers (Green = Low, Yellow = Medium, Red = High Risk) clearly labeled as demonstration sample locations

5. **Role-Based Access Control (RBAC) & Admin Management**
   - Three roles: **Admin**, **Traffic Authority**, and **Public User**
   - Add/edit/delete road sections, configure speed limits, manage users/roles, and export CSV/JSON safety reports

6. **Future-Ready IoT Hardware Integration**
   - Secured `POST /api/sensors/speed` endpoint (`X-Sensor-Key`) ready for ESP32 / Arduino speed sensors (no physical sensors are connected in the software prototype)

---

## Project Structure

```text
SAFEWAY AI/
├── frontend/          # React + Vite + Tailwind CSS + Recharts + Leaflet
├── backend/           # Python Flask REST API & demonstration data store
├── ai_model/          # Explainable RoadRiskEngine & Scikit-learn ML architecture
├── firebase/          # Firestore security rules & composite indexes
├── documentation/     # API docs, Firestore schema & ESP32 IoT guide
├── .env.example       # Environment variable template
└── README.md
```

---

## Local Installation & Execution

### 1. Backend (Python Flask + AI Engine)
```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
backend\.venv\Scripts\python.exe backend\app.py
```
Backend runs on `http://localhost:5000`.

### 2. Frontend (React + Vite + Tailwind)
```powershell
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

### 3. Running Automated Backend Tests
```powershell
backend\.venv\Scripts\python.exe -m pytest backend\test_api.py -v
```

---

## Firebase Configuration (Optional for Demo)

SAFEWAY AI works out-of-the-box in **Demonstration Mode** without Firebase credentials. To connect live Firebase Authentication and Cloud Firestore:
1. Copy `.env.example` to `.env` (for backend) and `frontend/.env` (for Vite).
2. Add your Firebase Web SDK keys (`VITE_FIREBASE_*`) to `frontend/.env`.
3. Add your Firebase service account JSON path (`FIREBASE_SERVICE_ACCOUNT_PATH`) to `.env` (never commit this file or expose it in frontend code).
4. Deploy `firebase/firestore.rules` and `firebase/firestore.indexes.json` to your Firebase project.

---

## Documentation
- [REST API Documentation](documentation/API_DOCS.md)
- [Firestore Database Schema](documentation/DATABASE_SCHEMA.md)
- [ESP32 / Arduino IoT Integration Guide](documentation/IOT_HARDWARE_GUIDE.md)
