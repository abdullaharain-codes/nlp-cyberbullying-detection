"""
=============================================================
FILE: ml/src/train.py
PROJECT: AI-Powered Cyberbullying Detection System
DESCRIPTION: CPU-optimized training script.
             Trains two models:
               1. Ensemble (TF-IDF + LR + SVM + RF) — fast, ~15 mins
               2. DistilBERT fine-tuned on a sample   — ~45-60 mins CPU

HOW TO RUN:
  # Train both models (recommended)
  python ml/src/train.py

  # Train ensemble only (fastest, ~15 mins)
  python ml/src/train.py --mode ensemble

  # Train DistilBERT only
  python ml/src/train.py --mode distilbert

  # Quick smoke test (tiny data, confirm everything works)
  python ml/src/train.py --mode test

FOR FULL DISTILBERT TRAINING (recommended — use Google Colab):
  See bottom of this file for Colab instructions.
=============================================================
"""

import os
import sys
import json
import time
import argparse
import warnings
import numpy as np
import pandas as pd
warnings.filterwarnings("ignore")

# ── Scikit-learn ──────────────────────────────────────────────────────────────
from sklearn.model_selection    import train_test_split, StratifiedKFold
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model       import LogisticRegression
from sklearn.svm                import LinearSVC
from sklearn.ensemble           import RandomForestClassifier, VotingClassifier
from sklearn.pipeline           import Pipeline
from sklearn.preprocessing      import LabelEncoder
from sklearn.utils.class_weight import compute_class_weight
from sklearn.metrics            import (
    classification_report, confusion_matrix,
    accuracy_score, f1_score
)
import joblib

# ── PyTorch + HuggingFace ─────────────────────────────────────────────────────
import torch
from torch.utils.data   import Dataset, DataLoader
from torch.optim        import AdamW
from transformers       import (
    DistilBertTokenizerFast,
    DistilBertForSequenceClassification,
    get_linear_schedule_with_warmup,
)

# ── Paths ─────────────────────────────────────────────────────────────────────
BASE_DIR      = "ml"
DATA_PATH     = os.path.join(BASE_DIR, "data", "processed", "english_combined.csv")
MODELS_DIR    = os.path.join(BASE_DIR, "models")
LABEL_MAP_PATH = os.path.join(BASE_DIR, "data", "processed", "label_map.json")
os.makedirs(MODELS_DIR, exist_ok=True)

# ── Config ────────────────────────────────────────────────────────────────────
# CPU-optimized settings — change if you have GPU
CONFIG = {
    # Data
    "test_size"            : 0.15,
    "val_size"             : 0.15,
    "random_seed"          : 42,

    # DistilBERT — CPU-optimized
    "distilbert_model_name": "distilbert-base-uncased",
    "distilbert_sample"    : 15000,   # rows to train on (CPU limit)
                                       # Set to None to use full dataset (GPU only)
    "max_length"           : 128,      # token length — keep low for CPU
    "batch_size"           : 16,       # small batch for CPU RAM
    "epochs"               : 3,        # 3 epochs is enough for fine-tuning
    "learning_rate"        : 2e-5,
    "warmup_ratio"         : 0.1,

    # Ensemble
    "tfidf_max_features"   : 50000,
    "tfidf_ngram_range"    : (1, 2),   # unigrams + bigrams

    # Output filenames
    "ensemble_model_path"  : os.path.join(MODELS_DIR, "ensemble_model.pkl"),
    "tfidf_path"           : os.path.join(MODELS_DIR, "tfidf_vectorizer.pkl"),
    "distilbert_path"      : os.path.join(MODELS_DIR, "distilbert_cyberbullying"),
    "label_encoder_path"   : os.path.join(MODELS_DIR, "label_encoder.pkl"),
    "training_report_path" : os.path.join(MODELS_DIR, "training_report.json"),
}

DEVICE = torch.device("cpu")
print(f"[Config] Device: {DEVICE}")
print(f"[Config] CPU cores available: {os.cpu_count()}")


# =============================================================================
# SECTION 1 — DATA LOADING AND SPLITTING
# =============================================================================

