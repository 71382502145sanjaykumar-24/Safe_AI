# SAFEWAY AI — Database Schema Documentation (Firebase Firestore)

SAFEWAY AI uses 7 separate Firestore collections (mirrored in `backend/demo_data.json` when running in offline/demonstration mode). Passwords are **never** stored in Firestore; authentication is handled by Firebase Authentication.

## Collections

### 1. `users`
- `uid` (string, document ID): Firebase Auth UID
- `name` (string): Full display name
- `email` (string): User email
- `role` (string): `'admin' | 'traffic_authority' | 'public_user'`
- `status` (string): `'active' | 'suspended'`
- `department` (string): Organization or commuter label
- `createdAt` (ISO-8601 string)

### 2. `road_sections`
- `id` (string, document ID)
- `name` (string): Corridor name
- `highwayCode` (string): e.g., `NH-48`, `SH-49`
- `regionType` (string): `'highway' | 'rural' | 'ghat_curve' | 'school_zone'`
- `lat` (number), `lng` (number): Map coordinates (labeled `isSampleData: true` for demo)
- `speedLimitKmh` (number): Configured speed limit
- `roadCondition` (string): `'good' | 'moderate' | 'poor' | 'damaged'`
- `surfaceType` (string)
- `lengthKm` (number)
- `isSampleData` (boolean)
- `createdAt`, `updatedAt` (ISO-8601 string)

### 3. `speed_readings`
- `id` (string, document ID)
- `roadSectionId` (string)
- `roadName` (string)
- `speedKmh` (number)
- `speedLimitKmh` (number)
- `status` (string): `'normal' | 'warning' | 'high_speed'`
- `source` (string): `'simulated' | 'manual' | 'sensor_api'`
- `vehicleType` (string)
- `timestamp` (ISO-8601 string)

### 4. `risk_assessments`
- `id` (string, document ID)
- `roadSectionId` (string)
- `roadName` (string)
- `riskScore` (number, 0–100)
- `riskCategory` (string): `'low' | 'medium' | 'high'`
- `factors` (array of objects): `{ factor, contribution, maxContribution, severity, explanation }`
- `recommendations` (array of strings)
- `modelInfo` (object)
- `isSimulated` (boolean)
- `timestamp` (ISO-8601 string)

### 5. `alerts`
- `id` (string, document ID)
- `roadSectionId` (string)
- `roadName` (string)
- `alertType` (string): `'speed_violation' | 'high_risk_corridor' | 'weather_visibility' | 'road_condition'`
- `severity` (string): `'low' | 'medium' | 'high'`
- `message` (string)
- `status` (string): `'active' | 'acknowledged' | 'resolved'`
- `source` (string): `'simulated' | 'manual' | 'sensor_api'`
- `timestamp` (ISO-8601 string)

### 6. `weather_conditions`
- `id` (string, document ID)
- `roadSectionId` (string)
- `condition` (string): `'clear' | 'cloudy' | 'night_low_light' | 'rain' | 'fog' | 'storm'`
- `visibilityMeters` (number)
- `temperatureC` (number)
- `precipitationMm` (number)
- `isSimulated` (boolean)
- `updatedAt` (ISO-8601 string)

### 7. `accident_history`
- `id` (string, document ID)
- `roadSectionId` (string)
- `historicalIncidentsCount` (number)
- `severityIndex` (number, 0–1)
- `note` (string)
- `isSampleData` (boolean)
- `updatedAt` (ISO-8601 string)
