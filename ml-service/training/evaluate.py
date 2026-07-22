import os
import pandas as pd
import torch
from sklearn.metrics import classification_report, confusion_matrix
from transformers import AutoTokenizer, AutoModelForSequenceClassification

HERE = os.path.dirname(__file__)
MODEL_DIR = os.path.join(HERE, "..", "models", "proof-detector")

tok = AutoTokenizer.from_pretrained(MODEL_DIR)
model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)
model.eval()
AI_IDX = model.config.label2id.get("AI", 1)


@torch.no_grad()
def ai_prob(text):
    enc = tok(text, return_tensors="pt", truncation=True, max_length=256)
    return float(torch.softmax(model(**enc).logits, dim=-1)[0][AI_IDX])


def eval_csv(name):
    df = pd.read_csv(os.path.join(HERE, name)).dropna(subset=["text", "label"])
    preds = [1 if ai_prob(t) >= 0.5 else 0 for t in df["text"]]
    y = df["label"].astype(int).tolist()
    print(f"\n===== {name}  (n={len(df)}) =====")
    print(classification_report(y, preds, target_names=["Human", "AI"], digits=3))
    print(confusion_matrix(y, preds))


def main():
    eval_csv("test.csv")
    eval_csv("gpt4o_eval.csv")


if __name__ == "__main__":
    main()
