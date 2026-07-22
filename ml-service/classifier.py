from __future__ import annotations

import os
from functools import lru_cache
from typing import List

import torch

_LOCAL_MODEL = os.path.join(os.path.dirname(__file__), "models", "proof-detector")
MODEL_NAME = os.getenv("CLASSIFIER_MODEL") or (
    _LOCAL_MODEL if os.path.isdir(_LOCAL_MODEL) else "Hello-SimpleAI/chatgpt-detector-roberta"
)
MAX_TOKENS = 512


@lru_cache(maxsize=1)
def _load():
    from transformers import AutoTokenizer, AutoModelForSequenceClassification

    tok = AutoTokenizer.from_pretrained(MODEL_NAME)
    mdl = AutoModelForSequenceClassification.from_pretrained(MODEL_NAME)
    mdl.eval()

    ai_idx = 1
    for i, label in mdl.config.id2label.items():
        if any(k in label.lower() for k in ("chatgpt", "fake", "ai", "machine")):
            ai_idx = int(i)
            break
    return tok, mdl, ai_idx


def available() -> bool:
    try:
        _load()
        return True
    except Exception:
        return False


def warmup() -> None:
    _load()


@torch.no_grad()
def ai_prob(text: str) -> float:
    tok, mdl, ai_idx = _load()
    enc = tok(text, return_tensors="pt", truncation=True, max_length=MAX_TOKENS)
    probs = torch.softmax(mdl(**enc).logits, dim=-1)[0]
    return float(probs[ai_idx])


@torch.no_grad()
def ai_prob_batch(texts: List[str]) -> List[float]:
    if not texts:
        return []
    tok, mdl, ai_idx = _load()
    enc = tok(texts, return_tensors="pt", truncation=True, max_length=MAX_TOKENS, padding=True)
    probs = torch.softmax(mdl(**enc).logits, dim=-1)
    return [float(p[ai_idx]) for p in probs]
