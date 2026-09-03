# Run with: uvicorn main:app --reload --port 8000
# Alternatively within venv: .\venv\Scripts\uvicorn.exe main:app --reload --port 8000

"""
Driving Behavior Risk Classification Microservice (FastAPI).

Author: Machine Learning Engineering Team
Description: High-performance FastAPI endpoint serving pre-trained K-Means
and StandardScaler pipelines for real-time driver risk profiling.
"""

import os
from contextlib import asynccontextmanager
from typing import Dict, Any

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, Field

# Global dictionary to hold model artifacts loaded once during lifespan
ml_models: Dict[str, Any] = {}

# Cluster label mapping determined by centroid analysis
CLUSTER_RISK_MAP: Dict[int, str] = {
    0: "Riesgo Medio",
    1: "Riesgo Alto",
    2: "Riesgo Bajo",
}

class TripSummary(BaseModel):
    """Payload representing aggregated telemetry trip metrics."""
    rental_id: str = Field(..., description="Unique rental session identifier")
    max_speed: float = Field(..., ge=0, le=250, description="Maximum recorded vehicle speed (km/h)")
    avg_speed: float = Field(..., ge=0, le=250, description="Average recorded vehicle speed (km/h)")
    hard_braking_events: int = Field(..., ge=0, description="Total count of abrupt deceleration events")
    sudden_accelerations: int = Field(..., ge=0, description="Total count of sharp acceleration events")

class RiskPredictionResponse(BaseModel):
    """Response structure containing the clustered risk classification."""
    rental_id: str
    cluster_id: int
    risk_level: str

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Manages the application lifecycle: loads ML artifacts into memory on startup
    and clears references upon shutdown.
    """
    base_dir = os.path.dirname(os.path.abspath(__file__))
    model_path = os.path.join(base_dir, "models", "kmeans_model.joblib")
    scaler_path = os.path.join(models_dir := os.path.join(base_dir, "models"), "scaler.joblib")

    if not os.path.exists(model_path) or not os.path.exists(scaler_path):
        raise RuntimeError(
            f"Missing model artifacts in {models_dir}. Ensure train_model.py has been executed."
        )

    print(f"[Lifespan] Loading KMeans model and StandardScaler into memory...")
    ml_models["kmeans"] = joblib.load(model_path)
    ml_models["scaler"] = joblib.load(scaler_path)
    print(f"[Lifespan] Artifacts loaded successfully. Microservice ready.")

    yield

    # Cleanup upon shutdown
    ml_models.clear()
    print("[Lifespan] Model memory released.")

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="GPS Telemetry Driver Risk Profiler API",
    description="K-Means inference service for classifying driving behavioral risk.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health", status_code=status.HTTP_200_OK)
async def health_check():
    """Health check endpoint to verify service and model availability."""
    is_ready = "kmeans" in ml_models and "scaler" in ml_models
    return {
        "status": "healthy" if is_ready else "degraded",
        "model_loaded": is_ready,
    }

@app.post(
    "/api/predict-risk",
    response_model=RiskPredictionResponse,
    status_code=status.HTTP_200_OK,
    summary="Classify Driver Risk Profile",
)
async def predict_risk(trip: TripSummary) -> RiskPredictionResponse:
    """
    Infers driving risk level by scaling trip features and predicting cluster ID.
    """
    scaler = ml_models.get("scaler")
    kmeans = ml_models.get("kmeans")

    if scaler is None or kmeans is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Machine learning models are not loaded in memory.",
        )

    try:
        import pandas as pd
        # Construct DataFrame matching training feature column names
        features_df = pd.DataFrame(
            [{
                "max_speed": trip.max_speed,
                "avg_speed": trip.avg_speed,
                "hard_braking_events": trip.hard_braking_events,
                "sudden_accelerations": trip.sudden_accelerations,
            }]
        )

        # Scale features using pre-fitted StandardScaler
        scaled_features = scaler.transform(features_df)

        # Infer cluster
        cluster_id = int(kmeans.predict(scaled_features)[0])
        risk_level = CLUSTER_RISK_MAP.get(cluster_id, "Desconocido")

        return RiskPredictionResponse(
            rental_id=trip.rental_id,
            cluster_id=cluster_id,
            risk_level=risk_level,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference error: {str(exc)}",
        )