def load_data(sample_size=None):
    """
    Load the preprocessed dataset and prepare train/val/test splits.

    Args:
        sample_size: If set, randomly sample this many rows.
                     Used for DistilBERT on CPU.

    Returns:
        X_train, X_val, X_test, y_train, y_val, y_test, label_names
    """
    print(f"\n[Data] Loading: {DATA_PATH}")
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(
            f"Dataset not found at {DATA_PATH}\n"
            f"Run: python ml/src/preprocess.py"
        )

    df = pd.read_csv(DATA_PATH)
    print(f"[Data] Total rows loaded: {len(df)}")

    # Drop empty text rows
    df = df.dropna(subset=["cleaned_text"])
    df = df[df["cleaned_text"].str.strip() != ""]
    print(f"[Data] After cleaning empties: {len(df)} rows")

    # Show label distribution
    print(f"\n[Data] Label distribution:")
    print(df["label_name"].value_counts().to_string())

    # Sample if requested (CPU mode for DistilBERT)
    if sample_size and len(df) > sample_size:
        # Stratified sample — keep class proportions
        df, _ = train_test_split(
            df, train_size=sample_size,
            stratify=df["label"],
            random_state=CONFIG["random_seed"]
        )
        print(f"\n[Data] Sampled {sample_size} rows (CPU mode)")
        print(df["label_name"].value_counts().to_string())

    # Force numpy arrays — pandas 3.x with pyarrow backend needs explicit conversion
    X = np.array(df["cleaned_text"].tolist(), dtype=object)
    y = np.array(df["label"].tolist(), dtype=int)

    # Encode labels to 0-indexed integers (required for PyTorch)
    le = LabelEncoder()
    y_encoded = le.fit_transform(y)

    # Save label encoder for backend inference
    joblib.dump(le, CONFIG["label_encoder_path"])
    print(f"\n[Data] Label encoder saved: {CONFIG['label_encoder_path']}")
    print(f"[Data] Classes: {le.classes_}")

    # Train / Val / Test split — stratified
    X_temp, X_test, y_temp, y_test = train_test_split(
        X, y_encoded,
        test_size=CONFIG["test_size"],
        stratify=y_encoded,
        random_state=CONFIG["random_seed"]
    )
    val_ratio = CONFIG["val_size"] / (1 - CONFIG["test_size"])
    X_train, X_val, y_train, y_val = train_test_split(
        X_temp, y_temp,
        test_size=val_ratio,
        stratify=y_temp,
        random_state=CONFIG["random_seed"]
    )

    print(f"\n[Data] Split sizes:")
    print(f"  Train : {len(X_train):,} rows")
    print(f"  Val   : {len(X_val):,} rows")
    print(f"  Test  : {len(X_test):,} rows")

    return X_train, X_val, X_test, y_train, y_val, y_test, le


def compute_weights(y_train):
    """
    Compute class weights to handle imbalanced dataset.
    Gives higher weight to minority classes (harassment, threats, etc.)
    so the model doesn't just predict 'Not toxic' for everything.
    """
    classes = np.unique(y_train)
    weights = compute_class_weight(
        class_weight="balanced",
        classes=classes,
        y=y_train
    )
    weight_dict = dict(zip(classes, weights))
    print(f"\n[Weights] Class weights (higher = rare class):")
    for k, v in weight_dict.items():
        print(f"  Class {k}: {v:.3f}")
    return weight_dict


# =============================================================================
# SECTION 2 — ENSEMBLE MODEL (TF-IDF + LR + SVM + RF)
# =============================================================================

