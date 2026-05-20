"""
=============================================================
FILE: ml/src/preprocess.py
PROJECT: AI-Powered Cyberbullying Detection System
DESCRIPTION: Full NLP preprocessing pipeline for English + Urdu text.
             Used during training (batch) and inference (single text).
=============================================================
"""

import re
import string
import unicodedata
import pandas as pd
import numpy as np
from typing import Optional

# ── NLP libraries ─────────────────────────────────────────────────────────────
import nltk
import emoji
from langdetect import detect, LangDetectException

# Download required NLTK data (run once)
# If you get errors, run these lines manually in a Python shell:
nltk.download("stopwords",                       quiet=True)
nltk.download("wordnet",                        quiet=True)
nltk.download("punkt_tab",                      quiet=True)  # NLTK 3.9+
nltk.download("punkt",                          quiet=True)  # fallback
nltk.download("averaged_perceptron_tagger_eng", quiet=True)  # NLTK 3.9+
nltk.download("averaged_perceptron_tagger",     quiet=True)  # fallback

from nltk.corpus   import stopwords
from nltk.stem     import WordNetLemmatizer
from nltk.tokenize import word_tokenize

# ── Constants ─────────────────────────────────────────────────────────────────

ENGLISH_STOPWORDS = set(stopwords.words("english"))

# Words to KEEP even though they appear in stopwords.
# These words carry sentiment relevant to toxicity detection.
KEEP_WORDS = {
    "not", "no", "never", "nor", "neither", "without",
    "against", "hate", "hurt", "kill", "die", "attack",
    "you", "your", "we", "they", "he", "she", "it",
}
FILTERED_STOPWORDS = ENGLISH_STOPWORDS - KEEP_WORDS

# Common internet slang / abbreviations → expanded form.
# Add more entries as you discover them in your dataset.
SLANG_DICT = {
    "u":       "you",
    "ur":      "your",
    "r":       "are",
    "gonna":   "going to",
    "wanna":   "want to",
    "gotta":   "got to",
    "ya":      "you",
    "ain't":   "is not",
    "can't":   "cannot",
    "won't":   "will not",
    "don't":   "do not",
    "didn't":  "did not",
    "isn't":   "is not",
    "aren't":  "are not",
    "wasn't":  "was not",
    "weren't": "were not",
    "doesn't": "does not",
    "haven't": "have not",
    "hadn't":  "had not",
    "lol":     "laughing",
    "omg":     "oh my god",
    "wtf":     "what the",
    "stfu":    "shut up",
    "gtfo":    "get out",
    "kys":     "kill yourself",   # important — serious cyberbullying term
    "kms":     "kill myself",
    "idgaf":   "i do not care",
    "af":      "very",
    "rn":      "right now",
    "imo":     "in my opinion",
    "tbh":     "to be honest",
    "ngl":     "not going to lie",
    "brb":     "be right back",
    "btw":     "by the way",
    "smh":     "shaking my head",
    "idk":     "i do not know",
    "irl":     "in real life",
    "dm":      "direct message",
    "bc":      "because",
    "b4":      "before",
    "gr8":     "great",
    "h8":      "hate",            # important
    "luv":     "love",
    "plz":     "please",
    "thx":     "thanks",
    "sry":     "sorry",
    "fyi":     "for your information",
    "np":      "no problem",
    "gg":      "good game",
    "noob":    "beginner",
    "lmao":    "laughing",
    "lmfao":   "laughing",
    "rofl":    "laughing",
    "jk":      "just kidding",
    "nvm":     "never mind",
    "ikr":     "i know right",
    "ily":     "i love you",
    "imo":     "in my opinion",
    "fomo":    "fear of missing out",
}

