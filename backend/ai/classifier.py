from __future__ import annotations

import os
import joblib
import pandas as pd
import numpy as np
from functools import lru_cache
from typing import Any

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

# Fallback training set if the custom model/dataset goes missing
FALLBACK_TRAINING_SET = [
    ("Customer received a bank KYC link asking to verify account immediately and enter OTP", "fake KYC scam"),
    ("Victim clicked on update PAN KYC page and shared debit card credentials", "fake KYC scam"),
    ("Caller asked for OTP to unblock account and money was debited", "OTP fraud"),
    ("Telegram investment group promised double returns and requested transfer in phases", "investment fraud"),
    ("Loan application demanded processing fee and copied Aadhaar details", "loan app fraud"),
    ("UPI collect request from fake merchant drained bank account", "UPI scam"),
    ("Fake police officer impersonated cyber cell and demanded payment", "impersonation fraud"),
    ("Email asked user to reset password on cloned portal with suspicious domain", "phishing"),
]

class ComplaintClassifier:
    def __init__(self, model_path: str = "models/fraud_pipeline.pkl", data_path: str = "cyber_complaints_showcase.csv") -> None:
        self.model_path = model_path
        self.data_path = data_path
        
        # 1. Try to load YOUR custom trained model from disk
        if os.path.exists(self.model_path):
            print(f"[SUCCESS] Loading production ML model from {self.model_path}")
            self.pipeline = joblib.load(self.model_path)
            self.vectorizer = self.pipeline.named_steps["vectorizer"]
            
            # Load the raw dataset to act as our "Vector Database" for similarity matching
            if os.path.exists(self.data_path):
                df = pd.read_csv(self.data_path).drop_duplicates()
                self.training_samples = list(zip(df['text'], df['label']))
                self.training_vectors = self.vectorizer.transform(df['text'])
            else:
                self.training_samples = []
                self.training_vectors = None
                
            self.is_custom_model = True
            
        # 2. Fallback to training a dummy model in-memory if files are missing
        else:
            print(f"[WARNING] No saved model found at {self.model_path}. Training fallback model in memory.")
            self.pipeline = Pipeline(
                steps=[
                    ("vectorizer", TfidfVectorizer(ngram_range=(1, 2), stop_words="english")),
                    ("classifier", LogisticRegression(max_iter=1000, multi_class="auto")),
                ]
            )
            texts = [text for text, _ in FALLBACK_TRAINING_SET]
            labels = [label for _, label in FALLBACK_TRAINING_SET]
            self.pipeline.fit(texts, labels)
            
            self.vectorizer = self.pipeline.named_steps["vectorizer"]
            self.training_vectors = self.vectorizer.transform(texts)
            self.training_samples = FALLBACK_TRAINING_SET
            self.is_custom_model = False

    def classify(self, text: str) -> dict[str, Any]:
        if not text.strip():
            return {"label": "unknown", "confidence": 0.0, "similar_patterns": []}

        # 1. Get actual mathematical probabilities from the ML model
        probabilities = self.pipeline.predict_proba([text])[0]
        labels = list(self.pipeline.classes_)
        
        best_index = int(np.argmax(probabilities))
        label = labels[best_index]
        confidence = float(probabilities[best_index])

        result = {
            "label": label,
            "confidence": round(confidence, 3),
            "similar_patterns": []
        }
        
        # 2. Perform Vector Similarity Search against the training dataset
        if self.training_vectors is not None and self.training_samples:
            query_vector = self.vectorizer.transform([text])
            # Matrix multiplication to find the closest matching vectors
            similarity = (query_vector @ self.training_vectors.T).toarray()[0]
            
            # Get the top 3 closest matches
            top_indices = np.argsort(similarity)[-3:][::-1]
            result["similar_patterns"] = [
                {
                    "reference_text": self.training_samples[index][0],
                    "category": self.training_samples[index][1],
                    "score": round(float(similarity[index]), 3),
                }
                for index in top_indices if float(similarity[index]) > 0.1 # Only return if it's a decent match
            ]

        return result

@lru_cache(maxsize=1)
def get_classifier() -> ComplaintClassifier:
    return ComplaintClassifier()