from __future__ import annotations

import re
from pathlib import Path
from typing import Any
from urllib.parse import urlparse


KNOWN_SUSPICIOUS_TLDS = {".xyz", ".top", ".click", ".work", ".support", ".buzz"}
SUSPICIOUS_TERMS = {
    "verify",
    "kyc",
    "update",
    "reward",
    "secure",
    "wallet",
    "banking",
    "signin",
    "urgent",
    "claim",
    "refund",
}
SHORTENERS = {"bit.ly", "tinyurl.com", "rb.gy", "cutt.ly"}


def _load_phishing_domains() -> set[str]:
    data_path = Path(__file__).resolve().parents[1] / "data" / "phishing_domains.txt"
    if not data_path.exists():
        return set()
    return {line.strip().lower() for line in data_path.read_text(encoding="utf-8").splitlines() if line.strip()}


KNOWN_DOMAINS = _load_phishing_domains()


def analyze_url(url: str | None) -> dict[str, Any]:
    if not url:
        return {
            "domain": "",
            "threat_score": 8,
            "phishing_probability": 0.08,
            "risk_level": "LOW",
            "indicators": ["No suspicious URL submitted"],
        }

    parsed = urlparse(url if "://" in url else f"https://{url}")
    domain = parsed.netloc.lower()
    indicators: list[str] = []
    score = 18

    if not domain:
        indicators.append("Malformed URL structure")
        score += 20

    if any(term in url.lower() for term in SUSPICIOUS_TERMS):
        indicators.append("Contains high-risk phishing keywords")
        score += 18

    if re.search(r"\d+\.\d+\.\d+\.\d+", domain):
        indicators.append("Uses raw IP address instead of domain")
        score += 25

    if domain.count("-") >= 2:
        indicators.append("Domain contains multiple hyphens")
        score += 12

    if sum(character.isdigit() for character in domain) >= 4:
        indicators.append("Domain contains unusual numeric pattern")
        score += 8

    if any(domain.endswith(tld) for tld in KNOWN_SUSPICIOUS_TLDS):
        indicators.append("High-risk top-level domain")
        score += 14

    if domain in SHORTENERS:
        indicators.append("Shortened URL obfuscates destination")
        score += 22

    if domain in KNOWN_DOMAINS:
        indicators.append("Matched local phishing watchlist")
        score += 25

    if parsed.scheme != "https":
        indicators.append("Non-HTTPS protocol detected")
        score += 10

    score = min(score, 99)
    probability = round(score / 100, 3)
    risk_level = "HIGH" if score >= 70 else "MEDIUM" if score >= 40 else "LOW"

    if not indicators:
        indicators.append("No major phishing heuristics triggered")

    return {
        "domain": domain,
        "threat_score": score,
        "phishing_probability": probability,
        "risk_level": risk_level,
        "indicators": indicators,
    }