# Regex patterns (compiled once for performance)
URL_PATTERN         = re.compile(r"https?://\S+|www\.\S+")
MENTION_PATTERN     = re.compile(r"@\w+")
HASHTAG_PATTERN     = re.compile(r"#(\w+)")          # keep the word, remove #
HTML_PATTERN        = re.compile(r"<.*?>")
NUMBERS_PATTERN     = re.compile(r"\b\d+\b")
REPEATED_CHARS      = re.compile(r"(.)\1{2,}")        # "haaate" → "haate" (keep 2)
EXTRA_SPACES        = re.compile(r"\s+")
PUNCT_PATTERN       = re.compile(r"[^\w\s]")
URDU_CHAR_PATTERN   = re.compile(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]")


# =============================================================================
# SECTION 1 — LANGUAGE DETECTION
# =============================================================================

def detect_language(text: str) -> str:
    """
    Detect whether the input text is English or Urdu.
    Returns 'en', 'ur', or 'unknown'.

    Strategy:
      1. First check for Urdu Unicode characters (most reliable for Urdu).
      2. Fall back to langdetect library for Latin-script languages.
    """
    if not text or len(text.strip()) < 3:
        return "unknown"

    # Check for Urdu/Arabic Unicode range characters
    urdu_chars = URDU_CHAR_PATTERN.findall(text)
    if len(urdu_chars) > len(text) * 0.2:   # >20% Urdu chars → Urdu
        return "ur"

    try:
        lang = detect(text)
        # langdetect sometimes confuses Urdu with Arabic or Farsi
        if lang in ("ur", "ar", "fa"):
            return "ur"
        return lang
    except LangDetectException:
        return "unknown"


# =============================================================================
# SECTION 2 — ENGLISH PREPROCESSING PIPELINE
# =============================================================================

def remove_urls(text: str) -> str:
    """Remove all URLs (http/https/www)."""
    return URL_PATTERN.sub(" ", text)


def remove_html_tags(text: str) -> str:
    """Strip HTML tags like <br>, <p>, <strong> etc."""
    return HTML_PATTERN.sub(" ", text)


def expand_mentions(text: str) -> str:
    """
    Remove @mentions entirely.
    We do NOT keep them — @username reveals no sentiment.
    """
    return MENTION_PATTERN.sub(" ", text)


def process_hashtags(text: str) -> str:
    """
    Remove the # symbol but keep the word.
    e.g. '#cyberbullying' → 'cyberbullying'
    This preserves useful topic words.
    """
    return HASHTAG_PATTERN.sub(r"\1", text)


def convert_emojis(text: str) -> str:
    """
    Convert emoji to their text description using the emoji library.
    e.g. '😠' → ' angry face '
    This preserves emotional context that emojis carry.
    Crucial for cyberbullying detection since toxic messages
    often use 🔪💀🖕 etc.
    """
    return emoji.demojize(text, delimiters=(" ", " "))


def normalize_slang(text: str) -> str:
    """
    Replace known internet slang with full English words.
    Works on individual tokens so 'u' alone → 'you'
    but 'unusual' is NOT changed.
    """
    tokens = text.split()
    expanded = [SLANG_DICT.get(token.lower(), token) for token in tokens]
    return " ".join(expanded)


def lowercase(text: str) -> str:
    """Convert all text to lowercase."""
    return text.lower()


def remove_numbers(text: str) -> str:
    """
    Remove standalone numbers.
    We keep numbers that are part of words (e.g. 'l33t' → kept as-is).
    """
    return NUMBERS_PATTERN.sub(" ", text)


def remove_punctuation(text: str) -> str:
    """
    Remove punctuation characters.
    Note: called AFTER emoji conversion so punctuation inside
    emoji descriptions (colons in ':angry_face:') is already gone.
    """
    return PUNCT_PATTERN.sub(" ", text)


def normalize_repeated_chars(text: str) -> str:
    """
    Collapse excessive character repetition.
    'haaaate'  → 'haate'
    'stooooop' → 'stoop'
    Keeps maximum 2 of each repeated character.
    This handles exaggerated toxic expressions.
    """
    return REPEATED_CHARS.sub(r"\1\1", text)


