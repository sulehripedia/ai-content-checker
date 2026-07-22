import os
import re
import random
import pandas as pd
from datasets import load_dataset

random.seed(42)
HERE = os.path.dirname(__file__)

AI_COLUMNS = [
    "gemma-2-9b", "mistral-7B", "qwen-2-72B", "llama-8B",
    "accounts/yi-01-ai/models/yi-large", "GPT_4-o",
]
HUMAN_COLUMN = "Human_story"
TEST_FRAC = 0.15
MIN_WORDS = 25


def clean(t):
    if not isinstance(t, str):
        return ""
    t = re.sub(r"^#{1,6}\s*", "", t, flags=re.M)
    t = re.sub(r"[*_`>#]", "", t)
    t = re.sub(r"\[.*?\]", "", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def main():
    ds = load_dataset("gsingh1-py/train")["train"]
    df = ds.to_pandas()

    human, ai, gpt4o = [], [], []
    for _, row in df.iterrows():
        h = clean(row.get(HUMAN_COLUMN))
        if len(h.split()) >= MIN_WORDS:
            human.append(h)
        for col in AI_COLUMNS:
            a = clean(row.get(col))
            if len(a.split()) >= MIN_WORDS:
                ai.append(a)
                if col == "GPT_4-o":
                    gpt4o.append(a)

    random.shuffle(ai)
    ai = ai[: len(human)]

    rows = [{"text": t, "label": 0} for t in human] + [{"text": t, "label": 1} for t in ai]
    random.shuffle(rows)
    data = pd.DataFrame(rows)

    n_test = int(len(data) * TEST_FRAC)
    test = data.iloc[:n_test]
    train = data.iloc[n_test:]
    train.to_csv(os.path.join(HERE, "train.csv"), index=False)
    test.to_csv(os.path.join(HERE, "test.csv"), index=False)

    g = pd.DataFrame(
        [{"text": t, "label": 1} for t in gpt4o[:600]]
        + [{"text": t, "label": 0} for t in random.sample(human, min(600, len(human)))]
    )
    g.to_csv(os.path.join(HERE, "gpt4o_eval.csv"), index=False)

    print(f"train={len(train)}  test={len(test)}  gpt4o_eval={len(g)}", flush=True)


if __name__ == "__main__":
    main()