def train_ensemble(X_train, X_val, X_test, y_train, y_val, y_test, le):
    """
    Train a TF-IDF + Voting Classifier ensemble.

    Pipeline:
      Text → TF-IDF vectorizer → [LR, LinearSVC, RF] → Soft/Hard vote

    Why each model:
      - LogisticRegression : fast, good baseline, outputs probabilities
      - LinearSVC          : strong for text, handles high-dim well
      - RandomForest       : captures non-linear patterns, reduces overfitting

    Returns:
        Trained pipeline, evaluation metrics dict
    """
    print("\n" + "="*60)
    print("TRAINING ENSEMBLE MODEL")
    print("="*60)

    class_weights = compute_weights(y_train)
    start = time.time()

    # ── TF-IDF Vectorizer ────────────────────────────────────────────────────
    print(f"\n[Ensemble] Building TF-IDF vectorizer...")
    print(f"  max_features : {CONFIG['tfidf_max_features']:,}")
    print(f"  ngram_range  : {CONFIG['tfidf_ngram_range']}")

    tfidf = TfidfVectorizer(
        max_features   = CONFIG["tfidf_max_features"],
        ngram_range    = CONFIG["tfidf_ngram_range"],
        sublinear_tf   = True,      # log normalization
        min_df         = 2,         # ignore very rare terms
        strip_accents  = "unicode",
        analyzer       = "word",
    )

    print("[Ensemble] Fitting TF-IDF on training data...")
    X_train_tfidf = tfidf.fit_transform(X_train)
    X_val_tfidf   = tfidf.transform(X_val)
    X_test_tfidf  = tfidf.transform(X_test)
    print(f"  Vocabulary size: {len(tfidf.vocabulary_):,}")

    # Save TF-IDF vectorizer
    joblib.dump(tfidf, CONFIG["tfidf_path"])
    print(f"  TF-IDF saved: {CONFIG['tfidf_path']}")

    # ── Individual classifiers ───────────────────────────────────────────────
    print("\n[Ensemble] Training Logistic Regression...")
    lr = LogisticRegression(
        max_iter     = 1000,
        C            = 1.0,
        class_weight = "balanced",
        solver       = "lbfgs",
        n_jobs       = -1,           # use all CPU cores
        random_state = CONFIG["random_seed"],
    )
    lr.fit(X_train_tfidf, y_train)
    lr_val_acc = accuracy_score(y_val, lr.predict(X_val_tfidf))
    print(f"  LR Val Accuracy: {lr_val_acc:.4f}")

    print("\n[Ensemble] Training LinearSVC...")
    svm = LinearSVC(
        max_iter     = 2000,
        C            = 1.0,
        class_weight = "balanced",
        random_state = CONFIG["random_seed"],
    )
    svm.fit(X_train_tfidf, y_train)
    svm_val_acc = accuracy_score(y_val, svm.predict(X_val_tfidf))
    print(f"  SVM Val Accuracy: {svm_val_acc:.4f}")

    print("\n[Ensemble] Training Random Forest...")
    rf = RandomForestClassifier(
        n_estimators = 200,
        max_depth    = 30,
        class_weight = "balanced",
        n_jobs       = -1,           # use all CPU cores
        random_state = CONFIG["random_seed"],
    )
    rf.fit(X_train_tfidf, y_train)
    rf_val_acc = accuracy_score(y_val, rf.predict(X_val_tfidf))
    print(f"  RF  Val Accuracy: {rf_val_acc:.4f}")

    # ── Voting Classifier ────────────────────────────────────────────────────
    # Note: LinearSVC doesn't support predict_proba, so we use hard voting
    print("\n[Ensemble] Building Voting Classifier (hard vote)...")
    voting_clf = VotingClassifier(
        estimators = [("lr", lr), ("svm", svm), ("rf", rf)],
        voting     = "hard",
        n_jobs     = -1,
    )
    voting_clf.fit(X_train_tfidf, y_train)

    # ── Evaluation ───────────────────────────────────────────────────────────
    print("\n[Ensemble] Evaluating on test set...")
    y_pred = voting_clf.predict(X_test_tfidf)

    acc = accuracy_score(y_test, y_pred)
    f1  = f1_score(y_test, y_pred, average="weighted")

    label_names = [str(le.inverse_transform([i])[0]) for i in sorted(np.unique(y_test))]
    report = classification_report(y_test, y_pred, target_names=label_names)

    elapsed = time.time() - start
    print(f"\n{'='*50}")
    print(f"ENSEMBLE RESULTS")
    print(f"{'='*50}")
    print(f"  Accuracy : {acc:.4f} ({acc*100:.2f}%)")
    print(f"  F1 Score : {f1:.4f}")
    print(f"  Time     : {elapsed/60:.1f} minutes")
    print(f"\nClassification Report:\n{report}")

    # Save voting classifier
    joblib.dump(voting_clf, CONFIG["ensemble_model_path"])
    print(f"\n[Ensemble] Model saved: {CONFIG['ensemble_model_path']}")

    metrics = {
        "model"    : "ensemble",
        "accuracy" : round(acc, 4),
        "f1_score" : round(f1, 4),
        "train_time_minutes": round(elapsed/60, 2),
        "lr_val_accuracy" : round(lr_val_acc, 4),
        "svm_val_accuracy": round(svm_val_acc, 4),
        "rf_val_accuracy" : round(rf_val_acc, 4),
    }
    return voting_clf, tfidf, metrics