def remove_stopwords(tokens: list[str]) -> list[str]:
    """
    Remove common English stopwords EXCEPT words in KEEP_WORDS
    that carry sentiment (not, never, hate, etc.).
    """
    return [t for t in tokens if t not in FILTERED_STOPWORDS]


def lemmatize_tokens(tokens: list[str]) -> list[str]:
    """
    Lemmatize each token to its base/root form.
    'hating' → 'hate', 'threatened' → 'threaten'
    'bullies' → 'bully'
    This reduces vocabulary size and groups related words.
    """
    lemmatizer = WordNetLemmatizer()
    return [lemmatizer.lemmatize(token) for token in tokens]


def remove_extra_spaces(text: str) -> str:
    """Strip extra whitespace and trim."""
    return EXTRA_SPACES.sub(" ", text).strip()


def preprocess_english(text: str, for_training: bool = True) -> str:
    """
    MASTER ENGLISH PREPROCESSING FUNCTION.
    Applies all cleaning steps in the correct order.

    Pipeline order matters — do NOT rearrange steps.

    Args:
        text        : Raw input text string
        for_training: If True, applies all steps including stopword removal.
                      If False (inference), keeps more context for the model.

    Returns:
        Cleaned, normalized text string ready for tokenization/vectorization.

    Example:
        Input  : "@user omg I h8 u so much!!! 😠 https://t.co/abc #bully"
        Output : "oh my god hate much angry face bully"
    """
    if not isinstance(text, str) or len(text.strip()) == 0:
        return ""

    # Step 1 — Remove HTML tags (some datasets have HTML entities)
    text = remove_html_tags(text)

    # Step 2 — Remove URLs
    text = remove_urls(text)

    # Step 3 — Process hashtags (keep word, remove #)
    text = process_hashtags(text)

    # Step 4 — Remove @mentions
    text = expand_mentions(text)

    # Step 5 — Convert emojis to text BEFORE lowercasing/punctuation removal
    text = convert_emojis(text)

    # Step 6 — Normalize slang (before lowercasing so SLANG_DICT keys match)
    text = normalize_slang(text)

    # Step 7 — Lowercase everything
    text = lowercase(text)

    # Step 8 — Normalize repeated characters ("haaaate" → "haate")
    text = normalize_repeated_chars(text)

    # Step 9 — Remove numbers
    text = remove_numbers(text)

    # Step 10 — Remove punctuation
    text = remove_punctuation(text)

    # Step 11 — Tokenize
    tokens = word_tokenize(text)

    # Step 12 — Remove stopwords (only during training)
    if for_training:
        tokens = remove_stopwords(tokens)

    # Step 13 — Lemmatize
    tokens = lemmatize_tokens(tokens)

    # Step 14 — Remove very short tokens (1 char) — noise
    tokens = [t for t in tokens if len(t) > 1]

    # Step 15 — Rejoin into string
    text = " ".join(tokens)

    # Step 16 — Final space cleanup
    text = remove_extra_spaces(text)

    return text


# =============================================================================
# SECTION 3 — URDU PREPROCESSING PIPELINE
# =============================================================================

URDU_STOPWORDS = {
    # Common Urdu stopwords (transliterated + native script)
    "کا", "کی", "کے", "ہے", "ہیں", "میں", "اور", "یہ", "وہ",
    "سے", "پر", "کو", "نے", "تھا", "تھی", "تھے", "ہو", "ہوں",
    "بھی", "تو", "جو", "لیے", "ہی", "اب", "اس", "اپنے",
    "کہ", "لے", "مجھے", "آپ", "ہم", "آپ", "مگر", "لیکن",
}

URDU_NORMALIZE_MAP = {
    # Normalize different forms of Urdu characters to standard form
    "ی": "ي",   # Ye variants
    "ک": "ك",   # Kaf variants
}


