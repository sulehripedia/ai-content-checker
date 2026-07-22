# Training our own AI-text detector

The public HC3 classifier (and GPT-2 perplexity) both miss modern AI
(GPT-4-era) text. So we fine-tuned our own DistilBERT on recent-model
data. This is the core ML contribution of the project.

## Data

`gsingh1-py/train` — general short stories, each with a human version plus
generations from **six modern models** (gemma-2-9b, mistral-7B, qwen-2-72B,
llama-8B, yi-large, and **GPT-4o**). `prepare_data.py` melts it into a balanced
`(text, label)` set (human = 0, any model = 1), strips markdown so the model
can't cheat on `#` headers, and holds out a GPT-4o-only slice for evaluation.

## Pipeline

```bash
source ../.venv/bin/activate
pip install -r requirements.txt      # numpy<2 + matching scipy (see note below)

python prepare_data.py               # -> train.csv, test.csv, gpt4o_eval.csv
MAX_TRAIN=5000 MAX_LEN=128 EPOCHS=1 python train.py   # -> ../models/proof-detector
python evaluate.py                   # metrics + test on real essays
```

The service (`classifier.py`) auto-loads `../models/proof-detector` if present,
so training the model is all it takes to upgrade the live detector.

## Results (5k examples, 1 epoch, ~37 min on a 12-core CPU)

| Eval set | Accuracy | F1 |
|---|---|---|
| Held-out test (2,105) | 99.4% | 0.994 |
| GPT-4o-only slice (1,200) | 99.6% | 0.996 |

On real GPT-4 essays that the old detectors read as *human* (0–10% AI), the
trained model scores **99.8% AI**, while casual human writing stays ~7%.

## Notes

- CPU-only (Intel mac): small model + short sequences + 1 epoch keeps it to
  ~37 min. More data/epochs would raise accuracy further — same pipeline.
- **numpy must stay <2** for torch 2.2.2, and scipy must match (1.11.4).
  Installing `datasets` can silently pull numpy 2.x — reinstall from this
  requirements file if `tensor.numpy()` starts failing.
- To retrain on the full set: drop `MAX_TRAIN`, raise `EPOCHS` to 2-3.
