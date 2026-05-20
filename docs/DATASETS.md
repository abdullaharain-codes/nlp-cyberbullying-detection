==========================================
STEP 3 — DATASET SELECTION GUIDE
AI-Powered Cyberbullying Detection System
==========================================

OVERVIEW
--------
Use a combination of datasets — not just one. Each dataset covers
different types of toxic content. Combining them gives your model
better coverage, higher accuracy, and stronger generalization.

Recommended strategy:
  - Use Dataset 1 as your primary training data
  - Use Dataset 2 for multi-label class coverage
  - Use Dataset 3 for explainability features
  - Use Dataset 4 for combining multiple sources (shortcut option)
  - Use Dataset 5 for Urdu language support


==========================================
DATASET 1 — Cyberbullying Dataset (Kaggle)
==========================================
Name        : Cyberbullying Detection Dataset
Source      : Kaggle (Saurabh Shahane)
Link        : https://www.kaggle.com/datasets/saurabhshahane/cyberbullying-dataset
Size        : ~47,000 tweets
Language    : English
Format      : CSV

Labels / Classes:
  - Age-based bullying
  - Ethnicity-based bullying
  - Gender-based bullying
  - Religion-based bullying
  - Other bullying
  - Not bullying (clean)

Why use it:
  This is the most popular and clean cyberbullying dataset available
  on Kaggle. It comes from Twitter and covers 6 real cyberbullying
  categories making it perfect for multi-class classification.
  It is balanced, well-annotated, and widely used in research papers.
  This should be your PRIMARY dataset for model training.

How to load it:
  import pandas as pd
  df = pd.read_csv('cyberbullying_tweets.csv')
  # Columns: tweet_text, cyberbullying_type

Split recommendation:
  Train: 70% | Validation: 15% | Test: 15%


==========================================
DATASET 2 — HateXplain (HuggingFace)
==========================================
Name        : HateXplain
Source      : HuggingFace / AAAI 2021 Paper
Link        : https://huggingface.co/datasets/Hate-speech-CNERG/hatexplain
Size        : ~20,000 posts
Language    : English
Format      : JSON (via HuggingFace datasets library)

Labels / Classes:
  - Hate speech
  - Offensive
  - Normal

Special Feature:
  Each post comes with human-annotated "rationale spans" — the exact
  words that made annotators label it as hate/offensive. This is
  what you use to build the TOXICITY HEATMAP feature in your UI.
  The rationale spans highlight which words triggered the detection.

Why use it:
  It is a BENCHMARK dataset used in major NLP papers.
  The rationale annotations let you build explainability into your
  system — you can highlight toxic words in the frontend heatmap.
  This adds a research-level feature that will impress your supervisor.

How to load it:
  from datasets import load_dataset
  dataset = load_dataset("hatexplain")

Split recommendation:
  Use the official train/val/test splits provided.


==========================================
DATASET 3 — Davidson Hate Speech (Twitter)
==========================================
Name        : Automated Hate Speech Detection and the Problem of
              Offensive Language
Source      : GitHub / ICWSM 2017 Paper
Link        : https://github.com/t-davidson/hate-speech-and-offensive-language
Size        : ~25,000 tweets
Language    : English
Format      : CSV

Labels / Classes:
  0 = Hate speech
  1 = Offensive language (but not hate)
  2 = Neither

Why use it:
  This is one of the most-cited datasets in the hate speech research
  field. It makes an important distinction between "offensive" and
  "hate speech" — which directly maps to your project's goal of
  detecting multiple toxicity levels, not just a binary yes/no.
  Including this dataset adds credibility to your literature review
  and your model training.

How to load it:
  import pandas as pd
  df = pd.read_csv('labeled_data.csv')
  # Columns: count, hate_speech, offensive_language, neither, class, tweet


==========================================
DATASET 4 — Combined Cyberbullying Dataset (HuggingFace)
==========================================
Name        : cike-dev/cyberbullying_dataset
Source      : HuggingFace
Link        : https://huggingface.co/datasets/cike-dev/cyberbullying_dataset
Size        : ~30,000 samples (balanced)
Language    : English
Format      : Parquet (auto-loaded by HuggingFace)