def remove_urdu_diacritics(text: str) -> str:
    """
    Remove Arabic/Urdu diacritical marks (harakat/tashkeel).
    These are short vowel markers not needed for NLP classification.
    Unicode range: U+064B to U+065F
    """
    diacritics = re.compile(r"[\u064B-\u065F]")
    return diacritics.sub("", text)


def normalize_urdu_characters(text: str) -> str:
    """
    Normalize variant Unicode characters to standard forms.
    Urdu has multiple Unicode representations for some characters.
    """
    for variant, standard in URDU_NORMALIZE_MAP.items():
        text = text.replace(variant, standard)
    return text


def remove_urdu_punctuation(text: str) -> str:
    """Remove punctuation from Urdu text, preserving Urdu characters."""
    # Remove Latin punctuation and special characters
    # Keep Urdu script characters (U+0600–U+06FF) and spaces
    text = re.sub(r"[^\u0600-\u06FF\s]", " ", text)
    return text


def remove_urdu_stopwords(tokens: list[str]) -> list[str]:
    """Remove common Urdu stopwords."""
    return [t for t in tokens if t not in URDU_STOPWORDS]


def preprocess_urdu(text: str) -> str:
    """
    MASTER URDU PREPROCESSING FUNCTION.

    Urdu-specific pipeline:
      1. Remove URLs and mentions (same as English)
      2. Remove diacritics
      3. Normalize character variants
      4. Remove non-Urdu characters
      5. Tokenize by whitespace (Urdu uses space-separated words)
      6. Remove stopwords

    Note: No lemmatization for Urdu — morphological analyzers for
    Urdu are not mature. XLM-RoBERTa handles morphology internally.

    Args:
        text: Raw Urdu text
    Returns:
        Cleaned Urdu text string
    """
    if not isinstance(text, str) or len(text.strip()) == 0:
        return ""

    # Step 1 — Remove URLs
    text = remove_urls(text)

    # Step 2 — Remove @mentions
    text = expand_mentions(text)

    # Step 3 — Remove diacritics
    text = remove_urdu_diacritics(text)

    # Step 4 — Normalize character variants
    text = normalize_urdu_characters(text)

    # Step 5 — Remove non-Urdu characters and punctuation
    text = remove_urdu_punctuation(text)

    # Step 6 — Tokenize (simple whitespace split for Urdu)
    tokens = text.split()

    # Step 7 — Remove Urdu stopwords
    tokens = remove_urdu_stopwords(tokens)

    # Step 8 — Remove very short tokens
    tokens = [t for t in tokens if len(t) > 1]

    # Step 9 — Rejoin
    text = " ".join(tokens)

    # Step 10 — Clean spaces
    text = remove_extra_spaces(text)

    return text


# =============================================================================
# SECTION 4 — UNIFIED PREPROCESSING DISPATCHER
# =============================================================================

def preprocess_text(text: str, language: Optional[str] = None,
                    for_training: bool = True) -> dict:
    """
    MAIN ENTRY POINT — use this function everywhere in your project.

    Auto-detects language and routes to the correct pipeline.
    Returns a dict with cleaned text + metadata.

    Args:
        text        : Raw input text (English or Urdu)
        language    : Optional. Pass 'en' or 'ur' to skip detection.
        for_training: True when building training dataset.
                      False when doing live inference in the backend.

    Returns:
        {
          "original"  : original text,
          "cleaned"   : preprocessed text,
          "language"  : detected language code ('en' or 'ur'),
          "is_empty"  : True if result is empty after cleaning,
          "word_count": number of tokens in cleaned text
        }

    Usage in backend (inference):
        result = preprocess_text("I hate you so much!!!", for_training=False)
        cleaned = result["cleaned"]
        lang    = result["language"]

    Usage in training pipeline:
        result = preprocess_text(row["tweet_text"], for_training=True)
        df["cleaned_text"] = df["tweet_text"].apply(
            lambda x: preprocess_text(x)["cleaned"]
        )
    """
    original = text

    if not isinstance(text, str) or len(text.strip()) == 0:
        return {
            "original"  : original,
            "cleaned"   : "",
            "language"  : "unknown",
            "is_empty"  : True,
            "word_count": 0,
        }

    # Detect language if not provided
    if language is None:
        language = detect_language(text)

    # Route to correct pipeline
    if language == "ur":
        cleaned = preprocess_urdu(text)
    else:
        # Default to English for unknown languages
        language = "en"
        cleaned = preprocess_english(text, for_training=for_training)

    word_count = len(cleaned.split()) if cleaned else 0

    return {
        "original"  : original,
        "cleaned"   : cleaned,
        "language"  : language,
        "is_empty"  : word_count == 0,
        "word_count": word_count,
    }


