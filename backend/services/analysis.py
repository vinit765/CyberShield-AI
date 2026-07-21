from __future__ import annotations

import os
import re
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from ai.classifier import get_classifier
from ai.summary import get_summary_generator
from ocr.extractor import detect_keywords
from phishing.detector import analyze_url


def generate_investigation_id() -> str:
    return f"GJ-CC-{datetime.now(timezone.utc):%Y%m%d}-{str(uuid4())[:6].upper()}"


def compute_risk_level(
    fraud_amount: float,
    phishing_score: int,
    suspicious_keywords: list[str],
    similar_patterns: list[dict[str, Any]],
) -> dict[str, Any]:
    score = 20
    if fraud_amount >= 100000:
        score += 35
    elif fraud_amount >= 25000:
        score += 22
    elif fraud_amount >= 5000:
        score += 12

    score += min(phishing_score // 2, 30)
    score += min(len(suspicious_keywords) * 7, 21)

    if any(item["score"] >= 0.45 for item in similar_patterns):
        score += 10

    score = min(score, 100)
    risk_level = "HIGH" if score >= 75 else "MEDIUM" if score >= 45 else "LOW"
    return {"score": score, "risk_level": risk_level}


def build_timeline(status: str, assigned_officer: str) -> list[dict[str, str]]:
    timestamp = datetime.now(timezone.utc)
    return [
        {"time": timestamp.isoformat(), "event": "Complaint registered via intake desk"},
        {"time": timestamp.isoformat(), "event": "AI triage completed and risk scored"},
        {"time": timestamp.isoformat(), "event": f"Assigned to {assigned_officer} with status {status}"},
    ]


def analyze_complaint(payload: dict[str, Any], ocr_text: str = "") -> dict[str, Any]:
    # We no longer need the Gemini override here! 
    # complaints.py already handles the offline text extraction perfectly.
    actual_fraud_amount = float(payload.get("fraud_amount", 0))

    narrative = " ".join(
        part for part in [payload.get("complaint_text"), payload.get("incident_type"), payload.get("suspicious_url"), ocr_text] if part
    )

    classifier_result = get_classifier().classify(narrative)
    phishing_result = analyze_url(payload.get("suspicious_url"))
    suspicious_keywords = detect_keywords(payload.get("complaint_text", ""), ocr_text)
    
    risk_result = compute_risk_level(
        fraud_amount=actual_fraud_amount,
        phishing_score=phishing_result["threat_score"],
        suspicious_keywords=suspicious_keywords,
        similar_patterns=classifier_result["similar_patterns"],
    )

    summary_context = {
        "fraud_amount": actual_fraud_amount,
        "scam_category": classifier_result["label"],
        "risk_level": risk_result["risk_level"],
        "suspicious_keywords": suspicious_keywords,
        "suspicious_url": payload.get("suspicious_url"),
    }
    summary = get_summary_generator().generate(narrative, summary_context)
    timeline = build_timeline(payload["status"], payload["assigned_officer"])

    ai_insights = {
        "classification": classifier_result,
        "phishing": phishing_result,
        "risk_engine": risk_result,
        "timeline": timeline,
        "recommended_actions": [
            "Freeze beneficiary account trail where legally permissible",
            "Issue preservation notice for linked device/session logs",
            "Cross-check complaint against recent scam cluster patterns",
        ],
    }

    return {
        "investigation_id": generate_investigation_id(),
        "fraud_amount": actual_fraud_amount, 
        "scam_category": classifier_result["label"],
        "classification_confidence": classifier_result["confidence"],
        "threat_score": int(max(phishing_result["threat_score"], risk_result["score"])),
        "phishing_probability": float(phishing_result["phishing_probability"]),
        "risk_level": risk_result["risk_level"],
        "summary": summary,
        "ai_insights_json": ai_insights,
        "ocr_text": ocr_text,
        "suspicious_keywords_json": suspicious_keywords,
        "timeline": timeline,
    }