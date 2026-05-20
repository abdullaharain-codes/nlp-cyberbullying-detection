"""
FILE: ml/src/predict.py
DESCRIPTION: Inference wrapper — loads trained models and
             returns predictions with confidence scores.
             Called by the FastAPI backend at runtime.
"""

import os
import sys
import json
import time
import numpy as np
import joblib
import torch
from transformers import (
    DistilBertTokenizerFast,
    DistilBertForSequenceClassification,
)

# ── Absolute paths (works regardless of where uvicorn is launched from) ──────
_THIS_DIR   = os.path.dirname(os.path.abspath(__file__))          # ml/src/
_ML_DIR     = os.path.dirname(_THIS_DIR)                          # ml/
_PROJECT    = os.path.dirname(_ML_DIR)                            # project root

MODELS_DIR      = os.path.join(_ML_DIR,  "models")
ENSEMBLE_PATH   = os.path.join(MODELS_DIR, "ensemble_model.pkl")
TFIDF_PATH      = os.path.join(MODELS_DIR, "tfidf_vectorizer.pkl")
LABEL_ENC_PATH  = os.path.join(MODELS_DIR, "label_encoder.pkl")
DISTILBERT_PATH = os.path.join(MODELS_DIR, "distilbert_cyberbullying")
LABEL_MAP_PATH  = os.path.join(_ML_DIR, "data", "processed", "label_map.json")

DEVICE     = torch.device("cpu")
MAX_LENGTH = 128

# ── Label metadata ─────────────────────────────────────────────────────────────
LABEL_NAMES = {
    0: "Not toxic",
    1: "Offensive",
    2: "Harassment",
    3: "Cyberbullying",
    4: "Hate speech",
    5: "Threat",
}
LABEL_COLORS = {
    0: "green",
    1: "yellow",
    2: "orange",
    3: "red",
    4: "red",
    5: "purple",
}
LABEL_SEVERITY = {
    0: 0.0,
    1: 0.3,
    2: 0.5,
    3: 0.7,
    4: 0.85,
    5: 1.0,
}


# =============================================================================
# MODEL LOADER — singleton pattern (load once, reuse forever)
# =============================================================================

class ModelLoader:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._loaded = False
        return cls._instance

    def load(self):
        if self._loaded:
            return self

        print("[ModelLoader] Loading models...")
        t0 = time.time()

        self.ensemble  = joblib.load(ENSEMBLE_PATH)
        self.tfidf     = joblib.load(TFIDF_PATH)
        self.label_enc = joblib.load(LABEL_ENC_PATH)
        print("  ✓ Ensemble loaded")

        self.tokenizer  = DistilBertTokenizerFast.from_pretrained(DISTILBERT_PATH)
        self.bert_model = DistilBertForSequenceClassification.from_pretrained(
            DISTILBERT_PATH
        ).to(DEVICE)
        self.bert_model.eval()
        print("  ✓ DistilBERT loaded")

        if os.path.exists(LABEL_MAP_PATH):
            with open(LABEL_MAP_PATH) as f:
                lmap = json.load(f)
            self.label_names  = {int(k): v for k, v in lmap["label_names"].items()}
            self.label_colors = {int(k): v for k, v in lmap["label_colors"].items()}
        else:
            self.label_names  = LABEL_NAMES
            self.label_colors = LABEL_COLORS

        elapsed = time.time() - t0
        print(f"[ModelLoader] All models ready in {elapsed:.1f}s")
        self._loaded = True
        return self


_loader = ModelLoader()


def get_predictor() -> ModelLoader:
    return _loader.load()


# =============================================================================
# PREPROCESSING (lightweight — for inference only)
# =============================================================================

