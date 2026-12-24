# AI Disease Architecture

The browser uploads an image to the authenticated Express `/api/v1/disease/analyze` endpoint. Express validates the file, stores a safe generated copy, sends it to the FastAPI service on port 8000, and persists the actual classifier output in `DiseaseReport`.

The FastAPI service loads a pretrained Swin Transformer once at startup. Express never fabricates predictions. Confidence is not diagnostic certainty. Low-confidence and unrelated images require expert review.
