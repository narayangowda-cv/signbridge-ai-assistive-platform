import os
import json
import joblib
import numpy as np
from typing import Dict, Any, List, Union

from backend.config import MODEL_PATH, METADATA_PATH, CONFIDENCE_THRESHOLD, SUPPORTED_CLASSES
from backend.core.feature_extraction import FeatureExtractor

class GestureClassifier:
    def __init__(self):
        self.model_path = MODEL_PATH
        self.metadata_path = METADATA_PATH
        self.model = None
        self.metadata = {}
        self._load_model()

    def _load_model(self):
        if os.path.exists(self.model_path) and os.path.exists(self.metadata_path):
            try:
                self.model = joblib.load(self.model_path)
                with open(self.metadata_path, "r") as f:
                    self.metadata = json.load(f)
            except Exception as e:
                print(f"Error loading trained gesture model: {e}. Model will need retraining.")
                self.model = None
        else:
            print("Gesture model or metadata not found. Please run train_model.py.")
            self.model = None

    def predict(self, landmarks: List[Union[float, dict]], confidence_threshold: float = CONFIDENCE_THRESHOLD) -> Dict[str, Any]:
        if self.model is None:
            # Try reloading in case training script just ran
            self._load_model()
            if self.model is None:
                return {
                    "status": "model_not_ready",
                    "prediction": None,
                    "confidence": 0.0,
                    "message": "Gesture classifier model is not trained or loaded on server."
                }

        try:
            # If input is already 63 flattened floats, reshape/normalize if needed, else run feature extractor
            if len(landmarks) == 63 and all(isinstance(v, (int, float)) for v in landmarks):
                features = np.array(landmarks, dtype=np.float32).reshape(1, -1)
            else:
                norm_list = FeatureExtractor.normalize_landmarks(landmarks)
                features = np.array(norm_list, dtype=np.float32).reshape(1, -1)

            # Predict probabilities
            probabilities = self.model.predict_proba(features)[0]
            best_idx = np.argmax(probabilities)
            confidence = float(probabilities[best_idx])
            
            classes = getattr(self.model, "classes_", SUPPORTED_CLASSES)
            prediction = str(classes[best_idx])

            if confidence < confidence_threshold:
                return {
                    "status": "low_confidence",
                    "prediction": prediction,
                    "confidence": round(confidence, 4),
                    "message": "Gesture not recognized confidently. Please try again."
                }

            return {
                "status": "recognized",
                "prediction": prediction,
                "confidence": round(confidence, 4),
                "message": f"Successfully recognized sign: {prediction}"
            }

        except Exception as e:
            return {
                "status": "error",
                "prediction": None,
                "confidence": 0.0,
                "message": f"Error during gesture classification: {str(e)}"
            }

gesture_classifier = GestureClassifier()