# =============================================================================
# SECTION 3 — DISTILBERT FINE-TUNING (CPU-OPTIMIZED)
# =============================================================================

class CyberbullyingDataset(Dataset):
    """
    PyTorch Dataset for cyberbullying detection.
    Tokenizes text on the fly using DistilBERT tokenizer.
    """
    def __init__(self, texts, labels, tokenizer, max_length):
        self.texts      = texts
        self.labels     = labels
        self.tokenizer  = tokenizer
        self.max_length = max_length

    def __len__(self):
        return len(self.texts)

    def __getitem__(self, idx):
        text  = str(self.texts[idx])
        label = int(self.labels[idx])

        encoding = self.tokenizer(
            text,
            max_length      = self.max_length,
            padding         = "max_length",
            truncation      = True,
            return_tensors  = "pt",
        )
        return {
            "input_ids"     : encoding["input_ids"].squeeze(0),
            "attention_mask": encoding["attention_mask"].squeeze(0),
            "label"         : torch.tensor(label, dtype=torch.long),
        }


def train_distilbert(X_train, X_val, X_test, y_train, y_val, y_test, le):
    """
    Fine-tune DistilBERT for sequence classification.

    CPU optimizations applied:
      - Small sample (15K rows by default)
      - Small batch size (16)
      - Short max token length (128)
      - 3 epochs only
      - No mixed precision (not supported on CPU)
      - num_workers=0 (Windows CPU DataLoader)

    Returns:
        Evaluation metrics dict
    """
    print("\n" + "="*60)
    print("FINE-TUNING DISTILBERT (CPU MODE)")
    print("="*60)

    num_labels = len(np.unique(y_train))
    print(f"\n[DistilBERT] Number of classes: {num_labels}")
    print(f"[DistilBERT] Training samples : {len(X_train):,}")
    print(f"[DistilBERT] Val samples      : {len(X_val):,}")
    print(f"[DistilBERT] Max length       : {CONFIG['max_length']}")
    print(f"[DistilBERT] Batch size       : {CONFIG['batch_size']}")
    print(f"[DistilBERT] Epochs           : {CONFIG['epochs']}")
    print(f"[DistilBERT] Learning rate    : {CONFIG['learning_rate']}")

    # ── Load tokenizer and model ─────────────────────────────────────────────
    print(f"\n[DistilBERT] Loading tokenizer...")
    tokenizer = DistilBertTokenizerFast.from_pretrained(
        CONFIG["distilbert_model_name"]
    )

    print(f"[DistilBERT] Loading model...")
    model = DistilBertForSequenceClassification.from_pretrained(
        CONFIG["distilbert_model_name"],
        num_labels = num_labels,
    )
    model = model.to(DEVICE)

    total_params = sum(p.numel() for p in model.parameters())
    trainable    = sum(p.numel() for p in model.parameters() if p.requires_grad)
    print(f"[DistilBERT] Total parameters    : {total_params:,}")
    print(f"[DistilBERT] Trainable parameters: {trainable:,}")

    # ── Datasets and DataLoaders ─────────────────────────────────────────────
    train_dataset = CyberbullyingDataset(X_train, y_train, tokenizer, CONFIG["max_length"])
    val_dataset   = CyberbullyingDataset(X_val,   y_val,   tokenizer, CONFIG["max_length"])
    test_dataset  = CyberbullyingDataset(X_test,  y_test,  tokenizer, CONFIG["max_length"])

    # num_workers=0 on Windows — avoids multiprocessing issues
    train_loader = DataLoader(train_dataset, batch_size=CONFIG["batch_size"],
                              shuffle=True,  num_workers=0)
    val_loader   = DataLoader(val_dataset,   batch_size=CONFIG["batch_size"],
                              shuffle=False, num_workers=0)
    test_loader  = DataLoader(test_dataset,  batch_size=CONFIG["batch_size"],
                              shuffle=False, num_workers=0)

    # ── Optimizer and scheduler ──────────────────────────────────────────────
    optimizer = AdamW(model.parameters(), lr=CONFIG["learning_rate"],
                      weight_decay=0.01)

    total_steps  = len(train_loader) * CONFIG["epochs"]
    warmup_steps = int(total_steps * CONFIG["warmup_ratio"])

    scheduler = get_linear_schedule_with_warmup(
        optimizer,
        num_warmup_steps   = warmup_steps,
        num_training_steps = total_steps,
    )

    # ── Class weights for imbalanced data ────────────────────────────────────
    classes = np.unique(y_train)
    weights = compute_class_weight("balanced", classes=classes, y=y_train)
    class_weights_tensor = torch.tensor(weights, dtype=torch.float).to(DEVICE)

    # ── Training loop ────────────────────────────────────────────────────────
    print(f"\n[DistilBERT] Starting training...")
    print(f"[DistilBERT] Total steps: {total_steps} | Warmup: {warmup_steps}")

    best_val_f1 = 0.0
    training_history = []
    start = time.time()

    for epoch in range(CONFIG["epochs"]):
        epoch_start = time.time()
        model.train()
        total_loss = 0
        correct    = 0
        total      = 0

        for step, batch in enumerate(train_loader):
            input_ids      = batch["input_ids"].to(DEVICE)
            attention_mask = batch["attention_mask"].to(DEVICE)
            labels         = batch["label"].to(DEVICE)

            optimizer.zero_grad()

            outputs = model(
                input_ids      = input_ids,
                attention_mask = attention_mask,
                labels         = labels,
            )

            # Apply class weights manually to the loss
            loss_fn = torch.nn.CrossEntropyLoss(weight=class_weights_tensor)
            loss    = loss_fn(outputs.logits, labels)

            loss.backward()
            # Gradient clipping — prevents exploding gradients
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
            optimizer.step()
            scheduler.step()

            total_loss += loss.item()
            preds       = torch.argmax(outputs.logits, dim=1)
            correct    += (preds == labels).sum().item()
            total      += labels.size(0)

            # Progress update every 50 steps
            if (step + 1) % 50 == 0:
                elapsed_min = (time.time() - epoch_start) / 60
                steps_done  = step + 1
                steps_total = len(train_loader)
                pct         = steps_done / steps_total * 100
                avg_loss    = total_loss / steps_done
                print(f"  Epoch {epoch+1}/{CONFIG['epochs']} | "
                      f"Step {steps_done}/{steps_total} ({pct:.0f}%) | "
                      f"Loss: {avg_loss:.4f} | "
                      f"Elapsed: {elapsed_min:.1f}m")

        # ── Validation ───────────────────────────────────────────────────────
        model.eval()
        val_preds_all  = []
        val_labels_all = []

        with torch.no_grad():
            for batch in val_loader:
                input_ids      = batch["input_ids"].to(DEVICE)
                attention_mask = batch["attention_mask"].to(DEVICE)
                labels_b       = batch["label"].to(DEVICE)

                outputs = model(input_ids=input_ids,
                                attention_mask=attention_mask)
                preds   = torch.argmax(outputs.logits, dim=1)

                val_preds_all.extend(preds.cpu().numpy())
                val_labels_all.extend(labels_b.cpu().numpy())

        val_acc = accuracy_score(val_labels_all, val_preds_all)
        val_f1  = f1_score(val_labels_all, val_preds_all, average="weighted")
        epoch_time = (time.time() - epoch_start) / 60

        print(f"\n  ── Epoch {epoch+1} Summary ──────────────────────")
        print(f"  Train Loss : {total_loss/len(train_loader):.4f}")
        print(f"  Train Acc  : {correct/total:.4f}")
        print(f"  Val Acc    : {val_acc:.4f}")
        print(f"  Val F1     : {val_f1:.4f}")
        print(f"  Time       : {epoch_time:.1f} minutes")

        training_history.append({
            "epoch"     : epoch + 1,
            "train_loss": round(total_loss/len(train_loader), 4),
            "train_acc" : round(correct/total, 4),
            "val_acc"   : round(val_acc, 4),
            "val_f1"    : round(val_f1, 4),
        })

        # Save best model (highest val F1)
        if val_f1 > best_val_f1:
            best_val_f1 = val_f1
            model.save_pretrained(CONFIG["distilbert_path"])
            tokenizer.save_pretrained(CONFIG["distilbert_path"])
            print(f"  ✓ Best model saved (Val F1: {val_f1:.4f})")

    # ── Final test evaluation ─────────────────────────────────────────────────
    print(f"\n[DistilBERT] Loading best model for test evaluation...")
    model = DistilBertForSequenceClassification.from_pretrained(
        CONFIG["distilbert_path"]
    ).to(DEVICE)
    model.eval()

    test_preds_all  = []
    test_labels_all = []
    test_probs_all  = []

    with torch.no_grad():
        for batch in test_loader:
            input_ids      = batch["input_ids"].to(DEVICE)
            attention_mask = batch["attention_mask"].to(DEVICE)
            labels_b       = batch["label"]

            outputs = model(input_ids=input_ids,
                            attention_mask=attention_mask)

            probs = torch.softmax(outputs.logits, dim=1)
            preds = torch.argmax(outputs.logits, dim=1)

            test_preds_all.extend(preds.cpu().numpy())
            test_labels_all.extend(labels_b.numpy())
            test_probs_all.extend(probs.cpu().numpy())

    test_acc = accuracy_score(test_labels_all, test_preds_all)
    test_f1  = f1_score(test_labels_all, test_preds_all, average="weighted")
    total_time = (time.time() - start) / 60

    label_names_str = [str(le.inverse_transform([i])[0])
                       for i in sorted(np.unique(y_test))]
    report = classification_report(test_labels_all, test_preds_all,
                                   target_names=label_names_str)

    print(f"\n{'='*50}")
    print(f"DISTILBERT RESULTS")
    print(f"{'='*50}")
    print(f"  Test Accuracy : {test_acc:.4f} ({test_acc*100:.2f}%)")
    print(f"  Test F1 Score : {test_f1:.4f}")
    print(f"  Total Time    : {total_time:.1f} minutes")
    print(f"\nClassification Report:\n{report}")
    print(f"\nModel saved to: {CONFIG['distilbert_path']}/")

    metrics = {
        "model"              : "distilbert",
        "accuracy"           : round(test_acc, 4),
        "f1_score"           : round(test_f1, 4),
        "best_val_f1"        : round(best_val_f1, 4),
        "train_time_minutes" : round(total_time, 2),
        "training_history"   : training_history,
        "sample_size"        : len(X_train) + len(X_val) + len(X_test),
    }
    return metrics


