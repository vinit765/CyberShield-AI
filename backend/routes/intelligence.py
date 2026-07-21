from __future__ import annotations

from collections import Counter, defaultdict

from fastapi import APIRouter, Depends

from api.dependencies import require_current_officer
from database.db import fetch_alerts, fetch_all_complaints
from models.schemas import AlertItem, IntelligenceSummary


router = APIRouter(prefix="/intelligence", tags=["intelligence"])


@router.get("/summary", response_model=IntelligenceSummary)
def intelligence_summary(_: dict = Depends(require_current_officer)) -> IntelligenceSummary:
    complaints = fetch_all_complaints()
    category_counter = Counter(item["scam_category"] for item in complaints)
    domain_counter: Counter[str] = Counter()
    district_counter = Counter(item["location"] for item in complaints)
    fraud_trends: dict[str, float] = defaultdict(float)
    repeated_patterns = []

    for complaint in complaints:
        # Safely extract domain if it exists
        phishing_data = complaint.get("ai_insights_json", {}).get("phishing", {})
        domain = phishing_data.get("domain")
        if domain:
            domain_counter[domain] += 1
            
        fraud_trends[complaint["scam_category"]] += complaint["fraud_amount"]

    # Safely extract repeated patterns without crashing on new/empty data
    for complaint in complaints[:4]:
        classification = complaint.get("ai_insights_json", {}).get("classification", {})
        patterns = classification.get("similar_patterns", [])
        
        if patterns:
            reference = patterns[0]
            repeated_patterns.append(
                {
                    "investigation_id": complaint["investigation_id"],
                    "category": complaint["scam_category"],
                    "pattern_score": reference.get("score", 0),
                    "reference_pattern": reference.get("reference_text", "Unknown pattern"),
                }
            )

    return IntelligenceSummary(
        most_common_scam=category_counter.most_common(1)[0][0] if category_counter else "No data",
        top_phishing_domains=[{"domain": domain, "count": count} for domain, count in domain_counter.most_common(5)],
        district_heatmap=[{"district": district, "count": count} for district, count in district_counter.most_common()],
        fraud_trends=[{"name": category, "amount": amount} for category, amount in fraud_trends.items()],
        recent_alerts=[AlertItem(**alert) for alert in fetch_alerts(limit=5)],
        repeated_patterns=repeated_patterns,
    )