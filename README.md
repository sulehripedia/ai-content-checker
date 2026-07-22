# AI Content Checker

Final-year project: a web app where users sign up, paste text or upload a
document, and get an estimate of how much of it is **AI-generated vs
human-written** — plus a **sentence-by-sentence report** that highlights the
AI-looking parts (the same idea as ZeroGPT / GPTZero).

## Architecture

```
frontend/     Next.js (App Router) — UI, email/password auth (bcrypt + JWT
              cookie), MongoDB storage, file upload, results + history.
                 │  HTTP POST /detect
                 ▼
ml-service/   FastAPI detection engine. Primary signal is our own DistilBERT
              classifier (ml-service/training/, fine-tuned on modern GPT-4o-era
              text); GPT-2 perplexity + burstiness are interpretable secondary
              metrics. Returns a blended AI score + per-sentence breakdown.

MongoDB       Users + scan history. Use MongoDB Atlas (free) for the real
              thing, or the bundled local dev DB (no install) for testing.
```

## How the detection works

- **Our trained classifier (primary)** — a DistilBERT model **we fine-tuned
  ourselves** on general text from six modern models incl. GPT-4o (see
  `ml-service/training/`). Reads the whole document and each sentence. 99.4%
  accuracy on held-out test, 99.6% on a GPT-4o-only slice. Falls back to the
  public HC3 model if our model isn't present.
- **Perplexity (supporting)** — GPT-2 scores how predictable the text is. AI is
  smooth/predictable (low perplexity); humans are quirkier (high).
- **Burstiness (supporting)** — variation in sentence length. AI is uniform
  (low); humans mix short and long sentences (high).
- Final score = 0.8 × classifier + 0.2 × perplexity, with every sentence marked
  so the report can highlight the AI-looking parts.

### Why we trained our own model
GPT-2 perplexity and the public HC3 classifier both **miss modern AI**
(GPT-4-era models): real GPT-4 essays read as "human" (0–27% AI). Training a
DistilBERT on current-model data fixed this — the same essays now score
99.8% AI. See `ml-service/training/README.md`.

## Running it (three terminals)

**1. Detection service (Python 3.12)**
```bash
cd ml-service
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --port 8000       # first run downloads GPT-2 + RoBERTa (~1 GB)
```

**2. Database** — pick ONE:
- *Real (recommended for demo):* create a free MongoDB Atlas cluster, then put
  its URI in `frontend/.env.local` as `MONGODB_URI`.
- *Local dev, no install:*
  ```bash
  cd frontend && npm install && npm run db   # starts MongoDB on port 27019
  ```
  and set `MONGODB_URI="mongodb://127.0.0.1:27019/ai_content_checker"`.

**3. Frontend**
```bash
cd frontend
cp .env.local.example .env.local   # fill in MONGODB_URI + JWT_SECRET
npm install
npm run dev                        # http://localhost:3000
```

Then open http://localhost:3000, sign up, and check some text.

## Verified working

- Signup / login / logout (bcrypt-hashed passwords, JWT httpOnly cookie)
- Forgot password via security question (answer hashed, case-insensitive)
- Auth guard (detection requires login → 401 otherwise)
- Paste-text detection and .txt / .pdf / .docx upload
- Hybrid scoring: clean ChatGPT ≈ 97% AI, casual human writing ≈ 3% AI
- Results saved to MongoDB and shown on the History page
