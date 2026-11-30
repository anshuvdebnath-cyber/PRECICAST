from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes.predict import router as predict_router
from .routes.telemetry import router as telemetry_router
from .services.model_service import model_service
from .schemas.forecast import HealthResponse

app = FastAPI(
    title="PRECICAST Backend API",
    description="Operational Next-Day Rainfall Forecasting API for Kolkata Microclimate (22.57°N, 88.36°E). Powered by Copernicus ECMWF ERA5 Reanalysis & Two-Stage XGBoost.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Configure CORS for seamless frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(predict_router)
app.include_router(telemetry_router)

@app.get("/", tags=["Root"])
def root_endpoint():
    return {
        "engine": "PRECICAST Atmospheric Intelligence API",
        "region": "West Bengal (23 Districts · All Coordinates)",
        "status": "Online",
        "docs": "/docs",
        "endpoints": [
            "/api/health",
            "/api/live",
            "/api/upcoming",
            "/api/stations-live",
            "/api/predict",
            "/api/metrics",
            "/api/historical",
        ]
    }

@app.get("/api/health", response_model=HealthResponse, tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": "precicast-backend",
        "version": "1.0.0",
        "model_loaded": model_service.is_loaded,
        "features_count": 34,
    }
