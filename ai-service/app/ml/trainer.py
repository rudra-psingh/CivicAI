"""Model training pipeline for CivicAI complaint category and priority classifiers."""

import csv
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.pipeline import Pipeline

from app.config import (
    ARTIFACT_DIR,
    CATEGORY_MODEL_PATH,
    DATA_PATH,
    METRICS_PATH,
    MODEL_VERSION,
    PRIORITY_MODEL_PATH,
)


def load_dataset(csv_path: Path = DATA_PATH):
    texts, categories, priorities = [], [], []
    with open(csv_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            title = (row.get("title") or "").strip()
            desc = (row.get("description") or "").strip()
            cat = (row.get("category") or "").strip()
            prio = (row.get("priority") or "").strip()
            if title and desc and cat and prio:
                texts.append(f"{title}. {desc}")
                categories.append(cat)
                priorities.append(prio)
    return texts, categories, priorities


def build_category_pipeline() -> Pipeline:
    return Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    ngram_range=(1, 2),
                    max_features=3500,
                    sublinear_tf=True,
                    stop_words="english",
                    min_df=1,
                ),
            ),
            (
                "clf",
                LogisticRegression(
                    max_iter=1200,
                    C=3.0,
                    solver="liblinear",
                    class_weight="balanced",
                    random_state=42,
                ),
            ),
        ]
    )


def build_priority_pipeline() -> Pipeline:
    return Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    ngram_range=(1, 2),
                    max_features=2500,
                    sublinear_tf=True,
                    stop_words="english",
                    min_df=1,
                ),
            ),
            (
                "clf",
                LogisticRegression(
                    max_iter=1200,
                    C=2.0,
                    solver="liblinear",
                    class_weight="balanced",
                    random_state=42,
                ),
            ),
        ]
    )


def train_and_save_models(csv_path: Path = DATA_PATH) -> dict:
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    texts, categories, priorities = load_dataset(csv_path)

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

    cat_pipeline = build_category_pipeline()
    cat_cv_preds = cross_val_predict(cat_pipeline, texts, categories, cv=cv)
    cat_acc = float(accuracy_score(categories, cat_cv_preds))
    cat_f1 = float(f1_score(categories, cat_cv_preds, average="macro"))
    cat_report = classification_report(categories, cat_cv_preds, output_dict=True)

    cat_pipeline.fit(texts, categories)
    joblib.dump(cat_pipeline, CATEGORY_MODEL_PATH)

    prio_pipeline = build_priority_pipeline()
    prio_cv_preds = cross_val_predict(prio_pipeline, texts, priorities, cv=cv)
    prio_acc = float(accuracy_score(priorities, prio_cv_preds))
    prio_f1 = float(f1_score(priorities, prio_cv_preds, average="macro"))

    prio_pipeline.fit(texts, priorities)
    joblib.dump(prio_pipeline, PRIORITY_MODEL_PATH)

    class_distribution = {}
    for c in categories:
        class_distribution[c] = class_distribution.get(c, 0) + 1

    metrics = {
        "modelVersion": MODEL_VERSION,
        "trainedAt": datetime.now(timezone.utc).isoformat(),
        "datasetSamples": len(texts),
        "cvFolds": 5,
        "categoryClassifier": {
            "algorithm": "TF-IDF (1,2-gram) + LogisticRegression",
            "cvAccuracy": round(cat_acc, 4),
            "cvMacroF1": round(cat_f1, 4),
            "perClassF1": {
                k: round(v["f1-score"], 4)
                for k, v in cat_report.items()
                if isinstance(v, dict) and "f1-score" in v and k not in ("macro avg", "weighted avg")
            },
        },
        "priorityClassifier": {
            "algorithm": "TF-IDF (1,2-gram) + LogisticRegression + Severity Rules",
            "cvAccuracy": round(prio_acc, 4),
            "cvMacroF1": round(prio_f1, 4),
        },
        "classDistribution": class_distribution,
        "vocabularySize": int(len(cat_pipeline.named_steps["tfidf"].vocabulary_)),
    }

    with open(METRICS_PATH, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    return metrics


if __name__ == "__main__":
    summary = train_and_save_models()
    print(json.dumps(summary, indent=2))
