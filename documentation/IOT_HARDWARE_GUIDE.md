# SAFEWAY AI — ESP32 / Arduino IoT Integration Guide (Future-Ready)

> **Status**: Hardware integration is **architecture-ready**. No physical sensors are connected in the current software prototype; all live readings in demo mode are simulated or manually entered.

## Recommended Hardware Stack
- **Microcontroller**: ESP32 (built-in Wi-Fi) or Arduino + ESP8266
- **Speed Sensors**:
  - Dual IR / Ultrasonic break-beam sensors (time-of-flight over fixed distance `d`)
  - Or Doppler Radar speed module (e.g., HB100 / RCWL-0516 / HLK-LD2410)
- **Power**: Solar + LiFePO4 battery pack for rural roadside deployment

## Secure Ingestion Endpoint
- **URL**: `POST http://<BACKEND_HOST>:5000/api/sensors/speed`
- **Headers**:
  - `Content-Type: application/json`
  - `X-Sensor-Key: <SENSOR_API_KEY from .env>`
- **Payload**:
```json
{
  "roadSectionId": "rs-nh48-sriperumbudur",
  "speedKmh": 84.2,
  "vehicleType": "Detected Vehicle"
}
```

## Sample ESP32 Sketch (Pseudocode)
```cpp
#include <WiFi.h>
#include <HTTPClient.h>

const char* SERVER_URL = "http://192.168.1.10:5000/api/sensors/speed";
const char* SENSOR_KEY = "safeway-demo-sensor-key-change-me";

void sendSpeedReading(float speedKmh) {
  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Sensor-Key", SENSOR_KEY);
  String body = "{\"roadSectionId\":\"rs-nh48-sriperumbudur\",\"speedKmh\":" + String(speedKmh, 1) + "}";
  http.POST(body);
  http.end();
}
```
