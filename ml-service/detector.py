from __future__ import annotations

import math
import os
import re
from dataclasses import dataclass, asdict
from functools import lru_cache
from typing import List

import torch
from transformers import GPT2LMHeadModel, GPT2TokenizerFast

import classifier

CLASSIFIER_WEIGHT = float(os.getenv("CLASSIFIER_WEIGHT", "0.8"))
MODEL_NAME = os.getenv("MODEL_NAME", "gpt2")
PPL_THRESHOLD = float(os.getenv("PPL_THRESHOLD", "45"))
PPL_SCALE = float(os.getenv("PPL_SCALE", "18"))
PPL_CAP = float(os.getenv("PPL_CAP", "160"))
MIN_SCORE_TOKENS = int(os.getenv("MIN_SCORE_TOKENS", "8"))


@dataclass
class SentenceResult:
    text: str
    perplexity: float
    ai_prob: float


@dataclass
class DetectionResult:
    ai_score: float
    human_score: float
    verdict: str
    method: str
    classifier_score: float
    perplexity: float
    burstiness: float
    word_count: int
    sentences: List[SentenceResult]

    def to_dict(self) -> dict:
        d = asdict(self)
        d["sentences"] = [asdict(s) for s in self.sentences]
        return d


@lru_cache(maxsize=1)
def _load_model():
    tokenizer = GPT2TokenizerFast.from_pretrained(MODEL_NAME)
    model = GPT2LMHeadModel.from_pretrained(MODEL_NAME)
    model.eval()
    return tokenizer, model


def warmup() -> None:
    _load_model()


def _strip_markdown(text: str) -> str:
    text = re.sub(r"^#{1,6}\s*", "", text, flags=re.M)
    text = re.sub(r"[*_`>#]", "", text)
    return text


def _split_sentences(text: str) -> List[str]:
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return [p.strip() for p in parts if p.strip()]


@torch.no_grad()
def _perplexity(text: str) -> float:
    tokenizer, model = _load_model()
    encodings = tokenizer(text, return_tensors="pt", truncation=True, max_length=1024)
    input_ids = encodings.input_ids
    if input_ids.size(1) < 2:
        return float("nan")
    outputs = model(input_ids, labels=input_ids)
    return float(torch.exp(outputs.loss))


def _ppl_to_ai_prob(perplexity: float) -> float:
    if math.isnan(perplexity):
        return 0.5
    capped = min(perplexity, PPL_CAP)
    x = (PPL_THRESHOLD - capped) / PPL_SCALE
    return 1.0 / (1.0 + math.exp(-x))


def _verdict(ai_score: float) -> str:
    if ai_score >= 75:
        return "Likely AI-generated"
    if ai_score >= 55:
        return "Leaning AI-generated"
    if ai_score >= 45:
        return "Mixed / uncertain"
    if ai_score >= 25:
        return "Leaning human-written"
    return "Likely human-written"


def _burstiness(sentences: List[str]) -> float:
    lengths = [len(s.split()) for s in sentences]
    if len(lengths) < 2:
        return 0.0
    mean = sum(lengths) / len(lengths)
    return math.sqrt(sum((n - mean) ** 2 for n in lengths) / len(lengths))


def detect(text: str) -> DetectionResult:
    text = _strip_markdown((text or "").strip())
    word_count = len(text.split())
    sentences = _split_sentences(text)

    use_classifier = classifier.available()
    if use_classifier:
        sent_probs = classifier.ai_prob_batch(sentences)
        doc_clf = classifier.ai_prob(text) * 100.0
    else:
        sent_probs = [None] * len(sentences)
        doc_clf = -1.0

    doc_ppl = _perplexity(text)
    ppl_score = _ppl_to_ai_prob(doc_ppl) * 100.0
    avg_ppl = 0.0 if math.isnan(doc_ppl) else doc_ppl

    results: List[SentenceResult] = []
    for sent, cp in zip(sentences, sent_probs):
        prob = cp if cp is not None else _ppl_to_ai_prob(_perplexity(sent))
        results.append(SentenceResult(text=sent, perplexity=0.0, ai_prob=round(prob, 4)))

    if use_classifier:
        ai_score = CLASSIFIER_WEIGHT * doc_clf + (1 - CLASSIFIER_WEIGHT) * ppl_score
        method = "classifier + perplexity"
    else:
        ai_score = ppl_score
        method = "perplexity only"

    return DetectionResult(
        ai_score=round(ai_score, 1),
        human_score=round(100.0 - ai_score, 1),
        verdict=_verdict(ai_score),
        method=method,
        classifier_score=round(doc_clf, 1),
        perplexity=round(avg_ppl, 2),
        burstiness=round(_burstiness(sentences), 2),
        word_count=word_count,
        sentences=results,
    )