Labels / Classes:
  - bully (hate speech + offensive merged)
  - normal (non-offensive)

Sources it combines:
  tdavidson + OLID + Stormfront + Gab Hate Corpus + HateXplain

Why use it:
  If you want to save time, this is a pre-cleaned, pre-balanced,
  pre-combined dataset that merges 5 popular datasets into one.
  Ideal for quick training and baseline experiments. The text is
  already preprocessed (lowercase, URLs/mentions removed).

How to load it:
  from datasets import load_dataset
  dataset = load_dataset("cike-dev/cyberbullying_dataset")

Note:
  Use this for quick experiments and your ensemble/classical ML models.
  For your main DistilBERT fine-tuning, prefer Dataset 1 + 2 combined.


==========================================
DATASET 5 — Urdu Abusive & Threat Detection
==========================================
Name        : UrduAbuseAndThreat
Source      : GitHub (hate-alert / HASOC 2021 Shared Task)
Link        : https://github.com/hate-alert/UrduAbuseAndThreat
Size        : ~9,950 tweets (abusive task) + 3,400 (threat task)
Language    : Urdu (Perso-Arabic script)
Format      : CSV / TSV

Labels / Classes:
  Sub-task A: Abusive / Non-Abusive
  Sub-task B: Threatening / Non-Threatening

Why use it:
  This is the most reliable annotated dataset for Urdu hate and
  abusive content. It was used in a competitive shared task
  (HASOC 2021) and the winning solution used transformer-based
  models (XLM-RoBERTa). Since your project targets English + Urdu,
  this is essential. Urdu is a low-resource language — annotated
  datasets like this are rare and valuable.

How to use it in your system:
  1. Use langdetect to detect if input is Urdu or English
  2. Route Urdu input to your XLM-RoBERTa model trained on this data
  3. Route English input to your DistilBERT model

How to load it:
  import pandas as pd
  df = pd.read_csv('data/abusive_train.csv')
  # Columns: text, label


==========================================
BONUS DATASET — UC Berkeley Measuring Hate Speech
==========================================
Name        : Measuring Hate Speech
Source      : HuggingFace (UC Berkeley D-Lab)
Link        : https://huggingface.co/datasets/ucberkeley-dlab/measuring-hate-speech
Size        : 39,565 comments | 1.35 million total annotations
Language    : English
Format      : Parquet (via HuggingFace)

Special Feature:
  Instead of binary labels, it provides a CONTINUOUS hate speech
  severity SCORE. This maps directly to your "AI confidence score"
  and "toxicity score meter" UI features.

Why use it (optional):
  You can use this to train or calibrate your confidence score output.
  Instead of just saying "toxic / not toxic", your model can output
  a severity score like 0.82 (highly toxic) or 0.21 (mildly offensive).
  This is what makes your system look like a production-grade tool.

How to load it:
  from datasets import load_dataset
  dataset = load_dataset("ucberkeley-dlab/measuring-hate-speech")


==========================================
DATASET COMBINATION STRATEGY
==========================================

STEP A — Merge primary English datasets:
  Load Dataset 1 (Kaggle cyberbullying) +
  Dataset 3 (Davidson hate speech) +
  Dataset 2 (HateXplain) into one DataFrame.

  Normalize labels into unified categories:
    - toxic       (hate speech + cyberbullying)
    - offensive   (offensive but not extreme hate)
    - threat      (threatening language)
    - insult      (targeted insult)
    - normal      (clean text)

STEP B — Urdu model:
  Train a separate XLM-RoBERTa model on Dataset 5.
  Keep it as a separate model file: models/xlmr_urdu.pt

STEP C — At inference time:
  Input text
       |
  [langdetect]
       |
  Urdu? --> XLM-RoBERTa (urdu model)
  English? --> DistilBERT (english model)
       |
  Merge confidence scores --> final prediction

STEP D — Confidence score calibration (optional advanced):
  Use UC Berkeley dataset to map raw model logits to
  calibrated probability scores using temperature scaling.


==========================================
LABEL MAPPING REFERENCE
==========================================

