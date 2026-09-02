"""
K-Means Driving Risk Profiler Model Trainer.

Author: Machine Learning Engineering Team
Description: Loads synthetic telemetry data, applies standard feature scaling,
trains a 3-cluster K-Means model for risk classification, and exports serialized artifacts.
"""

import os
import joblib
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

FEATURE_COLUMNS = [
    "max_speed",
    "avg_speed",
    "hard_braking_events",
    "sudden_accelerations",
]

def train_risk_clustering_model():
    """
    Executes the training pipeline: data loading, scaling, K-Means clustering,
    and artifact serialization.
    """
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_path = os.path.join(base_dir, "data", "simulated_telemetry.csv")
    models_dir = os.path.join(base_dir, "models")
    os.makedirs(models_dir, exist_ok=True)
    
    if not os.path.exists(data_path):
        raise FileNotFoundError(f"Telemetry dataset not found at: {data_path}. Run generate_data.py first.")
    
    print(f"[1/4] Loading telemetry dataset from {data_path}...")
    df = pd.read_csv(data_path)
    
    print(f"[2/4] Extracting feature vectors ({len(df)} records)...")
    x_raw = df[FEATURE_COLUMNS]
    
    print("[3/4] Fitting StandardScaler and KMeans (k=3)...")
    scaler = StandardScaler()
    x_scaled = scaler.fit_transform(x_raw)
    
    kmeans = KMeans(n_clusters=3, random_state=42, n_init=10)
    kmeans.fit(x_scaled)
    
    # Save artifacts
    model_path = os.path.join(models_dir, "kmeans_model.joblib")
    scaler_path = os.path.join(models_dir, "scaler.joblib")
    
    print("[4/4] Serializing model and scaler artifacts...")
    joblib.dump(kmeans, model_path)
    joblib.dump(scaler, scaler_path)
    
    print(f"[OK] Training complete. Saved:")
    print(f"  - Model: {model_path}")
    print(f"  - Scaler: {scaler_path}")

if __name__ == "__main__":
    train_risk_clustering_model()
