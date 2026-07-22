from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import classifier
import detector

app = FastAPI(title="AI Content Checker", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class DetectRequest(BaseModel):
    text: str = Field(..., min_length=1)


@app.on_event("startup")
def _startup() -> None:
    detector.warmup()
    classifier.warmup()


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "perplexity_model": detector.MODEL_NAME,
        "classifier_model": classifier.MODEL_NAME,
        "classifier_ready": classifier.available(),
    }


@app.post("/detect")
def detect(req: DetectRequest) -> dict:
    return detector.detect(req.text).to_dict()
