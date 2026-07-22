# Detection service

FastAPI service that scores text as AI-generated or human-written.

The main signal is our own DistilBERT classifier (`models/proof-detector`,
trained in `training/`). GPT-2 perplexity and sentence-length burstiness are
computed as extra metrics and shown in the report. The final score is
`0.8 * classifier + 0.2 * perplexity`. If the trained model is missing, it
falls back to a public classifier.

## Setup

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

numpy must stay below 2.0 (torch 2.2.2 requirement on Intel macOS).

## Run

```bash
source .venv/bin/activate
uvicorn main:app --port 8000
```

The first request loads the models into the HuggingFace cache.

## API

- `GET /health`
- `POST /detect` with `{ "text": "..." }` returns the AI score, verdict,
  classifier score, perplexity, burstiness, word count, and a per-sentence
  breakdown.

## Env vars

- `CLASSIFIER_MODEL` — override the classifier path/name.
- `CLASSIFIER_WEIGHT` — classifier vs perplexity blend (default 0.8).
- `MODEL_NAME` — perplexity model (default `gpt2`).
