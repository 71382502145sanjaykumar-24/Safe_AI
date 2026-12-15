"""Explainable Road Risk Scoring Engine for SAFEWAY AI.

Calculates a 0-100 road risk score using a transparent, weighted baseline model
combining vehicle speed patterns, road conditions, weather/visibility, and
sample historical incident context.
"""

from __future__ import annotations

from datetime import datetime, timezone
import math
from typing import Any, Dict, List

try:
    import numpy as np
    import pandas as pd
    _HAS_DATA_LIBS = True
except ImportError:
    np = None
    pd = None
    _HAS_DATA_LIBS = False


class RoadRiskEngine:
    """Transparent baseline road risk scoring engine (0-100)."""

    ROAD_CONDITION_WEIGHTS = {
        "good": 2.0,
        "moderate": 8.0,
        "poor": 15.0,
        "damaged": 20.0,
    }

    REGION_MODIFIER = {
        "highway": 0.0,
        "rural": 3.0,
        "school_zone": 4.0,
        "ghat_curve": 5.0,
    }

    WEATHER_WEIGHTS = {
        "clear": 0.0,
        "cloudy": 2.0,
        "night_low_light": 7.0,
        "rain": 10.0,
        "fog": 14.0,
        "storm": 16.0,
    }

    DISCLAIMER = (
        "Risk scores are preventive safety indicators from a transparent baseline "
        "heuristic model using simulated/demo inputs. They are NOT confirmed "
        "accident forecasts."
    )

    @staticmethod
    def categorize_risk(score: float) -> str:
        """Map numeric 0-100 risk score to low, medium, or high category."""
        if score >= 70:
            return "high"
        if score >= 35:
            return "medium"
        return "low"

    def assess_road_section(
        self,
        road_section: Dict[str, Any],
        speed_readings: List[Dict[str, Any]],
        weather: Dict[str, Any],
        accident_history: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Compute an explainable 0-100 risk assessment for a single road section."""
        speed_limit = float(road_section.get("speedLimitKmh", 60))
        road_condition = str(road_section.get("roadCondition", "moderate")).lower()
        region_type = str(road_section.get("regionType", "rural")).lower()

        weather_cond = str(weather.get("condition", "clear")).lower()
        visibility_m = float(weather.get("visibilityMeters", 800))
        historical_count = int(accident_history.get("historicalIncidentsCount", 0))

        # 1. Speed Pattern & Violation Risk (0 - 35 pts)
        speeds = [float(r.get("speedKmh", 0)) for r in speed_readings if r.get("speedKmh") is not None]
        if speeds:
            if _HAS_DATA_LIBS:
                df = pd.DataFrame({"speed": speeds})
                avg_speed = float(df["speed"].mean())
                max_speed = float(df["speed"].max())
                std_speed = float(df["speed"].std(ddof=0)) if len(speeds) > 1 else 0.0
                violations = df[df["speed"] > speed_limit]
                violation_rate = float(len(violations) / len(df))
                severe_outliers = int((df["speed"] > speed_limit * 1.25).sum())
            else:
                avg_speed = sum(speeds) / len(speeds)
                max_speed = max(speeds)
                variance = sum((s - avg_speed) ** 2 for s in speeds) / len(speeds)
                std_speed = math.sqrt(variance) if len(speeds) > 1 else 0.0
                violation_rate = sum(1 for s in speeds if s > speed_limit) / len(speeds)
                severe_outliers = sum(1 for s in speeds if s > speed_limit * 1.25)
            excess_ratio = max(0.0, (avg_speed - speed_limit) / max(speed_limit, 1.0))
        else:
            avg_speed = speed_limit * 0.75
            max_speed = avg_speed
            std_speed = 0.0
            violation_rate = 0.0
            excess_ratio = 0.0
            severe_outliers = 0

        speed_violation_pts = min(22.0, violation_rate * 26.0)
        speed_excess_pts = min(8.0, excess_ratio * 20.0)
        speed_variance_pts = min(5.0, (std_speed / 25.0) * 5.0)
        speed_score = round(min(35.0, speed_violation_pts + speed_excess_pts + speed_variance_pts), 1)

        # 2. Road Condition & Geometry Risk (0 - 20 pts)
        base_cond = self.ROAD_CONDITION_WEIGHTS.get(road_condition, 8.0)
        region_mod = self.REGION_MODIFIER.get(region_type, 2.0)
        condition_score = round(min(20.0, base_cond + region_mod), 1)

        # 3. Weather & Visibility Risk (0 - 20 pts)
        weather_base = self.WEATHER_WEIGHTS.get(weather_cond, 2.0)
        if visibility_m < 150:
            vis_penalty = 8.0
        elif visibility_m < 350:
            vis_penalty = 5.0
        elif visibility_m < 600:
            vis_penalty = 2.0
        else:
            vis_penalty = 0.0
        weather_score = round(min(20.0, weather_base + vis_penalty), 1)

        # 4. Historical Incident Baseline (0 - 15 pts)
        history_score = round(min(15.0, historical_count * 2.5), 1)

        # 5. Severe Overspeeding Outlier Risk (0 - 10 pts)
        outlier_ratio = (severe_outliers / len(speeds)) if speeds else 0.0
        outlier_score = round(min(10.0, outlier_ratio * 25.0 + (2.0 if max_speed > speed_limit * 1.35 else 0.0)), 1)

        raw_total = speed_score + condition_score + weather_score + history_score + outlier_score
        total_score = round(min(100.0, max(0.0, float(raw_total))), 1)
        category = self.categorize_risk(total_score)

        factors = [
            {
                "factor": "Speeding & Traffic Variance",
                "contribution": speed_score,
                "maxContribution": 35,
                "severity": "high" if speed_score >= 22 else ("medium" if speed_score >= 12 else "low"),
                "explanation": (
                    f"{round(violation_rate * 100, 1)}% of {len(speeds)} readings exceeded "
                    f"the {int(speed_limit)} km/h limit (avg {round(avg_speed, 1)} km/h, "
                    f"std dev {round(std_speed, 1)} km/h)."
                    if speeds
                    else "No recent speed readings recorded; baseline assumption applied."
                ),
            },
            {
                "factor": "Road Surface & Geometry",
                "contribution": condition_score,
                "maxContribution": 20,
                "severity": "high" if condition_score >= 14 else ("medium" if condition_score >= 8 else "low"),
                "explanation": f"Surface condition is '{road_condition}' on a '{region_type}' corridor.",
            },
            {
                "factor": "Weather & Visibility",
                "contribution": weather_score,
                "maxContribution": 20,
                "severity": "high" if weather_score >= 13 else ("medium" if weather_score >= 6 else "low"),
                "explanation": f"Weather is '{weather_cond}' with {int(visibility_m)}m visibility.",
            },
            {
                "factor": "Historical Incident Context (Sample)",
                "contribution": history_score,
                "maxContribution": 15,
                "severity": "high" if history_score >= 10 else ("medium" if history_score >= 5 else "low"),
                "explanation": f"{historical_count} sample historical incident(s) logged for this corridor.",
            },
            {
                "factor": "Extreme Speed Outliers",
                "contribution": outlier_score,
                "maxContribution": 10,
                "severity": "high" if outlier_score >= 6 else ("medium" if outlier_score >= 3 else "low"),
                "explanation": f"{severe_outliers} reading(s) exceeded 125% of speed limit (max {round(max_speed, 1)} km/h).",
            },
        ]
        factors.sort(key=lambda item: item["contribution"], reverse=True)

        recommendations = self._generate_recommendations(
            category=category,
            violation_rate=violation_rate,
            road_condition=road_condition,
            weather_cond=weather_cond,
            visibility_m=visibility_m,
            speed_limit=speed_limit,
        )

        return {
            "roadSectionId": road_section.get("id"),
            "roadName": road_section.get("name"),
            "riskScore": total_score,
            "riskCategory": category,
            "factors": factors,
            "metrics": {
                "readingCount": len(speeds),
                "avgSpeedKmh": round(avg_speed, 1),
                "maxSpeedKmh": round(max_speed, 1),
                "violationRatePct": round(violation_rate * 100, 1),
                "speedLimitKmh": int(speed_limit),
            },
            "recommendations": recommendations,
            "modelInfo": {
                "name": "SAFEWAY Explainable Baseline Scorer",
                "version": "1.0.0",
                "type": "transparent_weighted_heuristic",
                "mlArchitectureReady": True,
                "disclaimer": self.DISCLAIMER,
            },
            "isSimulated": True,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

    @staticmethod
    def _generate_recommendations(
        category: str,
        violation_rate: float,
        road_condition: str,
        weather_cond: str,
        visibility_m: float,
        speed_limit: float,
    ) -> List[str]:
        recs: List[str] = []
        if violation_rate >= 0.25:
            recs.append(
                f"Deploy dynamic speed-feedback signage and targeted enforcement (limit {int(speed_limit)} km/h)."
            )
        if road_condition in ("poor", "damaged"):
            recs.append("Schedule urgent road surface maintenance and install temporary caution markers.")
        if weather_cond in ("fog", "storm", "rain") or visibility_m < 350:
            recs.append("Activate low-visibility / weather advisory alerts for approaching drivers.")
        if category == "high":
            recs.append("Flag corridor for Traffic Authority review and consider temporary speed-limit reduction.")
        if not recs:
            recs.append("Maintain routine monitoring; current indicators remain within normal thresholds.")
        return recs
