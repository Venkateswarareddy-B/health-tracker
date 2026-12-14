"""
ML Service – loads trained artifacts and performs predictions.

The model is a OneVsRestClassifier(LogisticRegression) trained on a
synthetic dataset. Confidence scores come from predict_proba and represent
model output scores, NOT clinical probability of disease.
"""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import joblib
import numpy as np

log = logging.getLogger(__name__)

BASE_DIR = Path(__file__).parent.parent.parent  # backend/
ARTIFACTS_DIR = BASE_DIR / "ml" / "artifacts"

MODEL_PATH = ARTIFACTS_DIR / "model.joblib"
MLB_PATH = ARTIFACTS_DIR / "mlb.joblib"
METRICS_PATH = ARTIFACTS_DIR / "metrics.json"


# ---------------------------------------------------------------------------
# Condition descriptions & associated symptoms (curated)
# ---------------------------------------------------------------------------

CONDITION_META: Dict[str, Dict] = {
    "Common Cold": {
        "description": (
            "A mild viral respiratory infection causing nasal congestion, "
            "sore throat, and cough. Usually resolves within 7–10 days."
        ),
        "associated_symptoms": ["runny_nose", "sore_throat", "sneezing", "cough", "mild_fever"],
    },
    "Influenza": {
        "description": (
            "A contagious respiratory illness caused by influenza viruses, "
            "featuring sudden onset fever, body aches, and extreme fatigue."
        ),
        "associated_symptoms": ["fever", "body_pain", "chills", "fatigue", "headache", "cough"],
    },
    "Migraine": {
        "description": (
            "A neurological condition causing intense, throbbing headaches "
            "often accompanied by nausea, light sensitivity, and visual disturbances."
        ),
        "associated_symptoms": ["headache", "nausea", "dizziness", "sensitivity_to_light", "aura"],
    },
    "Allergic Rhinitis": {
        "description": (
            "An allergic reaction to airborne substances such as pollen or dust, "
            "causing sneezing, runny nose, and itchy eyes."
        ),
        "associated_symptoms": ["sneezing", "runny_nose", "itchy_eyes", "nasal_congestion", "watery_eyes"],
    },
    "Gastroenteritis": {
        "description": (
            "Inflammation of the stomach and intestines, commonly called stomach flu, "
            "causing vomiting, diarrhea, and abdominal cramping."
        ),
        "associated_symptoms": ["nausea", "vomiting", "diarrhea", "abdominal_pain", "fever"],
    },
    "Tension Headache": {
        "description": (
            "The most common type of headache, described as a dull, aching pain "
            "or pressure sensation around the head or neck."
        ),
        "associated_symptoms": ["headache", "neck_pain", "fatigue", "eye_strain", "muscle_tension"],
    },
    "Sinusitis": {
        "description": (
            "Inflammation of the sinuses causing facial pain, nasal congestion, "
            "and headache, often following a cold or allergic reaction."
        ),
        "associated_symptoms": ["facial_pain", "headache", "runny_nose", "nasal_congestion", "fever"],
    },
    "Viral Fever": {
        "description": (
            "An elevated body temperature caused by a viral infection, "
            "commonly presenting with chills, body aches, and fatigue."
        ),
        "associated_symptoms": ["fever", "chills", "fatigue", "body_pain", "loss_of_appetite"],
    },
    "Food Poisoning": {
        "description": (
            "Illness caused by consuming contaminated food or water, resulting "
            "in nausea, vomiting, diarrhea, and stomach cramps."
        ),
        "associated_symptoms": ["nausea", "vomiting", "diarrhea", "abdominal_pain", "stomach_cramps"],
    },
    "Bronchitis": {
        "description": (
            "Inflammation of the bronchial tubes causing persistent cough, "
            "mucus production, and breathing difficulties."
        ),
        "associated_symptoms": ["cough", "mucus", "shortness_of_breath", "chest_pain", "fatigue"],
    },
    "Allergic Reaction": {
        "description": (
            "An immune system response to an allergen, which may cause skin rash, "
            "hives, itching, swelling, and in severe cases difficulty breathing."
        ),
        "associated_symptoms": ["skin_rash", "itching", "hives", "swelling", "redness"],
    },
}

