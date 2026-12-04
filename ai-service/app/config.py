"""Configuration and domain rules for the CivicAI ML Service."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "civic_complaints_dataset.csv"
ARTIFACT_DIR = BASE_DIR / "artifacts"
CATEGORY_MODEL_PATH = ARTIFACT_DIR / "category_model.joblib"
PRIORITY_MODEL_PATH = ARTIFACT_DIR / "priority_model.joblib"
METRICS_PATH = ARTIFACT_DIR / "metrics.json"

MODEL_VERSION = "sklearn-tfidf-logreg-v1.0"

DUPLICATE_SIMILARITY_THRESHOLD = float(os.getenv("DUPLICATE_SIMILARITY_THRESHOLD", "0.45"))
DUPLICATE_RADIUS_METERS = float(os.getenv("DUPLICATE_RADIUS_METERS", "500"))

CATEGORIES = [
    "Road Damage",
    "Garbage",
    "Water Leakage",
    "Streetlight",
    "Drainage",
    "Public Infrastructure",
]

DEPARTMENT_MAP = {
    "Road Damage": {
        "name": "Public Works & Roads Department",
        "code": "PWD-ROADS",
        "slaHours": 48,
        "reason": "Handles asphalt repair, potholes, footpaths, speed breakers, and road cave-ins.",
    },
    "Garbage": {
        "name": "Solid Waste & Sanitation Department",
        "code": "SWM-SAN",
        "slaHours": 24,
        "reason": "Manages garbage collection, illegal dumping, street sweeping, and bio-waste clearance.",
    },
    "Water Leakage": {
        "name": "Water Supply & Municipal Jal Board",
        "code": "WS-JAL",
        "slaHours": 24,
        "reason": "Responsible for burst mains, supply valve leaks, contamination, and pipeline repair.",
    },
    "Streetlight": {
        "name": "Street Lighting & Electrical Department",
        "code": "SLE-ELEC",
        "slaHours": 36,
        "reason": "Maintains LED streetlights, feeder pillars, electrical poles, and public illumination.",
    },
    "Drainage": {
        "name": "Storm Water & Drainage Department",
        "code": "SWD-DRAIN",
        "slaHours": 24,
        "reason": "Handles blocked sewers, open manholes, waterlogging, culverts, and drain desilting.",
    },
    "Public Infrastructure": {
        "name": "Civic Infrastructure & Parks Department",
        "code": "CIP-INFRA",
        "slaHours": 72,
        "reason": "Maintains footbridges, public benches, bus shelters, guardrails, parks, and signage.",
    },
}

# Base urgency points per category (0-35)
CATEGORY_URGENCY_BASE = {
    "Drainage": 26,
    "Water Leakage": 25,
    "Streetlight": 22,
    "Road Damage": 22,
    "Garbage": 19,
    "Public Infrastructure": 18,
}

# Configurable severity rules applied transparently alongside ML priority prediction
CRITICAL_HAZARD_RULES = [
    ("electrocution", 30, "Electrocution / live electrical hazard mentioned"),
    ("live wire", 30, "Exposed live wire poses immediate public safety danger"),
    ("sparking", 28, "Electrical sparking creates fire/shock hazard"),
    ("open manhole", 30, "Open manhole poses fatal fall risk"),
    ("missing cover", 26, "Missing drain/manhole cover hazard"),
    ("raw sewage", 26, "Raw sewage overflow creates severe health hazard"),
    ("hospital", 22, "Near hospital / emergency access corridor"),
    ("school", 20, "Near school / student safety zone"),
    ("highway", 20, "High-speed highway / arterial road impact"),
    ("accident", 24, "Reported accident or crash risk"),
    ("collapse", 28, "Structural or road collapse reported"),
    ("cave-in", 28, "Sudden ground cave-in reported"),
    ("flooding", 24, "Active flooding affecting traffic or properties"),
    ("burst", 24, "Pressurized pipeline burst causing rapid damage"),
    ("toxic", 25, "Toxic smoke or hazardous waste exposure"),
    ("medical waste", 26, "Suspected biomedical waste hazard"),
    ("blackout", 22, "Wide-area lighting blackout at night"),
    ("transformer", 24, "Proximity to high-voltage transformer"),
]

MEDIUM_URGENCY_RULES = [
    ("overflowing", 12, "Overflowing civic asset requiring prompt intervention"),
    ("blocked", 12, "Obstruction or blockage reported"),
    ("broken", 10, "Damaged public asset reported"),
    ("leaking", 10, "Active water or waste leakage"),
    ("stagnant", 11, "Stagnant water risks vector-borne disease"),
    ("dark", 12, "Poor night visibility reported"),
    ("flickering", 8, "Intermittent lighting fault"),
    ("foul smell", 10, "Sanitation odor affecting nearby residents"),
    ("traffic", 12, "Disrupting vehicular traffic flow"),
    ("days", 8, "Issue has persisted for multiple days"),
]

LOW_URGENCY_DAMPENERS = [
    ("minor", -14, "Described as minor severity"),
    ("small", -12, "Described as small/localized issue"),
    ("slight", -14, "Described as slight inconvenience"),
    ("routine", -15, "Routine maintenance request"),
    ("faded", -12, "Cosmetic/faded markings"),
    ("hairline", -14, "Hairline structural surface defect"),
]
