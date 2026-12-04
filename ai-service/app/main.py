"""FastAPI entrypoint for the CivicAI NLP & ML Microservice."""

from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.config import DUPLICATE_RADIUS_METERS, DUPLICATE_SIMILARITY_THRESHOLD, MODEL_VERSION
from app.ml.predictor import predictor_instance

load_dotenv()

app = FastAPI(
    title="CivicAI ML & NLP Service",
    description="Complaint classification, severity priority scoring, duplicate detection, and civic analytics.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyzeRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=250)
    description: str = Field(..., min_length=5, max_length=3000)


class ExistingComplaintItem(BaseModel):
    id: Optional[str] = None
    complaintId: Optional[str] = None
    title: str
    description: str
    category: Optional[str] = None
    status: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class DuplicateRequest(BaseModel):
    title: str
    description: str
    category: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    existingComplaints: List[ExistingComplaintItem] = []
    similarityThreshold: float = DUPLICATE_SIMILARITY_THRESHOLD
    radiusMeters: float = DUPLICATE_RADIUS_METERS


class AnalyticsRequest(BaseModel):
    complaints: List[Dict[str, Any]] = []


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "civicai-ml-service",
        "modelVersion": MODEL_VERSION,
        "datasetSamples": predictor_instance.metrics.get("datasetSamples", 0),
        "cvAccuracy": predictor_instance.metrics.get("categoryClassifier", {}).get("cvAccuracy"),
    }


@app.get("/model-info")
def get_model_info():
    return predictor_instance.metrics


@app.post("/retrain")
def retrain_models():
    metrics = predictor_instance.retrain()
    return {"message": "Models retrained successfully", "metrics": metrics}


@app.post("/analyze")
def analyze_complaint(payload: AnalyzeRequest):
    return predictor_instance.predict(payload.title, payload.description)


@app.post("/analyze-upload")
async def analyze_complaint_with_image(
    title: str = Form(...),
    description: str = Form(...),
    image: Optional[UploadFile] = File(None),
):
    if len(title.strip()) < 3 or len(description.strip()) < 5:
        raise HTTPException(status_code=422, detail="Title and description are too short for AI analysis.")

    image_bytes = None
    if image is not None:
        image_bytes = await image.read()
        if len(image_bytes) > 6 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Image exceeds 6MB limit.")

    return predictor_instance.predict(title, description, image_bytes=image_bytes)


@app.post("/detect-duplicates")
def detect_duplicates(payload: DuplicateRequest):
    existing = [item.model_dump() for item in payload.existingComplaints]
    return predictor_instance.detect_duplicates(
        title=payload.title,
        description=payload.description,
        latitude=payload.latitude,
        longitude=payload.longitude,
        category=payload.category,
        existing_complaints=existing,
        similarity_threshold=payload.similarityThreshold,
        radius_meters=payload.radiusMeters,
    )


@app.post("/analytics/insights")
def analytics_insights(payload: AnalyticsRequest):
    return predictor_instance.generate_insights(payload.complaints)