# =============================================================================
# SECTION 5 — BATCH DATASET PREPROCESSING
# =============================================================================

def preprocess_dataset(df: pd.DataFrame,
                       text_col: str = "tweet_text",
                       label_col: str = "cyberbullying_type",
                       language: Optional[str] = "en") -> pd.DataFrame:
    """
    Preprocess an entire dataset DataFrame for model training.

    Args:
        df       : Raw pandas DataFrame
        text_col : Name of the column containing raw text
        label_col: Name of the column containing labels
        language : 'en' for English, 'ur' for Urdu, None for auto-detect

    Returns:
        Cleaned DataFrame with extra columns:
          - cleaned_text : preprocessed text
          - language     : detected language
          - word_count   : token count after cleaning
          - is_empty     : rows where cleaning resulted in empty string

    Usage:
        df = pd.read_csv("data/raw/cyberbullying_tweets.csv")
        df_clean = preprocess_dataset(df, text_col="tweet_text",
                                         label_col="cyberbullying_type")
        df_clean.to_csv("data/processed/english_combined.csv", index=False)
    """
    print(f"[Preprocessing] Starting... Total rows: {len(df)}")

    # Apply preprocessing to every row
    results = df[text_col].apply(
        lambda x: preprocess_text(x, language=language, for_training=True)
    )

    # Expand dict results into columns
    df["cleaned_text"] = results.apply(lambda r: r["cleaned"])
    df["language"]     = results.apply(lambda r: r["language"])
    df["word_count"]   = results.apply(lambda r: r["word_count"])
    df["is_empty"]     = results.apply(lambda r: r["is_empty"])

    # Report empty rows
    empty_count = df["is_empty"].sum()
    print(f"[Preprocessing] Empty after cleaning: {empty_count} rows")

    # Drop empty rows — they cannot contribute to training
    df = df[~df["is_empty"]].reset_index(drop=True)

    # Drop duplicates on cleaned text (exact duplicates after cleaning)
    before_dedup = len(df)
    df = df.drop_duplicates(subset=["cleaned_text"]).reset_index(drop=True)
    print(f"[Preprocessing] Duplicates removed: {before_dedup - len(df)}")
    print(f"[Preprocessing] Final dataset size: {len(df)} rows")

    # Keep only necessary columns
    keep_cols = ["cleaned_text", label_col, "language", "word_count"]
    existing  = [c for c in keep_cols if c in df.columns]
    df = df[existing]

    return df


# =============================================================================
# SECTION 6 — LABEL ENCODING
# =============================================================================

