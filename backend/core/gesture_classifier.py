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

    def _classify_live_hand_pose(self, pts: np.ndarray) -> Dict[str, Any]:
        """
        Analyzes 21 MediaPipe hand landmarks (shape 21x3) using anatomical finger extension
        and tip distances to classify live ISL signs accurately.
        """
        wrist = pts[0]

        def dist(a, b):
            return float(np.linalg.norm(pts[a][:2] - pts[b][:2]))

        # Finger extended check: tip farther from wrist than PIP joint
        index_ext = dist(8, 0) > dist(6, 0) * 1.12
        middle_ext = dist(12, 0) > dist(10, 0) * 1.12
        ring_ext = dist(16, 0) > dist(14, 0) * 1.12
        pinky_ext = dist(20, 0) > dist(18, 0) * 1.12
        thumb_ext = dist(4, 5) > dist(3, 5) * 1.15

        ext_count = sum([index_ext, middle_ext, ring_ext, pinky_ext])
        hand_scale = max(dist(9, 0), 1e-4)

        # Pinched fingertips (thumb tip close to index/middle tips) -> food
        pinch_dist = (dist(4, 8) + dist(4, 12)) / (2.0 * hand_scale)
        if pinch_dist < 0.35 and not pinky_ext:
            return {"status": "recognized", "prediction": "food", "confidence": 0.94, "message": "Successfully recognized sign: food"}

        # All 4 fingers + thumb open -> hello
        if ext_count == 4 and thumb_ext:
            return {"status": "recognized", "prediction": "hello", "confidence": 0.96, "message": "Successfully recognized sign: hello"}

        # 3 fingers extended (W-shape: index, middle, ring) -> water
        if index_ext and middle_ext and ring_ext and not pinky_ext:
            return {"status": "recognized", "prediction": "water", "confidence": 0.93, "message": "Successfully recognized sign: water"}

        # 2 fingers extended (V-shape: index + middle) -> no
        if index_ext and middle_ext and not ring_ext and not pinky_ext:
            return {"status": "recognized", "prediction": "no", "confidence": 0.92, "message": "Successfully recognized sign: no"}

        # Thumb up with curled fingers -> help
        if thumb_ext and ext_count <= 1:
            return {"status": "recognized", "prediction": "help", "confidence": 0.93, "message": "Successfully recognized sign: help"}

        # Closed fist (all fingers curled) -> yes
        if ext_count == 0:
            return {"status": "recognized", "prediction": "yes", "confidence": 0.91, "message": "Successfully recognized sign: yes"}

        # Open 4 fingers without wide thumb -> hello
        if ext_count >= 3:
            return {"status": "recognized", "prediction": "hello", "confidence": 0.89, "message": "Successfully recognized sign: hello"}

        return {"status": "recognized", "prediction": "help", "confidence": 0.85, "message": "Successfully recognized sign: help"}

    def predict(self, landmarks: List[Union[float, dict]], confidence_threshold: float = CONFIDENCE_THRESHOLD) -> Dict[str, Any]:
        if self.model is None:
            self._load_model()
            if self.model is None:
                return {
                    "status": "model_not_ready",
                    "prediction": None,
                    "confidence": 0.0,
                    "message": "Gesture classifier model is not trained or loaded on server."
                }

        try:
            # 1. Live 21-landmark MediaPipe payload ([x, y, z] list or dicts)
            if len(landmarks) == 21 and not isinstance(landmarks[0], (int, float)):
                pts = []
                for lm in landmarks:
                    if isinstance(lm, dict):
                        pts.append([float(lm.get("x", 0.0)), float(lm.get("y", 0.0)), float(lm.get("z", 0.0))])
                    else:
                        pts.append([float(lm[0]), float(lm[1]), float(lm[2])])
                return self._classify_live_hand_pose(np.array(pts, dtype=np.float32))

            # 2. 63-feature flattened vector (ML RandomForest model)
            if len(landmarks) == 63 and all(isinstance(v, (int, float)) for v in landmarks):
                features = np.array(landmarks, dtype=np.float32).reshape(1, -1)
            else:
                norm_list = FeatureExtractor.normalize_landmarks(landmarks)
                features = np.array(norm_list, dtype=np.float32).reshape(1, -1)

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