# =============================================================================
# SECTION 4 — SAVE TRAINING REPORT
# =============================================================================

def save_report(all_metrics: list):
    """
    Save a JSON report of all training results.
    Used by the admin dashboard to display model performance.
    """
    report = {
        "trained_at"   : time.strftime("%Y-%m-%d %H:%M:%S"),
        "device"       : str(DEVICE),
        "models"       : all_metrics,
    }
    with open(CONFIG["training_report_path"], "w") as f:
        json.dump(report, f, indent=2)
    print(f"\n[Report] Training report saved: {CONFIG['training_report_path']}")


# =============================================================================
# SECTION 5 — QUICK SMOKE TEST
# =============================================================================

def smoke_test():
    """
    Quick test with 500 rows to confirm everything runs end-to-end.
    Run this first to catch any errors before the full training run.
    """
    print("\n" + "="*60)
    print("SMOKE TEST (500 rows)")
    print("="*60)

    X_train, X_val, X_test, y_train, y_val, y_test, le = load_data(sample_size=500)

    # Test ensemble
    print("\n--- Testing Ensemble ---")
    _, _, em = train_ensemble(X_train, X_val, X_test, y_train, y_val, y_test, le)
    print(f"Ensemble OK. Accuracy: {em['accuracy']}")

    # Test DistilBERT for 1 step only
    print("\n--- Testing DistilBERT (1 step) ---")
    old_epochs = CONFIG["epochs"]
    CONFIG["epochs"] = 1
    dm = train_distilbert(X_train, X_val, X_test, y_train, y_val, y_test, le)
    CONFIG["epochs"] = old_epochs
    print(f"DistilBERT OK. Accuracy: {dm['accuracy']}")

    print("\n✓ Smoke test passed. Ready for full training.")