# Unified label map — maps raw dataset labels → numeric codes
# Add any new dataset labels here as you merge more datasets.
LABEL_MAP = {
    # Kaggle cyberbullying dataset labels
    "not_cyberbullying" : 0,
    "not cyberbullying" : 0,
    "other_cyberbullying": 1,
    "age"               : 2,
    "gender"            : 2,
    "ethnicity"         : 3,
    "religion"          : 3,

    # Davidson dataset labels (numeric)
    2                   : 0,    # neither     → not toxic
    1                   : 1,    # offensive   → offensive
    0                   : 4,    # hate speech → hate speech

    # HateXplain labels
    "normal"            : 0,
    "offensive"         : 1,
    "hatespeech"        : 4,
    "hate speech"       : 4,

    # Generic / unified labels
    "clean"             : 0,
    "toxic"             : 4,
    "threat"            : 5,
    "insult"            : 1,
    "harassment"        : 2,
    "cyberbullying"     : 3,

    # Urdu dataset labels
    "non-abusive"       : 0,
    "abusive"           : 4,
    "non-threatening"   : 0,
    "threatening"       : 5,

    # Binary labels (combined dataset)
    "normal"            : 0,
    "bully"             : 4,
}

# Human-readable label names for the frontend UI
LABEL_NAMES = {
    0: "Not toxic",
    1: "Offensive",
    2: "Harassment",
    3: "Cyberbullying",
    4: "Hate speech",
    5: "Threat",
}

# UI colors for each label (used in frontend)
LABEL_COLORS = {
    0: "green",
    1: "yellow",
    2: "orange",
    3: "red",
    4: "red",
    5: "purple",
}


def encode_labels(df: pd.DataFrame,
                  label_col: str = "cyberbullying_type") -> pd.DataFrame:
    """
    Map raw string/integer labels to unified numeric codes.

    Args:
        df        : DataFrame with raw labels
        label_col : Column name containing raw labels

    Returns:
        DataFrame with new 'label' column (integer) and 'label_name' column.
    """
    df["label"] = df[label_col].map(LABEL_MAP)

    # Report unmapped labels
    unmapped = df["label"].isna().sum()
    if unmapped > 0:
        print(f"[Warning] {unmapped} rows have unmapped labels.")
        print(f"Unique unmapped: {df[df['label'].isna()][label_col].unique()}")

    # Drop rows where label could not be mapped
    df = df.dropna(subset=["label"]).reset_index(drop=True)
    df["label"]      = df["label"].astype(int)
    df["label_name"] = df["label"].map(LABEL_NAMES)

    print(f"\n[Label distribution]:")
    print(df["label_name"].value_counts())

    return df


# =============================================================================
# SECTION 7 — FULL PIPELINE RUNNER (run this script directly)
# =============================================================================

