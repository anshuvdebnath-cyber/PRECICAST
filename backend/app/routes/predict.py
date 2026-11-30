from fastapi import APIRouter, HTTPException
from ..schemas.forecast import WeatherObservationInput, PredictionResult
from ..services.model_service import model_service

router = APIRouter(prefix="/api", tags=["Prediction"])

@router.post("/predict", response_model=PredictionResult)
def predict_rainfall(observation: WeatherObservationInput):
    """
    Run two-stage XGBoost model inference on custom weather observations.
    """
    try:
        result = model_service.predict(observation.dict())
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction inference failed: {str(e)}")