Your unified label schema for the frontend and database:

  Label         | Code | Color in UI
  --------------|------|------------------
  Not toxic     |  0   | Green
  Offensive     |  1   | Yellow / Amber
  Insult        |  2   | Orange
  Hate speech   |  3   | Red
  Threat        |  4   | Dark Red / Purple
  Cyberbullying |  5   | Red

Store the numeric code in MySQL. Display the label + color in the UI.


==========================================
WHERE TO DOWNLOAD (QUICK LINKS)
==========================================

Dataset 1 (Kaggle Cyberbullying):
  https://www.kaggle.com/datasets/saurabhshahane/cyberbullying-dataset
  --> Requires free Kaggle account. Download via Kaggle API:
  kaggle datasets download -d saurabhshahane/cyberbullying-dataset

Dataset 2 (HateXplain):
  from datasets import load_dataset
  ds = load_dataset("hatexplain")

Dataset 3 (Davidson):
  https://github.com/t-davidson/hate-speech-and-offensive-language/raw/master/data/labeled_data.csv

Dataset 4 (Combined HuggingFace):
  from datasets import load_dataset
  ds = load_dataset("cike-dev/cyberbullying_dataset")

Dataset 5 (Urdu):
  https://github.com/hate-alert/UrduAbuseAndThreat
  git clone https://github.com/hate-alert/UrduAbuseAndThreat

UC Berkeley (optional):
  from datasets import load_dataset
  ds = load_dataset("ucberkeley-dlab/measuring-hate-speech")


==========================================
STORAGE STRUCTURE IN YOUR PROJECT
==========================================

ml/
└── data/
    ├── raw/
    │   ├── cyberbullying_tweets.csv         # Dataset 1
    │   ├── labeled_data.csv                 # Dataset 3 (Davidson)
    │   ├── hatexplain/                      # Dataset 2 (auto-saved)
    │   ├── cyberbullying_combined/          # Dataset 4 (auto-saved)
    │   └── urdu/
    │       ├── abusive_train.csv            # Dataset 5
    │       └── abusive_test.csv
    └── processed/
        ├── english_combined.csv             # Merged + cleaned
        ├── urdu_processed.csv               # Cleaned Urdu data
        └── label_map.json                   # Label mapping file


==========================================
DATASET SUMMARY TABLE
==========================================

#  | Dataset Name            | Size    | Language | Labels  | Priority
---|-------------------------|---------|----------|---------|----------
1  | Kaggle Cyberbullying    | 47,000  | English  | 6-class | PRIMARY
2  | HateXplain              | 20,000  | English  | 3-class | HIGH
3  | Davidson Hate Speech    | 25,000  | English  | 3-class | HIGH
4  | cike-dev Combined       | 30,000  | English  | Binary  | MEDIUM
5  | UrduAbuseAndThreat      | 9,950   | Urdu     | Binary  | REQUIRED (Urdu)
6  | UC Berkeley Severity    | 39,565  | English  | Score   | OPTIONAL


==========================================
CITATION NOTE FOR YOUR REPORT
==========================================

Include these references in your FYP report:

[1] Shahane, S. (2023). Cyberbullying Dataset. Kaggle.
    https://www.kaggle.com/datasets/saurabhshahane/cyberbullying-dataset

[2] Mathew, B., et al. (2021). HateXplain: A Benchmark Dataset for
    Explainable Hate Speech Detection. AAAI 2021.

[3] Davidson, T., et al. (2017). Automated Hate Speech Detection and
    the Problem of Offensive Language. ICWSM 2017.

[4] Ranasinghe, T., et al. (2021). HASOC 2021: Hate Speech and
    Offensive Content Identification. FIRE 2021.
    (UrduAbuseAndThreat shared task dataset)

[5] Kennedy, C.J., et al. (2022). Measuring Hate Speech.
    UC Berkeley D-Lab. HuggingFace Datasets.


==========================================
NEXT STEP
==========================================
Step 4 — NLP Preprocessing Pipeline (preprocess.py)
  - Text cleaning
  - Lowercasing
  - Tokenization
  - Stopword removal
  - Lemmatization
  - Emoji handling
  - Slang normalization
  - URL and special character removal
  - Urdu-specific cleaning

Ask: "Step 4: write the NLP preprocessing pipeline"
==========================================