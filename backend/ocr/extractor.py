from __future__ import annotations

import os
from collections import OrderedDict
from typing import Any

# Swapped out LLaVA for high-precision local EasyOCR
import easyocr
from PIL import Image

KEYWORD_MAP = OrderedDict(
    [
        # --- YOUR EXISTING KEYWORDS (Untouched) ---
        ("OTP", ["otp", "one time password", "ઓટીપી", "ओटीપી"]),
        ("VERIFY_ACCOUNT", ["verify account", "account verification", "खाता सत्यापित", "ખાતું ચકાસો"]),
        ("URGENT_PAYMENT", ["urgent payment", "pay immediately", "तुरंत भुगतान", "તરત ચુકવણી", "neft", "rtgs"]),
        ("KYC_UPDATE", ["kyc update", "update kyc", "केवाईसी", "કેવાયસી"]),
        ("CLICK_IMMEDIATELY", ["click immediately", "act now", "अभी क्लिक करें", "હમણાં ક્લિક કરો"]),
        
        # --- NEW ADDITIONS FOR MODERN CYBERCRIME SCAMS ---
        ("IMPERSONATION_OFFICIAL", ["cbi", "police", "customs", "rbi", "fedex", "narcotics", "digital arrest", "skype", "trai"]),
        ("TASK_FRAUD", ["telegram", "task", "part time job", "youtube like", "rating", "review"]),
        ("INVESTMENT_FRAUD", ["crypto", "forex", "trading account", "high return", "profit"]),
        ("MALICIOUS_LINK", ["apk", "install", "download link"]),
    ]
)

# Initialize the EasyOCR reader globally for English and Hindi text tracking
try:
    reader = easyocr.Reader(['en', 'hi'], gpu=False)
except Exception as e:
    print(f"[WARNING] Could not initialize EasyOCR: {e}")
    reader = None


def extract_text(image_path: str | None) -> dict[str, Any]:
    """
    Upgraded: Uses Local EasyOCR to extract crisp text and numeric balances 
    verbatim from screenshots with zero LLM hallucinations.
    """
    if not image_path:
        return {"text": "", "engine": "unavailable"}

    if reader is None:
        return {"text": "", "engine": "failed"}

    try:
        # Run local optical character recognition
        results = reader.readtext(image_path, detail=0)
        
        # Combine all extracted text blocks into a single clean string
        extracted_text = " ".join(results).strip()
        
        return {"text": extracted_text, "engine": "local-easyocr"}
        
    except Exception as e:
        print(f"Local EasyOCR Engine Error: {e}")
        return {"text": "", "engine": "failed"}


def detect_keywords(*texts: str) -> list[str]:
    # Safely filters out None values so the app doesn't crash if OCR text is empty
    valid_texts = [str(t) for t in texts if t]
    combined = " ".join(valid_texts).lower()
    
    matched: list[str] = []
    for label, variants in KEYWORD_MAP.items():
        if any(variant.lower() in combined for variant in variants):
            matched.append(label)
            
    return matched