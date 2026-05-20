import os

print("Checking saved models...")
print()

files = {
    "Ensemble model"   : "ml/models/ensemble_model.pkl",
    "TF-IDF vectorizer": "ml/models/tfidf_vectorizer.pkl",
    "Label encoder"    : "ml/models/label_encoder.pkl",
    "DistilBERT model" : "ml/models/distilbert_cyberbullying/config.json",
    "Training report"  : "ml/models/training_report.json",
}

all_ok = True
for name, path in files.items():
    exists = os.path.exists(path)
    status = "✓ Found" if exists else "✗ MISSING"
    print(f"  {status}  —  {name}")
    if not exists:
        all_ok = False

print()
if all_ok:
    print("All models OK! Ready for Step 6.")
else:
    print("Some files missing. Check ml/models/ folder.")