DEFAULT_META = {
    "description": "A possible condition associated with the selected symptoms.",
    "associated_symptoms": [],
}


# ---------------------------------------------------------------------------
# MLService
# ---------------------------------------------------------------------------

class MLService:
    def __init__(self) -> None:
        self.model = None
        self.mlb = None
        self.metrics: Dict = {}
        self._loaded = False

    # ------------------------------------------------------------------
    def load(self) -> bool:
        """Load model artifacts from disk. Returns True if successful."""
        try:
            if not MODEL_PATH.exists() or not MLB_PATH.exists():
                log.warning(
                    "Model artifacts not found. Run `python ml/train.py` first."
                )
                return False

            self.model = joblib.load(MODEL_PATH)
            self.mlb = joblib.load(MLB_PATH)

            if METRICS_PATH.exists():
                with open(METRICS_PATH) as f:
                    self.metrics = json.load(f)

            self._loaded = True
            log.info("ML model loaded successfully.")
            return True
        except Exception as exc:
            log.error(f"Failed to load ML model: {exc}")
            return False

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    # ------------------------------------------------------------------
    def _normalize_symptoms(self, symptoms: List[str]) -> Tuple[List[str], List[str]]:
        """
        Return (known_symptoms, unknown_symptoms).
        Known symptoms are those present in the trained feature set.
        """
        trained = set(self.mlb.classes_)
        known = [s for s in symptoms if s in trained]
        unknown = [s for s in symptoms if s not in trained]
        return known, unknown

    # ------------------------------------------------------------------
    def predict(
        self, symptoms: List[str], top_n: int = 3
    ) -> Dict:
        """
        Run prediction and return top_n results with confidence scores.
        Scores are model output probabilities – they indicate relative
        model confidence, NOT clinical likelihood of disease.
        """
        if not self._loaded:
            raise RuntimeError("Model is not loaded. Call load() first.")

        known, unknown = self._normalize_symptoms(symptoms)

        if not known:
            return {
                "predictions": [],
                "symptoms_analyzed": known,
                "unknown_symptoms": unknown,
                "warning": "None of the provided symptoms are in the training set.",
            }

        # Build feature vector
        X = self.mlb.transform([known])  # shape (1, n_features)

        # Get probability estimates per class
        proba = self.model.predict_proba(X)[0]  # shape (n_classes,)
        classes = self.model.classes_

        # Sort by descending confidence
        ranked = sorted(zip(classes, proba), key=lambda x: x[1], reverse=True)

        predictions = []
        for condition, score in ranked[:top_n]:
            if score < 0.001:
                continue
            meta = CONDITION_META.get(condition, DEFAULT_META)
            predictions.append(
                {
                    "condition": condition,
                    "confidence": round(float(score), 4),
                    "description": meta["description"],
                    "associated_symptoms": meta["associated_symptoms"],
                }
            )

        return {
            "predictions": predictions,
            "symptoms_analyzed": known,
            "unknown_symptoms": unknown,
        }

    # ------------------------------------------------------------------
    def get_all_symptoms(self) -> List[str]:
        """Return all symptom names the model was trained on."""
        if not self._loaded:
            return []
        return sorted(self.mlb.classes_.tolist())

    # ------------------------------------------------------------------
    def get_model_info(self) -> Dict:
        if not self._loaded:
            return {}
        return {
            "model_type": "OneVsRestClassifier(LogisticRegression)",
            "dataset_description": (
                "Synthetic dataset of ~180 symptom-condition records "
                "covering 11 common conditions for demonstration purposes."
            ),
            "num_features": len(self.mlb.classes_),
            "num_conditions": self.metrics.get("num_conditions", 0),
            "conditions": self.metrics.get("conditions", []),
            "accuracy": self.metrics.get("accuracy", 0.0),
            "hamming_loss": self.metrics.get("hamming_loss", 0.0),
            "training_note": (
                "This model is trained on a synthetic dataset for educational "
                "demonstration only. It is NOT a certified medical diagnostic tool."
            ),
        }


# ---------------------------------------------------------------------------
# Singleton
# ---------------------------------------------------------------------------
ml_service = MLService()
