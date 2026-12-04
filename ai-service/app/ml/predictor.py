"""Inference engine for complaint classification, priority scoring, duplicate detection, and analytics."""

import json
import math
from typing import Any, Dict, List, Optional

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.config import (
    CATEGORY_MODEL_PATH,
    CATEGORY_URGENCY_BASE,
    CRITICAL_HAZARD_RULES,
    DEPARTMENT_MAP,
    DUPLICATE_RADIUS_METERS,
    DUPLICATE_SIMILARITY_THRESHOLD,
    LOW_URGENCY_DAMPENERS,
    MEDIUM_URGENCY_RULES,
    METRICS_PATH,
    MODEL_VERSION,
    PRIORITY_MODEL_PATH,
)
from app.ml.image_analyzer import analyze_image_bytes
from app.ml.trainer import train_and_save_models


class CivicAIPredictor:
    def __init__(self):
        self.category_model = None
        self.priority_model = None
        self.metrics = {}
        self.load_or_train()

    def load_or_train(self):
        if not CATEGORY_MODEL_PATH.exists() or not PRIORITY_MODEL_PATH.exists() or not METRICS_PATH.exists():
            self.metrics = train_and_save_models()
        self.category_model = joblib.load(CATEGORY_MODEL_PATH)
        self.priority_model = joblib.load(PRIORITY_MODEL_PATH)
        if METRICS_PATH.exists():
            with open(METRICS_PATH, "r", encoding="utf-8") as f:
                self.metrics = json.load(f)

    def retrain(self) -> Dict[str, Any]:
        self.metrics = train_and_save_models()
        self.category_model = joblib.load(CATEGORY_MODEL_PATH)
        self.priority_model = joblib.load(PRIORITY_MODEL_PATH)
        return self.metrics

    def _extract_top_keywords(self, text: str, predicted_category: str, top_k: int = 5) -> List[str]:
        tfidf = self.category_model.named_steps["tfidf"]
        clf = self.category_model.named_steps["clf"]
        vec = tfidf.transform([text])
        feature_names = tfidf.get_feature_names_out()
        classes = list(clf.classes_)
        if predicted_category not in classes:
            return []
        class_idx = classes.index(predicted_category)
        coefs = clf.coef_[class_idx]

        nonzero_indices = vec.nonzero()[1]
        scored = []
        for idx in nonzero_indices:
            weight = float(vec[0, idx] * coefs[idx])
            if weight > 0:
                scored.append((feature_names[idx], weight))
        scored.sort(key=lambda x: x[1], reverse=True)
        return [term for term, _ in scored[:top_k]]

    def _compute_priority(
        self,
        text: str,
        predicted_category: str,
        ml_probs: Dict[str, float],
    ) -> Dict[str, Any]:
        text_lower = text.lower()
        ml_expected_score = (
            ml_probs.get("High", 0.0) * 84.0
            + ml_probs.get("Medium", 0.0) * 52.0
            + ml_probs.get("Low", 0.0) * 20.0
        )

        score = ml_expected_score * 0.55 + CATEGORY_URGENCY_BASE.get(predicted_category, 20) * 0.9
        reasons = [
            f"ML priority probabilities (High: {round(ml_probs.get('High', 0)*100)}%, Medium: {round(ml_probs.get('Medium', 0)*100)}%, Low: {round(ml_probs.get('Low', 0)*100)}%)"
        ]

        for keyword, delta, reason in CRITICAL_HAZARD_RULES:
            if keyword in text_lower:
                score += delta
                reasons.append(f"+{delta} ({reason})")

        for keyword, delta, reason in MEDIUM_URGENCY_RULES:
            if keyword in text_lower:
                score += delta
                reasons.append(f"+{delta} ({reason})")

        for keyword, delta, reason in LOW_URGENCY_DAMPENERS:
            if keyword in text_lower:
                score += delta
                reasons.append(f"{delta} ({reason})")

        score = max(5, min(99, round(score)))
        if score >= 68:
            priority = "High"
        elif score >= 40:
            priority = "Medium"
        else:
            priority = "Low"

        return {
            "predictedPriority": priority,
            "priorityScore": score,
            "priorityReasons": reasons[:6],
        }

    def predict(
        self,
        title: str,
        description: str,
        image_bytes: Optional[bytes] = None,
    ) -> Dict[str, Any]:
        combined_text = f"{title.strip()}. {description.strip()}"

        cat_classes = list(self.category_model.named_steps["clf"].classes_)
        raw_probs = self.category_model.predict_proba([combined_text])[0]
        prob_map = {cls: float(p) for cls, p in zip(cat_classes, raw_probs)}

        image_analysis = {"analyzed": False, "visualSignals": [], "fusionApplied": False}
        if image_bytes:
            img_res = analyze_image_bytes(image_bytes)
            boosts = img_res.pop("categoryBoosts", {})
            image_analysis = {**img_res, "fusionApplied": bool(boosts)}
            if boosts:
                for cls, boost in boosts.items():
                    if cls in prob_map:
                        prob_map[cls] += boost
                total = sum(prob_map.values())
                prob_map = {k: v / total for k, v in prob_map.items()}

        sorted_cats = sorted(prob_map.items(), key=lambda x: x[1], reverse=True)
        predicted_category, top_conf = sorted_cats[0]

        prio_classes = list(self.priority_model.named_steps["clf"].classes_)
        prio_raw = self.priority_model.predict_proba([combined_text])[0]
        prio_map = {cls: float(p) for cls, p in zip(prio_classes, prio_raw)}

        priority_info = self._compute_priority(combined_text, predicted_category, prio_map)
        keywords = self._extract_top_keywords(combined_text, predicted_category)
        dept_info = DEPARTMENT_MAP.get(
            predicted_category,
            DEPARTMENT_MAP["Public Infrastructure"],
        )

        return {
            "predictedCategory": predicted_category,
            "confidence": round(top_conf, 4),
            "categoryProbabilities": {k: round(v, 4) for k, v in sorted_cats},
            "predictedPriority": priority_info["predictedPriority"],
            "priorityScore": priority_info["priorityScore"],
            "priorityReasons": priority_info["priorityReasons"],
            "recommendedDepartment": dept_info,
            "keywords": keywords,
            "imageAnalysis": image_analysis,
            "modelVersion": MODEL_VERSION,
        }

    @staticmethod
    def haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        r = 6371000.0
        phi1, phi2 = math.radians(lat1), math.radians(lat2)
        d_phi = math.radians(lat2 - lat1)
        d_lam = math.radians(lon2 - lon1)
        a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lam / 2) ** 2
        return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    def detect_duplicates(
        self,
        title: str,
        description: str,
        latitude: Optional[float],
        longitude: Optional[float],
        category: Optional[str],
        existing_complaints: List[Dict[str, Any]],
        similarity_threshold: float = DUPLICATE_SIMILARITY_THRESHOLD,
        radius_meters: float = DUPLICATE_RADIUS_METERS,
    ) -> Dict[str, Any]:
        if not existing_complaints:
            return {"duplicates": [], "checkedCount": 0}

        target_text = f"{title.strip()} {description.strip()}"
        corpus = [target_text] + [
            f"{c.get('title', '')} {c.get('description', '')}" for c in existing_complaints
        ]

        vectorizer = TfidfVectorizer(ngram_range=(1, 2), stop_words="english", sublinear_tf=True)
        tfidf_matrix = vectorizer.fit_transform(corpus)
        sims = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()

        candidates = []
        for idx, item in enumerate(existing_complaints):
            text_sim = float(sims[idx])
            item_lat = item.get("latitude")
            item_lng = item.get("longitude")
            dist_m = None
            geo_bonus = 0.0
            within_radius = False

            if (
                latitude is not None
                and longitude is not None
                and item_lat is not None
                and item_lng is not None
            ):
                dist_m = self.haversine_meters(latitude, longitude, float(item_lat), float(item_lng))
                if dist_m <= radius_meters:
                    within_radius = True
                    geo_bonus = max(0.0, 0.35 * (1.0 - dist_m / radius_meters))

            same_cat_bonus = 0.1 if (category and item.get("category") == category) else 0.0
            composite_score = min(0.99, text_sim * 0.7 + geo_bonus + same_cat_bonus)

            # Flag if text similarity & proximity align, or very high semantic overlap
            is_match = (
                (within_radius and composite_score >= similarity_threshold and text_sim >= 0.16)
                or (text_sim >= 0.55 and (dist_m is None or dist_m <= radius_meters * 3))
            )

            if is_match:
                reason_parts = [f"Text similarity {round(text_sim * 100)}%"]
                if dist_m is not None:
                    reason_parts.append(f"{round(dist_m)}m apart")
                if category and item.get("category") == category:
                    reason_parts.append("same category")
                candidates.append(
                    {
                        "id": item.get("id") or item.get("_id"),
                        "complaintId": item.get("complaintId"),
                        "title": item.get("title"),
                        "category": item.get("category"),
                        "status": item.get("status"),
                        "textSimilarity": round(text_sim, 3),
                        "similarityScore": round(composite_score, 3),
                        "distanceMeters": round(dist_m, 1) if dist_m is not None else None,
                        "reason": ", ".join(reason_parts),
                    }
                )

        candidates.sort(key=lambda x: x["similarityScore"], reverse=True)
        return {
            "duplicates": candidates[:5],
            "checkedCount": len(existing_complaints),
        }

    def generate_insights(self, complaints: List[Dict[str, Any]]) -> Dict[str, Any]:
        total = len(complaints)
        if total == 0:
            return {
                "totalAnalyzed": 0,
                "topCategory": None,
                "unresolvedRate": 0,
                "avgResolutionHours": 0,
                "hotspots": [],
                "recommendations": ["No complaints recorded yet for AI insight generation."],
                "modelMetrics": self.metrics,
            }

        cat_counts: Dict[str, int] = {}
        unresolved = 0
        resolution_hours = []
        ward_counts: Dict[str, int] = {}

        for c in complaints:
            cat = c.get("category", "Unknown")
            cat_counts[cat] = cat_counts.get(cat, 0) + 1
            if c.get("status") not in ("Resolved", "Rejected"):
                unresolved += 1
            ward = c.get("area") or c.get("ward") or "Central Zone"
            ward_counts[ward] = ward_counts.get(ward, 0) + 1
            if c.get("resolutionHours") is not None:
                resolution_hours.append(float(c["resolutionHours"]))

        top_cat = max(cat_counts.items(), key=lambda x: x[1])
        top_ward = max(ward_counts.items(), key=lambda x: x[1])
        avg_res = round(sum(resolution_hours) / len(resolution_hours), 1) if resolution_hours else 0.0

        hotspots = [
            {"area": k, "count": v}
            for k, v in sorted(ward_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        ]

        recommendations = [
            f"Highest volume issue is '{top_cat[0]}' ({top_cat[1]} of {total} cases); prioritize preventive crew scheduling.",
            f"Hotspot detected in '{top_ward[0]}' with {top_ward[1]} reported civic issues.",
        ]
        if unresolved / total > 0.5:
            recommendations.append(
                f"{round((unresolved / total) * 100)}% of cases remain unresolved; review department SLA bottlenecks."
            )

        return {
            "totalAnalyzed": total,
            "topCategory": {"name": top_cat[0], "count": top_cat[1]},
            "unresolvedCount": unresolved,
            "unresolvedRate": round((unresolved / total) * 100, 1),
            "avgResolutionHours": avg_res,
            "hotspots": hotspots,
            "recommendations": recommendations,
            "modelMetrics": self.metrics,
        }


predictor_instance = CivicAIPredictor()