# =============================================================================
# SECTION 6 — MAIN ENTRY POINT
# =============================================================================

def main():
    parser = argparse.ArgumentParser(
        description="Train cyberbullying detection models"
    )
    parser.add_argument(
        "--mode",
        choices=["both", "ensemble", "distilbert", "test"],
        default="both",
        help="Training mode (default: both)"
    )
    args = parser.parse_args()

    print("\n" + "="*60)
    print("AI-POWERED CYBERBULLYING DETECTION — TRAINING")
    print("="*60)
    print(f"Mode   : {args.mode}")
    print(f"Device : {DEVICE}")

    all_metrics = []

    if args.mode == "test":
        smoke_test()
        return

    if args.mode in ("both", "ensemble"):
        # Ensemble uses full dataset — fast enough on CPU
        X_train, X_val, X_test, y_train, y_val, y_test, le = load_data()
        _, _, em = train_ensemble(X_train, X_val, X_test, y_train, y_val, y_test, le)
        all_metrics.append(em)

    if args.mode in ("both", "distilbert"):
        # DistilBERT uses a sample on CPU
        sample = CONFIG["distilbert_sample"]
        X_train, X_val, X_test, y_train, y_val, y_test, le = load_data(
            sample_size=sample
        )
        dm = train_distilbert(X_train, X_val, X_test, y_train, y_val, y_test, le)
        all_metrics.append(dm)

    if all_metrics:
        save_report(all_metrics)

    print("\n" + "="*60)
    print("TRAINING COMPLETE")
    print("="*60)
    for m in all_metrics:
        print(f"  {m['model']:15s} | Accuracy: {m['accuracy']:.4f} "
              f"| F1: {m['f1_score']:.4f} "
              f"| Time: {m['train_time_minutes']:.1f} min")

    print(f"\nModels saved in: {MODELS_DIR}/")
    print("Next step: python ml/src/predict.py")


if __name__ == "__main__":
    main()


# =============================================================================
# GOOGLE COLAB INSTRUCTIONS (for full DistilBERT training with GPU)
# =============================================================================
"""
TO TRAIN ON GOOGLE COLAB (FREE GPU — recommended for best accuracy):

1. Go to https://colab.research.google.com
2. Runtime → Change runtime type → T4 GPU
3. Upload your english_combined.csv to Colab:
   from google.colab import files
   files.upload()   # upload ml/data/processed/english_combined.csv

4. Install dependencies:
   !pip install transformers torch scikit-learn pandas joblib

5. Copy this entire train.py file to a Colab cell

6. Change CONFIG settings for GPU:
   CONFIG["distilbert_sample"] = None    # use full 221K dataset
   CONFIG["batch_size"]        = 32      # larger batch on GPU
   CONFIG["epochs"]            = 5       # more epochs on GPU

7. Run main() — expect ~45 minutes on T4 GPU for full dataset

8. Download the saved model:
   from google.colab import files
   import shutil
   shutil.make_archive('distilbert_model', 'zip', 'ml/models/distilbert_cyberbullying')
   files.download('distilbert_model.zip')

9. Extract to: ml/models/distilbert_cyberbullying/
   The backend will use it automatically.
"""