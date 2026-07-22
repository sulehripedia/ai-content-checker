import os
import numpy as np
import pandas as pd
import torch

torch.set_num_threads(os.cpu_count() or 4)

from datasets import Dataset
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    TrainingArguments,
    Trainer,
    DataCollatorWithPadding,
)

HERE = os.path.dirname(__file__)
OUT_DIR = os.path.join(HERE, "..", "models", "proof-detector")
BASE_MODEL = os.getenv("BASE_MODEL", "distilbert-base-uncased")
MAX_LEN = int(os.getenv("MAX_LEN", "128"))
EPOCHS = float(os.getenv("EPOCHS", "1"))
BATCH = int(os.getenv("BATCH", "16"))
MAX_TRAIN = int(os.getenv("MAX_TRAIN", "0"))
MAX_TEST = int(os.getenv("MAX_TEST", "0"))

tokenizer = AutoTokenizer.from_pretrained(BASE_MODEL)


def load(split):
    df = pd.read_csv(os.path.join(HERE, f"{split}.csv"))
    df = df.dropna(subset=["text", "label"])
    df["label"] = df["label"].astype(int)
    return Dataset.from_pandas(df[["text", "label"]], preserve_index=False)


def tok(batch):
    return tokenizer(batch["text"], truncation=True, max_length=MAX_LEN)


def metrics(eval_pred):
    logits, labels = eval_pred
    preds = np.argmax(logits, axis=-1)
    return {
        "accuracy": accuracy_score(labels, preds),
        "f1": f1_score(labels, preds),
        "precision": precision_score(labels, preds, zero_division=0),
        "recall": recall_score(labels, preds, zero_division=0),
    }


def main():
    train_ds = load("train")
    test_ds = load("test")
    if MAX_TRAIN:
        train_ds = train_ds.shuffle(seed=42).select(range(min(MAX_TRAIN, len(train_ds))))
    if MAX_TEST:
        test_ds = test_ds.shuffle(seed=42).select(range(min(MAX_TEST, len(test_ds))))
    train_ds = train_ds.map(tok, batched=True)
    test_ds = test_ds.map(tok, batched=True)
    print(f"train={len(train_ds)}  test={len(test_ds)}  max_len={MAX_LEN}  epochs={EPOCHS}", flush=True)

    model = AutoModelForSequenceClassification.from_pretrained(
        BASE_MODEL, num_labels=2, id2label={0: "Human", 1: "AI"}, label2id={"Human": 0, "AI": 1}
    )

    args = TrainingArguments(
        output_dir=os.path.join(HERE, "checkpoints"),
        num_train_epochs=EPOCHS,
        per_device_train_batch_size=BATCH,
        per_device_eval_batch_size=BATCH,
        eval_strategy="epoch",
        save_strategy="epoch",
        logging_steps=25,
        learning_rate=2e-5,
        weight_decay=0.01,
        load_best_model_at_end=True,
        metric_for_best_model="f1",
        report_to=[],
    )

    trainer = Trainer(
        model=model,
        args=args,
        train_dataset=train_ds,
        eval_dataset=test_ds,
        tokenizer=tokenizer,
        data_collator=DataCollatorWithPadding(tokenizer),
        compute_metrics=metrics,
    )

    trainer.train()
    print("FINAL:", trainer.evaluate(), flush=True)

    os.makedirs(OUT_DIR, exist_ok=True)
    trainer.save_model(OUT_DIR)
    tokenizer.save_pretrained(OUT_DIR)
    print(f"saved model -> {OUT_DIR}", flush=True)


if __name__ == "__main__":
    main()
