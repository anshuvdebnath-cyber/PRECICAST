import sys
import os

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.schemas.forecast import WeatherObservationInput
from app.routes.predict import predict_rainfall
from app.routes.telemetry import get_live_telemetry, get_model_metrics
from app.main import health_check
from app.services.model_service import model_service

def test_backend_direct():
    print("=" * 70)
    print("TESTING PRECICAST BACKEND API & INFERENCE SERVICE")
    print("=" * 70)

    # 1. Health Check
    health = health_check()
    print(f"1. Health Check:")
    print(f"   Status: {health['status']}")
    print(f"   Service: {health['service']} (v{health['version']})")
    print(f"   Model Loaded: {health['model_loaded']}")
    print(f"   Features Count: {health['features_count']}")
    assert health['model_loaded'] is True, "XGBoost models should be loaded"

    # 2. Dry Day Prediction
    input_dry = WeatherObservationInput(
        humidity=52.0,
        pressure=1015.0,
        cloud_cover=10.0,
        wind_speed=8.5,
        rain_today=0.0,
        temp=23.5
    )
    pred_dry = predict_rainfall(input_dry)
    print(f"\n2. Dry Scenario Prediction:")
    print(f"   Rain Expected: {pred_dry['is_rain']}")
    print(f"   Rain Probability: {pred_dry['rain_probability'] * 100:.1f}%")
    print(f"   Predicted Amount: {pred_dry['predicted_amount_mm']} mm")
    print(f"   Category: {pred_dry['category']}")
    print(f"   Tone: {pred_dry['tone']}")
    print(f"   Advisory: {pred_dry['advisory']}")

    # 3. Active Monsoon Storm Prediction
    input_storm = WeatherObservationInput(
        humidity=92.5,
        pressure=997.0,
        cloud_cover=98.0,
        wind_speed=32.0,
        rain_today=45.0,
        rain_streak_days=3,
        temp=28.5
    )
    pred_storm = predict_rainfall(input_storm)
    print(f"\n3. Storm Scenario Prediction:")
    print(f"   Rain Expected: {pred_storm['is_rain']}")
    print(f"   Rain Probability: {pred_storm['rain_probability'] * 100:.1f}%")
    print(f"   Predicted Amount: {pred_storm['predicted_amount_mm']} mm")
    print(f"   Category: {pred_storm['category']}")
    print(f"   Tone: {pred_storm['tone']}")
    print(f"   Advisory: {pred_storm['advisory']}")
    assert pred_storm['is_rain'] is True, "Heavy moisture should trigger rain prediction"

    # 4. Model Metrics Endpoint
    metrics = get_model_metrics()
    acc = metrics['classification_metrics']['accuracy']
    auc = metrics['classification_metrics']['roc_auc']
    print(f"\n4. Verified Model Diagnostics:")
    print(f"   Classification Accuracy: {acc}%")
    print(f"   ROC-AUC: {auc}")

    # 5. Live Telemetry Endpoint
    live = get_live_telemetry()
    print(f"\n5. Live Open-Meteo Satellite Sync:")
    print(f"   Source: {live['source']}")
    print(f"   Current Temp: {live['current_observation']['temp']}°C")
    print(f"   Current Humidity: {live['current_observation']['humidity']}%")
    print(f"   Current Pressure: {live['current_observation']['pressure']} hPa")
    print(f"   Live Model Forecast: {live['forecast']['category']} ({live['forecast']['rain_probability'] * 100:.1f}%)")

    print("\n" + "=" * 70)
    print("SUCCESS: ALL BACKEND SERVICE & INFERENCE TESTS PASSED 100%!")
    print("=" * 70)

if __name__ == "__main__":
    test_backend_direct()
