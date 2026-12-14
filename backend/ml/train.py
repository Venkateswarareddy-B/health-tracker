"""
HealthTrack AI – Model Training Script
=======================================
Trains a multi-class symptom → condition classifier using scikit-learn.

Dataset: Synthetic symptom-condition pairs (backend/ml/dataset.csv)
         Generated for demonstration purposes only.

NOTE: This model is for educational and demonstration purposes.
      It is NOT a certified medical diagnostic tool.
"""

import os
import sys
import json
import logging
from pathlib import Path

import numpy as np
import pandas as pd
import joblib
from sklearn.preprocessing import MultiLabelBinarizer
from sklearn.linear_model import LogisticRegression
from sklearn.multiclass import OneVsRestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    classification_report,
    accuracy_score,
    hamming_loss,
)

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
BASE_DIR = Path(__file__).parent
DATASET_PATH = BASE_DIR / "dataset.csv"
ARTIFACTS_DIR = BASE_DIR / "artifacts"
ARTIFACTS_DIR.mkdir(exist_ok=True)

MODEL_PATH = ARTIFACTS_DIR / "model.joblib"
MLB_PATH = ARTIFACTS_DIR / "mlb.joblib"
METRICS_PATH = ARTIFACTS_DIR / "metrics.json"

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
log = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Data loading & preprocessing
# ---------------------------------------------------------------------------

def load_dataset(path: Path) -> pd.DataFrame:
    log.info(f"Loading dataset from {path}")
    df = pd.read_csv(path)
    df = df.dropna(subset=["symptoms", "condition"])
    df["symptoms_list"] = df["symptoms"].apply(
        lambda s: [sym.strip().lower() for sym in s.split("|")]
    )
    log.info(f"Loaded {len(df)} records with {df['condition'].nunique()} unique conditions")
    return df


def encode_features(df: pd.DataFrame):
    mlb = MultiLabelBinarizer()
    X = mlb.fit_transform(df["symptoms_list"])
    y = df["condition"].values
    log.info(f"Feature matrix shape: {X.shape}")
    log.info(f"Number of unique symptoms (features): {len(mlb.classes_)}")
    return X, y, mlb


# ---------------------------------------------------------------------------
# Training
# ---------------------------------------------------------------------------

def train_model(X: np.ndarray, y: np.ndarray):
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    log.info(f"Train size: {len(X_train)} | Test size: {len(X_test)}")

    clf = OneVsRestClassifier(
        LogisticRegression(
            max_iter=1000,
            C=1.0,
            solver="lbfgs",
            random_state=42,
        )
    )
    clf.fit(X_train, y_train)
    return clf, X_train, X_test, y_train, y_test


# ---------------------------------------------------------------------------
# Evaluation
# ---------------------------------------------------------------------------

def evaluate_model(clf, X_test, y_test, mlb_classes, conditions):
    y_pred = clf.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    hl = hamming_loss(y_test, y_pred)

    log.info(f"Test Accuracy : {acc:.4f}")
    log.info(f"Hamming Loss  : {hl:.4f}")

    report = classification_report(
        y_test, y_pred, output_dict=True, zero_division=0
    )

    metrics = {
        "accuracy": round(float(acc), 4),
        "hamming_loss": round(float(hl), 4),
        "num_features": len(mlb_classes),
        "num_conditions": len(conditions),
        "conditions": sorted(conditions),
        "classification_report": report,
    }
    return metrics


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main():
    log.info("=" * 60)
    log.info("HealthTrack AI – Model Training")
    log.info("=" * 60)

    df = load_dataset(DATASET_PATH)
    X, y, mlb = encode_features(df)

    conditions = list(df["condition"].unique())

    # Ensure y is a plain numpy string array (pandas 3.x uses ArrowDtype by default)
    y = np.array(y, dtype=str)

    clf, X_train, X_test, y_train, y_test = train_model(X, y)
    metrics = evaluate_model(clf, X_test, y_test, mlb.classes_, conditions)

    # Save artifacts
    joblib.dump(clf, MODEL_PATH)
    joblib.dump(mlb, MLB_PATH)

    with open(METRICS_PATH, "w") as f:
        json.dump(metrics, f, indent=2)

    log.info(f"Model saved  → {MODEL_PATH}")
    log.info(f"Encoder saved→ {MLB_PATH}")
    log.info(f"Metrics saved→ {METRICS_PATH}")
    log.info("Training complete.")

    return metrics


if __name__ == "__main__":
    main()
