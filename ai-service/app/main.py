import os
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError
try:
    from .inference import DiseaseClassifier
except ImportError:
    from inference import DiseaseClassifier

classifier = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    global classifier
    classifier = DiseaseClassifier()
    yield

app = FastAPI(title="AgroNexus Disease Inference", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000"], allow_methods=["GET","POST"], allow_headers=["*"])

@app.get("/health")
def health():
    return {"status":"ok","model_loaded":classifier is not None,"model_id":classifier.model_id if classifier else None}

@app.get("/supported-crops")
def supported_crops():
    crops = ["Pepper","Potato","Tomato"]
    return {"crops":crops,"labels":classifier.labels if classifier else [],"limitations":["Closed-set leaf classifier","Not a medical diagnosis","Low-confidence predictions require expert review"]}

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if file.content_type not in {"image/jpeg","image/png","image/webp"}:
        raise HTTPException(400, "Only JPEG, PNG and WebP images are supported")
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(413, "Image exceeds 5 MB")
    try:
        Image.open(__import__("io").BytesIO(content)).verify()
    except (UnidentifiedImageError, OSError):
        raise HTTPException(400, "Corrupt or invalid image")
    if classifier is None:
        raise HTTPException(503, "Model unavailable")
    try:
        result = classifier.predict(content)
    except Exception as exc:
        raise HTTPException(500, f"Inference failed: {type(exc).__name__}")
    label = result["predicted_class"]
    if "Potato" in label:
        crop = "Potato"
        remainder = label[len("Potato"):].strip("_")
        condition = remainder.replace("_"," ").replace("  "," ").strip() or "Healthy"
    elif "Tomato" in label:
        crop = "Tomato"
        remainder = label[len("Tomato"):].strip("_")
        condition = remainder.replace("_"," ").replace("__"," ").strip() or "Healthy"
    elif "Pepper" in label:
        crop = "Pepper"
        remainder = label[len("Pepper"):].strip("_")
        condition = remainder.replace("_"," ").strip() or "Healthy"
    else:
        crop = "Plant"
        condition = label.replace("_"," ")
    healthy = "healthy" in label.lower()
    if result["model_confidence"] < 0.35:
        condition = f"Uncertain ({condition})"
    return {
        "predicted_class":label,
        "crop_name":crop,
        "disease_name":None if healthy else condition,
        "health_status":"healthy" if healthy else "potentially_diseased",
        "model_confidence":result["model_confidence"],
        "top_predictions":result["top_predictions"],
        "model_id":result["model_id"],
        "inference_duration_ms":result["inference_duration_ms"],
        "limitations":["Closed-set PlantVillage-compatible classifier","Unsuitable as a guaranteed diagnosis","Low-confidence results require expert review"],
    }
