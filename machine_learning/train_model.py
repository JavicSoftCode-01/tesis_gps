"""
K-Means Driving Risk Profiler Model Trainer.

Description: Loads synthetic telemetry data, applies standard feature scaling,
trains a 3-cluster K-Means model, computes authentic validation metrics
(Silhouette, Davies-Bouldin), sorts centroids deterministically by physical severity,
and exports model artifacts and comprehensive metadata.
"""

import json
import os
import joblib
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import calinski_harabasz_score, davies_bouldin_score, silhouette_score
from sklearn.preprocessing import StandardScaler

FEATURE_COLUMNS = [
    "max_speed",
    "avg_speed",
    "hard_braking_events",
    "sudden_accelerations",
]

def train_risk_clustering_model():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_path = os.path.join(base_dir, "data", "simulated_telemetry.csv")
    models_dir = os.path.join(base_dir, "models")
    os.makedirs(models_dir, exist_ok=True)

    if not os.path.exists(data_path):
        raise FileNotFoundError(f"Dataset no encontrado en: {data_path}. Ejecute generate_data.py primero.")

    print(f"[1/5] Cargando dataset de telemetría ({data_path})...")
    df = pd.read_csv(data_path)

    x_raw = df[FEATURE_COLUMNS].values

    print(f"[2/5] Ajustando StandardScaler sobre {len(df)} registros...")
    scaler = StandardScaler()
    x_scaled = scaler.fit_transform(x_raw)

    print("[3/5] Entrenando KMeans (k=3, random_state=42)...")
    kmeans = KMeans(n_clusters=3, random_state=42, n_init=10)
    labels = kmeans.fit_predict(x_scaled)

    print("[4/5] Evaluando métricas científicas de clustering...")
    sil_score = float(silhouette_score(x_scaled, labels))
    db_score = float(davies_bouldin_score(x_scaled, labels))
    ch_score = float(calinski_harabasz_score(x_scaled, labels))

    print(f"  -> Silhouette Score:        {sil_score:.4f}")
    print(f"  -> Davies-Bouldin Index:    {db_score:.4f}")
    print(f"  -> Calinski-Harabasz Score: {ch_score:.2f}")

    # Desescalar centroides a unidades físicas originales
    centroids_unscaled = scaler.inverse_transform(kmeans.cluster_centers_)

    # Calcular severidad física de cada cluster para ordenamiento determinista
    # Severidad ponderada: velocidad máx (35%), velocidad prom (25%), frenadas bruscas (25%), aceleraciones (15%)
    severities = []
    for idx, c in enumerate(centroids_unscaled):
        # c = [max_speed, avg_speed, hard_braking, sudden_accel]
        sev = 0.35 * (c[0] / 120.0) + 0.25 * (c[1] / 70.0) + 0.25 * (c[2] / 8.0) + 0.15 * (c[3] / 6.0)
        severities.append((idx, sev, c))

    # Ordenar por severidad ascendente: [0] = Más bajo, [1] = Medio, [2] = Más alto
    sorted_by_sev = sorted(severities, key=lambda x: x[1])
    low_orig_idx = sorted_by_sev[0][0]
    med_orig_idx = sorted_by_sev[1][0]
    high_orig_idx = sorted_by_sev[2][0]

    # Mapeo determinista compatible con backend:
    # 2 -> Riesgo Bajo (menor severidad)
    # 0 -> Riesgo Medio (severidad intermedia)
    # 1 -> Riesgo Alto (mayor severidad)
    cluster_to_risk = {
        low_orig_idx: {"risk_id": 2, "level": "LOW", "label": "Riesgo Bajo"},
        med_orig_idx: {"risk_id": 0, "level": "MEDIUM", "label": "Riesgo Medio"},
        high_orig_idx: {"risk_id": 1, "level": "HIGH", "label": "Riesgo Alto"},
    }

    metadata = {
        "algorithm": "KMeans",
        "n_clusters": 3,
        "features": FEATURE_COLUMNS,
        "sample_count": len(df),
        "metrics": {
            "silhouette_score": round(sil_score, 4),
            "davies_bouldin_index": round(db_score, 4),
            "calinski_harabasz_score": round(ch_score, 2),
        },
        "centroids": {
            "unscaled": {
                "low_risk": centroids_unscaled[low_orig_idx].tolist(),
                "medium_risk": centroids_unscaled[med_orig_idx].tolist(),
                "high_risk": centroids_unscaled[high_orig_idx].tolist(),
            },
        },
        "deterministic_mapping": {
            str(k): v for k, v in cluster_to_risk.items()
        },
    }

    metadata_path = os.path.join(models_dir, "model_metadata.json")
    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    model_path = os.path.join(models_dir, "kmeans_model.joblib")
    scaler_path = os.path.join(models_dir, "scaler.joblib")

    print("[5/5] Serializando artefactos del modelo y metadatos...")
    joblib.dump(kmeans, model_path)
    joblib.dump(scaler, scaler_path)

    print(f"[OK] Entrenamiento finalizado exitosamente.")
    print(f"  - Metadatos: {metadata_path}")
    print(f"  - Modelo:    {model_path}")
    print(f"  - Scaler:    {scaler_path}")

if __name__ == "__main__":
    train_risk_clustering_model()
