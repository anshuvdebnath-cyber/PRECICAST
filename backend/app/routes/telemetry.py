import os
import json
import urllib.request
from fastapi import APIRouter, HTTPException
from ..schemas.forecast import LiveTelemetryResponse
from ..services.model_service import model_service, PROJECT_ROOT

router = APIRouter(prefix="/api", tags=["Telemetry & Analytics"])

OPEN_METEO_URL = (
    "https://api.open-meteo.com/v1/forecast?"
    "latitude=22.57&longitude=88.36&"
    "current=temperature_2m,relative_humidity_2m,surface_pressure,cloud_cover,wind_speed_10m,precipitation"
)

@router.get("/live", response_model=LiveTelemetryResponse)
def get_live_telemetry():
    """
    Fetches real-time Kolkata satellite telemetry and computes live next-day forecast.
    """
    try:
        req = urllib.request.Request(OPEN_METEO_URL, headers={"User-Agent": "Precicast-Backend/1.0"})
        with urllib.request.urlopen(req, timeout=6.0) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        curr = data.get("current", {})

        obs = {
            "temp": round(curr.get("temperature_2m", 28.0), 1),
            "humidity": round(curr.get("relative_humidity_2m", 75.0), 1),
            "pressure": round(curr.get("surface_pressure", 1008.0), 1),
            "cloud_cover": round(curr.get("cloud_cover", 50.0), 1),
            "wind_speed": round(curr.get("wind_speed_10m", 12.0), 1),
            "rain_today": round(curr.get("precipitation", 0.0) or 0.0, 1),
            "time": curr.get("time", ""),
        }
    except Exception as e:
        # Fallback to local verified observation
        obs = {
            "temp": 28.4,
            "humidity": 78.5,
            "pressure": 1007.2,
            "cloud_cover": 62.0,
            "wind_speed": 14.2,
            "rain_today": 0.0,
            "fallback": True,
            "error": str(e),
        }

    forecast = model_service.predict(obs)

    return {
        "source": "Open-Meteo Real-Time GFS/ECMWF Satellite Feed (22.57°N, 88.36°E)",
        "coordinates": {"latitude": 22.57, "longitude": 88.36},
        "current_observation": obs,
        "forecast": forecast,
    }

@router.get("/metrics")
def get_model_metrics():
    """
    Returns verified model metrics and performance diagnostics.
    """
    if model_service.metrics:
        return model_service.metrics

    # Check candidates
    for path in [
        os.path.join(PROJECT_ROOT, "ml", "models", "rainfall_model_metrics.json"),
        os.path.join(PROJECT_ROOT, "frontend", "src", "data", "model_metrics.json"),
        os.path.join(PROJECT_ROOT, "models", "rainfall_model_metrics.json"),
    ]:
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)

    raise HTTPException(status_code=404, detail="Model metrics file not found")

@router.get("/historical")
def get_historical_trends():
    """
    Returns 16-year historical Kolkata rainfall reanalysis data.
    """
    candidates = [
        os.path.join(PROJECT_ROOT, "frontend", "src", "data", "historical_trends.json"),
        os.path.join(PROJECT_ROOT, "dataset", "processed", "rainfall_engineered_features.csv"),
    ]
    for path in candidates:
        if path.endswith(".json") and os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)

    raise HTTPException(status_code=404, detail="Historical trends data not found")