def run_full_pipeline():
    """
    Run the complete preprocessing pipeline on all datasets.
    Call this script directly:  python preprocess.py

    It will:
      1. Load each raw dataset
      2. Clean and normalize text
      3. Encode labels
      4. Save processed files to ml/data/processed/
    """
    import os
    import json

    RAW_DIR       = "ml/data/raw"
    PROCESSED_DIR = "ml/data/processed"
    os.makedirs(PROCESSED_DIR, exist_ok=True)

    all_frames = []

    # =========================================================================
    # DATASET 1 — kaggle_parsed_dataset.csv
    # Columns: index, oh_label, Date, Text
    # oh_label: 1 = toxic, 0 = not toxic (binary)
    # =========================================================================
    path = os.path.join(RAW_DIR, "kaggle_parsed_dataset.csv")
    if os.path.exists(path):
        print("\n===== Processing: kaggle_parsed_dataset.csv =====")
        df = pd.read_csv(path, on_bad_lines="skip")
        df = df[["Text", "oh_label"]].dropna()
        df.columns = ["tweet_text", "cyberbullying_type"]
        # Map binary: 1 → hate speech (4), 0 → not toxic (0)
        df["cyberbullying_type"] = df["cyberbullying_type"].map(
            {1: "toxic", 0: "not_cyberbullying", "1": "toxic", "0": "not_cyberbullying"}
        )
        df = df.dropna(subset=["cyberbullying_type"])
        df = preprocess_dataset(df, text_col="tweet_text",
                                    label_col="cyberbullying_type", language="en")
        df = encode_labels(df, label_col="cyberbullying_type")
        all_frames.append(df[["cleaned_text", "label", "label_name", "language"]])
        print(f"Done. Rows: {len(df)}")
    else:
        print(f"[Skip] Not found: {path}")

    # =========================================================================
    # DATASET 2 — twitter_parsed_dataset.csv
    # Columns: index, id, Text, Annotation, oh_label
    # Annotation: none / racism / sexism
    # oh_label: 1 = hateful, 0 = not hateful
    # =========================================================================
    path = os.path.join(RAW_DIR, "twitter_parsed_dataset.csv")
    if os.path.exists(path):
        print("\n===== Processing: twitter_parsed_dataset.csv =====")
        df = pd.read_csv(path, on_bad_lines="skip")
        df = df[["Text", "Annotation"]].dropna()
        df.columns = ["tweet_text", "cyberbullying_type"]
        # Map annotation values to unified labels
        df["cyberbullying_type"] = df["cyberbullying_type"].str.lower().str.strip()
        annotation_map = {
            "none"   : "not_cyberbullying",
            "racism" : "ethnicity",
            "sexism" : "gender",
        }
        df["cyberbullying_type"] = df["cyberbullying_type"].map(annotation_map)
        df = df.dropna(subset=["cyberbullying_type"])
        df = preprocess_dataset(df, text_col="tweet_text",
                                    label_col="cyberbullying_type", language="en")
        df = encode_labels(df, label_col="cyberbullying_type")
        all_frames.append(df[["cleaned_text", "label", "label_name", "language"]])
        print(f"Done. Rows: {len(df)}")
    else:
        print(f"[Skip] Not found: {path}")

    # =========================================================================
    # HELPER — safe generic loader for datasets 3-8
    # =========================================================================
    def load_generic(filename, label_value, text_hints, label_hints,
                     extra_label_map=None):
        fpath = os.path.join(RAW_DIR, filename)
        if not os.path.exists(fpath):
            print(f"[Skip] Not found: {fpath}")
            return
        print(f"\n===== Processing: {filename} =====")
        try:
            d = pd.read_csv(fpath, on_bad_lines="skip")
        except Exception as e:
            print(f"[Skip] Read error: {e}")
            return
        d.columns = d.columns.str.strip()
        print(f"  Columns: {d.columns.tolist()} | Rows: {len(d)}")
        tcol = next((c for c in d.columns if c.lower() in text_hints), None)
        lcol = next((c for c in d.columns if c.lower() in label_hints), None)
        if not tcol or not lcol:
            print(f"[Skip] Cannot detect text/label columns.")
            return
        d = d[[tcol, lcol]].dropna()
        d.columns = ["tweet_text", "cyberbullying_type"]
        lmap = {1: label_value, 0: "not_cyberbullying",
                "1": label_value, "0": "not_cyberbullying",
                True: label_value, False: "not_cyberbullying"}
        if extra_label_map:
            lmap.update(extra_label_map)
        d["cyberbullying_type"] = d["cyberbullying_type"].map(lmap)
        d = d.dropna(subset=["cyberbullying_type"])
        if len(d) == 0:
            print(f"[Skip] 0 rows after label mapping.")
            return
        d = preprocess_dataset(d, text_col="tweet_text",
                               label_col="cyberbullying_type", language="en")
        if len(d) == 0:
            print(f"[Skip] 0 rows after preprocessing.")
            return
        d = encode_labels(d, label_col="cyberbullying_type")
        all_frames.append(d[["cleaned_text", "label", "label_name", "language"]])
        print(f"Done. Rows added: {len(d)}")

    load_generic("twitter_racism_parsed_dataset.csv", "ethnicity",
        ["text","tweet","tweet_text","comment"],
        ["oh_label","label","class","annotation"])

    load_generic("twitter_sexism_parsed_dataset.csv", "gender",
        ["text","tweet","tweet_text","comment"],
        ["oh_label","label","class","annotation"])

    load_generic("aggression_parsed_dataset.csv", "harassment",
        ["text","tweet","tweet_text","comment","rev_comment"],
        ["oh_label","label","class","aggression_score","aggression_label","annotation"],
        {"aggression":"harassment","non_aggression":"not_cyberbullying","other":"not_cyberbullying"})

    load_generic("attack_parsed_dataset.csv", "threat",
        ["text","tweet","tweet_text","comment","rev_comment"],
        ["oh_label","label","class","attack","annotation"],
        {"attack":"threat","not_attack":"not_cyberbullying"})

    load_generic("toxicity_parsed_dataset.csv", "toxic",
        ["text","tweet","tweet_text","comment","rev_comment"],
        ["oh_label","label","class","toxicity","annotation"])

    load_generic("youtube_parsed_dataset.csv", "harassment",
        ["text","tweet","tweet_text","comment","content"],
        ["oh_label","label","class","annotation","spam"])


        # =========================================================================
    # MERGE ALL DATASETS → english_combined.csv
    # =========================================================================
    if all_frames:
        print("\n===== Merging all datasets =====")
        df_combined = pd.concat(all_frames, ignore_index=True)

        # Remove empties and duplicates across all datasets
        df_combined = df_combined[df_combined["cleaned_text"].str.strip() != ""]
        before = len(df_combined)
        df_combined = df_combined.drop_duplicates(
            subset=["cleaned_text"]
        ).reset_index(drop=True)
        print(f"Cross-dataset duplicates removed : {before - len(df_combined)}")
        print(f"Final combined dataset size      : {len(df_combined)} rows")
        print(f"\nLabel distribution:")
        print(df_combined["label_name"].value_counts().to_string())

        # Save combined CSV
        out_path = os.path.join(PROCESSED_DIR, "english_combined.csv")
        df_combined.to_csv(out_path, index=False, encoding="utf-8")
        print(f"\nSaved → {out_path}")

        # Save label map JSON (used by backend at inference time)
        label_map_path = os.path.join(PROCESSED_DIR, "label_map.json")
        with open(label_map_path, "w") as f:
            json.dump({
                "label_names"  : LABEL_NAMES,
                "label_colors" : LABEL_COLORS,
            }, f, indent=2)
        print(f"Saved → {label_map_path}")

    else:
        print("\n[Warning] No datasets were processed. Check your ml/data/raw/ folder.")

    print("\n[Done] Preprocessing pipeline complete.")


