import json
import os
import secrets
from contextlib import asynccontextmanager
from typing import Any, Dict

import joblib
import numpy as np
from fastapi import FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, model_validator

ml_models: Dict[str, Any] = {}
ml_metadata: Dict[str, Any] = {}

INTERNAL_ML_TOKEN = os.getenv("INTERNAL_ML_TOKEN", "internal-fleettrack-ml-token-secure-2026")

class TripSummary(BaseModel):
    rental_id: str = Field(..., min_length=1, max_length=100, description="Identificador único del contrato")
    max_speed: float = Field(..., ge=0, le=250, description="Velocidad máxima registrada (km/h)")
    avg_speed: float = Field(..., ge=0, le=250, description="Velocidad promedio registrada (km/h)")
    hard_braking_events: int = Field(..., ge=0, le=10000, description="Total de desaceleraciones bruscas (<-3.0 m/s²)")
    sudden_accelerations: int = Field(..., ge=0, le=10000, description="Total de aceleraciones repentinas (>3.0 m/s²)")

    @model_validator(mode="after")
    def validate_speed_relationship(self):
        if self.avg_speed > self.max_speed:
            raise ValueError("avg_speed cannot exceed max_speed")
        return self

class RiskPredictionResponse(BaseModel):
    rental_id: str
    cluster_id: int
    risk_level: str
    risk_score: float

@asynccontextmanager
async def lifespan(app: FastAPI):
    base_dir = os.path.dirname(os.path.abspath(__file__))
    model_path = os.path.join(base_dir, "models", "kmeans_model.joblib")
    scaler_path = os.path.join(base_dir, "models", "scaler.joblib")
    meta_path = os.path.join(base_dir, "models", "model_metadata.json")

    if not os.path.exists(model_path) or not os.path.exists(scaler_path):
        raise RuntimeError("Artifacts missing. Run train_model.py first.")

    print("[Lifespan] Loading models and deterministic metadata...")
    ml_models["kmeans"] = joblib.load(model_path)
    ml_models["scaler"] = joblib.load(scaler_path)

    if os.path.exists(meta_path):
        with open(meta_path, "r", encoding="utf-8") as f:
            ml_metadata.update(json.load(f))

    print("[Lifespan] Microservice ready for inference.")
    yield
    ml_models.clear()
    ml_metadata.clear()
    print("[Lifespan] Memory released.")

app = FastAPI(
    title="FleetTrack GPS Telemetry Driver Risk Profiler API",
    description="Microservicio de inferencia K-Means para clasificación conductual de conductores.",
    version="2.0.0",
    lifespan=lifespan,
)

# Explicit CORS restrict to localhost backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4000", "http://127.0.0.1:4000"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

@app.get("/health", status_code=status.HTTP_200_OK)
def health_check():
    is_ready = "kmeans" in ml_models and "scaler" in ml_models
    return {
        "status": "healthy" if is_ready else "degraded",
        "model_loaded": is_ready,
        "metrics": ml_metadata.get("metrics", {}),
    }

@app.post(
    "/api/predict-risk",
    response_model=RiskPredictionResponse,
    status_code=status.HTTP_200_OK,
    summary="Clasificar Perfil de Riesgo de Conductor",
)
def predict_risk(
    trip: TripSummary,
    x_internal_token: str | None = Header(None, alias="X-Internal-Token"),
) -> RiskPredictionResponse:
    # Security: Require valid internal token
    if not x_internal_token or not secrets.compare_digest(x_internal_token, INTERNAL_ML_TOKEN):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Acceso no autorizado al servicio de inferencia.",
        )

    scaler = ml_models.get("scaler")
    kmeans = ml_models.get("kmeans")

    if scaler is None or kmeans is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Modelos no cargados en memoria.",
        )

    try:
        # Fast array inference without pandas DataFrame overhead
        raw_features = np.array([[
            trip.max_speed,
            trip.avg_speed,
            float(trip.hard_braking_events),
            float(trip.sudden_accelerations),
        ]], dtype=np.float64)

        scaled_features = scaler.transform(raw_features)
        raw_cluster = int(kmeans.predict(scaled_features)[0])

        # Retrieve deterministic mapping from metadata
        det_map = ml_metadata.get("deterministic_mapping", {})
        mapping = det_map.get(str(raw_cluster), {})

        cluster_id = mapping.get("risk_id", raw_cluster)
        risk_level = mapping.get("label", "Riesgo Moderado")

        # Compute continuous risk score (0.0 - 100.0)
        speed_comp = min(40.0, (trip.max_speed / 130.0) * 25.0 + (trip.avg_speed / 75.0) * 15.0)
        event_comp = min(60.0, trip.hard_braking_events * 8.0 + trip.sudden_accelerations * 6.0)
        risk_score = round(float(speed_comp + event_comp), 1)

        return RiskPredictionResponse(
            rental_id=trip.rental_id,
            cluster_id=cluster_id,
            risk_level=risk_level,
            risk_score=risk_score,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error procesando la inferencia de telemetría.",
        )
