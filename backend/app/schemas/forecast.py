from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class WeatherObservationInput(BaseModel):
    humidity: float = Field(..., description="Relative humidity percentage (0-100)", ge=0.0, le=100.0)
    pressure: float = Field(..., description="Surface atmospheric pressure in hPa (950-1050)", ge=950.0, le=1050.0)
    cloud_cover: float = Field(default=50.0, description="Mean cloud cover fraction percentage (0-100)", ge=0.0, le=100.0)
    wind_speed: float = Field(default=12.0, description="Max wind speed in km/h", ge=0.0)
    rain_today: float = Field(default=0.0, description="Observed rainfall volume today in mm", ge=0.0)
    rain_streak_days: Optional[int] = Field(default=0, description="Consecutive precipitation streak days", ge=0)
    temp: Optional[float] = Field(default=28.0, description="Ambient mean temperature in Celsius")
    elevation: Optional[float] = Field(default=9.0, description="Station elevation above mean sea level in meters")
    latitude: Optional[float] = Field(default=22.57, description="Geographical latitude in decimal degrees")

class PredictionResult(BaseModel):
    is_rain: bool
    rain_probability: float
    predicted_amount_mm: float
    category: str
    tone: str
    advisory: str
    confidence_tier: str
    timestamp: str

class LiveTelemetryResponse(BaseModel):
    source: str
    coordinates: Dict[str, float]
    current_observation: Dict[str, Any]
    forecast: PredictionResult

class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    model_loaded: bool
    features_count: int
