"""
Synthetic Telemetry Dataset Generator for Driving Profile Clustering.

Author: Machine Learning Engineering Team
Description: Generates 5,000 synthetic driving trip summaries with intentional
correlations to model low, medium, and high driving risk profiles.
"""

import os
import uuid
import numpy as np
import pandas as pd

def generate_telemetry_dataset(num_samples: int = 5000, random_seed: int = 42) -> pd.DataFrame:
    """
    Generates a realistic synthetic telemetry dataset for driving behavior analysis.
    
    Args:
        num_samples: Number of rental trips to generate (default 5000).
        random_seed: Seed for reproducible synthetic distributions.
        
    Returns:
        pd.DataFrame containing simulated metrics.
    """
    np.random.seed(random_seed)
    
    # Define driving profile proportions (50% Low risk, 35% Medium risk, 15% High risk)
    n_low = int(num_samples * 0.50)
    n_med = int(num_samples * 0.35)
    n_high = num_samples - n_low - n_med
    
    # 1. Low Risk (Prudent drivers: low speed, minimal sudden events)
    max_speed_low = np.random.uniform(60.0, 85.0, n_low)
    avg_speed_low = np.random.uniform(30.0, 50.0, n_low)
    hard_braking_low = np.random.poisson(lam=0.8, size=n_low).clip(0, 3)
    sudden_accel_low = np.random.poisson(lam=0.5, size=n_low).clip(0, 2)
    
    # 2. Medium Risk (Standard/moderate drivers)
    max_speed_med = np.random.uniform(80.0, 110.0, n_med)
    avg_speed_med = np.random.uniform(45.0, 65.0, n_med)
    hard_braking_med = np.random.poisson(lam=3.5, size=n_med).clip(1, 8)
    sudden_accel_med = np.random.poisson(lam=2.8, size=n_med).clip(1, 6)
    
    # 3. High Risk (Aggressive drivers: high speed, frequent abrupt braking and accelerations)
    max_speed_high = np.random.uniform(105.0, 140.0, n_high)
    avg_speed_high = np.random.uniform(60.0, 80.0, n_high)
    hard_braking_high = np.random.poisson(lam=8.0, size=n_high).clip(4, 15)
    sudden_accel_high = np.random.poisson(lam=6.5, size=n_high).clip(3, 10)
    
    # Combine distributions
    max_speed = np.concatenate([max_speed_low, max_speed_med, max_speed_high])
    avg_speed = np.concatenate([avg_speed_low, avg_speed_med, avg_speed_high])
    hard_braking = np.concatenate([hard_braking_low, hard_braking_med, hard_braking_high])
    sudden_accel = np.concatenate([sudden_accel_low, sudden_accel_med, sudden_accel_high])
    
    # Generate unique UUIDs
    rental_ids = [str(uuid.uuid4()) for _ in range(num_samples)]
    
    df = pd.DataFrame({
        "rental_id": rental_ids,
        "max_speed": np.round(max_speed, 2),
        "avg_speed": np.round(avg_speed, 2),
        "hard_braking_events": hard_braking.astype(int),
        "sudden_accelerations": sudden_accel.astype(int),
    })
    
    # Shuffle records
    df = df.sample(frac=1.0, random_state=random_seed).reset_index(drop=True)
    return df

if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.abspath(__file__))
    output_dir = os.path.join(base_dir, "data")
    os.makedirs(output_dir, exist_ok=True)
    
    output_path = os.path.join(output_dir, "simulated_telemetry.csv")
    dataset = generate_telemetry_dataset(num_samples=5000)
    dataset.to_csv(output_path, index=False)
    print(f"[OK] Generated dataset with {len(dataset)} records saved at: {output_path}")
