import os
import time
from io import BytesIO
from PIL import Image, ImageOps
from transformers import pipeline

MODEL_ID = os.getenv("MODEL_ID", "gianlab/swin-tiny-patch4-window7-224-finetuned-plantdisease")

class DiseaseClassifier:
    def __init__(self):
        self.model_id = MODEL_ID
        self.classifier = pipeline("image-classification", model=MODEL_ID, device=-1)
        self.labels = [str(value) for value in self.classifier.model.config.id2label.values()]

    def predict(self, content: bytes, top_k: int = 3):
        start = time.perf_counter()
        image = Image.open(BytesIO(content)).convert("RGB")
        image = ImageOps.exif_transpose(image)
        results = self.classifier(image, top_k=top_k)
        duration_ms = round((time.perf_counter() - start) * 1000, 2)
        normalized = [{"label": item["label"], "confidence": float(item["score"])} for item in results]
        top = normalized[0]
        return {
            "predicted_class": top["label"],
            "model_confidence": top["confidence"],
            "top_predictions": normalized,
            "inference_duration_ms": duration_ms,
            "model_id": self.model_id,
        }