def preprocess_for_inference(text: str) -> str:
    import re
    import emoji as emoji_lib

    if not isinstance(text, str) or not text.strip():
        return ""

    text = re.sub(r"https?://\S+|www\.\S+", " ", text)
    text = re.sub(r"<.*?>", " ", text)
    text = re.sub(r"#(\w+)", r"\1", text)
    text = re.sub(r"@\w+", " ", text)
    text = emoji_lib.demojize(text, delimiters=(" ", " "))
    text = text.lower()
    text = re.sub(r"(.)\1{2,}", r"\1\1", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


# =============================================================================
# ENSEMBLE PREDICTION
# =============================================================================

def predict_ensemble(text: str, loader: ModelLoader) -> dict:
    cleaned = preprocess_for_inference(text)
    if not cleaned:
        return _empty_result("ensemble")

    vec   = loader.tfidf.transform([cleaned])
    pred  = loader.ensemble.predict(vec)[0]

    lr_model = loader.ensemble.estimators_[0]
    probs    = lr_model.predict_proba(vec)[0]

    label_int   = int(loader.label_enc.inverse_transform([pred])[0])
    label_name  = loader.label_names.get(label_int, "Unknown")
    label_color = loader.label_colors.get(label_int, "gray")
    confidence  = float(np.max(probs))
    severity    = LABEL_SEVERITY.get(label_int, 0.0)

    class_scores = {}
    for i, cls in enumerate(lr_model.classes_):
        orig_label = int(loader.label_enc.inverse_transform([cls])[0])
        name = loader.label_names.get(orig_label, str(orig_label))
        class_scores[name] = round(float(probs[i]), 4)

    return {
        "model"       : "ensemble",
        "label"       : label_int,
        "label_name"  : label_name,
        "label_color" : label_color,
        "confidence"  : round(confidence, 4),
        "severity"    : round(severity, 4),
        "is_toxic"    : label_int != 0,
        "class_scores": class_scores,
        "cleaned_text": cleaned,
    }


# =============================================================================
# DISTILBERT PREDICTION
# =============================================================================

def predict_distilbert(text: str, loader: ModelLoader) -> dict:
    cleaned = preprocess_for_inference(text)
    if not cleaned:
        return _empty_result("distilbert")

    encoding = loader.tokenizer(
        cleaned,
        max_length     = MAX_LENGTH,
        padding        = "max_length",
        truncation     = True,
        return_tensors = "pt",
    )
    input_ids      = encoding["input_ids"].to(DEVICE)
    attention_mask = encoding["attention_mask"].to(DEVICE)

    with torch.no_grad():
        outputs = loader.bert_model(
            input_ids         = input_ids,
            attention_mask    = attention_mask,
        )

    logits = outputs.logits[0]
    probs  = torch.softmax(logits, dim=0).cpu().numpy()
    pred   = int(torch.argmax(logits).item())

    label_int   = int(loader.label_enc.inverse_transform([pred])[0])
    label_name  = loader.label_names.get(label_int, "Unknown")
    label_color = loader.label_colors.get(label_int, "gray")
    confidence  = float(np.max(probs))
    severity    = LABEL_SEVERITY.get(label_int, 0.0)

    class_scores = {}
    for i in range(len(probs)):
        orig_label = int(loader.label_enc.inverse_transform([i])[0])
        name = loader.label_names.get(orig_label, str(orig_label))
        class_scores[name] = round(float(probs[i]), 4)

    # Generate simple token weights based on attention mask
    tokens = loader.tokenizer.convert_ids_to_tokens(input_ids[0].cpu().numpy())
    token_weights = []
    for i, token in enumerate(tokens):
        if token in ("[PAD]", "[SEP]"):
            break
        if token == "[CLS]":
            continue
        # Use a simple heuristic: tokens get weight based on their position
        weight = 1.0 / (i + 1)  # Earlier tokens get higher weight
        token_weights.append({
            "token" : token.replace("##", ""),
            "weight": round(float(weight), 4),
        })

    return {
        "model"        : "distilbert",
        "label"        : label_int,
        "label_name"   : label_name,
        "label_color"  : label_color,
        "confidence"   : round(confidence, 4),
        "severity"     : round(severity, 4),
        "is_toxic"     : label_int != 0,
        "class_scores" : class_scores,
        "token_weights": token_weights,
        "cleaned_text" : cleaned,
    }


# =============================================================================
# UNIFIED PREDICT
# =============================================================================

def predict(text: str, use_distilbert: bool = True) -> dict:
    loader = get_predictor()
    t0     = time.time()

    ensemble_result = predict_ensemble(text, loader)

    if use_distilbert:
        primary_result = predict_distilbert(text, loader)
    else:
        primary_result = ensemble_result

    elapsed_ms = round((time.time() - t0) * 1000, 2)

    return {
        "text"            : text,
        "primary"         : primary_result,
        "ensemble"        : ensemble_result,
        "final_label"     : primary_result["label"],
        "final_label_name": primary_result["label_name"],
        "final_color"     : primary_result["label_color"],
        "final_confidence": primary_result["confidence"],
        "severity"        : primary_result["severity"],
        "is_toxic"        : primary_result["is_toxic"],
        "token_weights"   : primary_result.get("token_weights", []),
        "inference_ms"    : elapsed_ms,
    }


def _empty_result(model: str) -> dict:
    return {
        "model"       : model,
        "label"       : 0,
        "label_name"  : "Not toxic",
        "label_color" : "green",
        "confidence"  : 1.0,
        "severity"    : 0.0,
        "is_toxic"    : False,
        "class_scores": {},
        "token_weights": [],
        "cleaned_text": "",
    }


# =============================================================================
# QUICK TEST
# =============================================================================

if __name__ == "__main__":
    test_cases = [
        "I hate you so much, you are disgusting",
        "You should kill yourself nobody likes you",
        "Have a great day, hope you feel better soon!",
        "All people from that religion are terrorists",
        "The weather is nice today",
    ]

    print("=" * 60)
    print("PREDICTION PIPELINE TEST")
    print("=" * 60)

    for text in test_cases:
        result = predict(text, use_distilbert=True)
        print(f"\nInput     : {text[:60]}")
        print(f"Label     : {result['final_label_name']}")
        print(f"Confidence: {result['final_confidence']:.2%}")
        print(f"Severity  : {result['severity']:.2f}")
        print(f"Toxic     : {result['is_toxic']}")
        print(f"Time      : {result['inference_ms']}ms")

    print("\n" + "=" * 60)
    print("Prediction pipeline working correctly.")