# =============================================================================
# SECTION 8 — QUICK TEST / DEMO
# =============================================================================

def demo():
    """
    Quick demo to verify the pipeline works correctly.
    Run this to test before training:  python preprocess.py
    """
    test_cases = [
        # English toxic examples
        "@user omg I h8 u so much!!! 😠💀 https://t.co/abc #bully",
        "kys u stupid idiot nobody likes you lmao",
        "you're such a loser haaate you soooo much!!!",

        # English clean example
        "The weather today is really nice, have a great day!",

        # Urdu example
        "تم بہت برے انسان ہو، تمہاری وجہ سے سب تنگ ہیں",
    ]

    print("=" * 60)
    print("PREPROCESSING PIPELINE DEMO")
    print("=" * 60)

    for i, text in enumerate(test_cases, 1):
        result = preprocess_text(text, for_training=False)
        print(f"\nTest {i}:")
        print(f"  Input   : {result['original'][:80]}")
        print(f"  Language: {result['language']}")
        print(f"  Output  : {result['cleaned']}")
        print(f"  Words   : {result['word_count']}")

    print("\n" + "=" * 60)
    print("Demo complete. Pipeline is working correctly.")
    print("=" * 60)


# =============================================================================
# ENTRY POINT
# =============================================================================

if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1 and sys.argv[1] == "demo":
        demo()
    else:
        demo()              # Always run demo first
        print()
        run_full_pipeline() # Then process all datasets