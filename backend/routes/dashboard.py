from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime

from fastapi import APIRouter, Depends

from api.dependencies import require_current_officer
from database.db import fetch_alerts, fetch_all_complaints
from models.schemas import AlertItem, ComplaintListItem, DashboardMetric, DashboardOverview


router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/overview", response_model=DashboardOverview)
def dashboard_overview(_: dict = Depends(require_current_officer)) -> DashboardOverview:
    complaints = fetch_all_complaints()
    total_complaints = len(complaints)
    high_priority = [item for item in complaints if item["risk_level"] == "HIGH"]
    total_amount = sum(item["fraud_amount"] for item in complaints)

    category_counter = Counter(item["scam_category"] for item in complaints)
    risk_counter = Counter(item["risk_level"] for item in complaints)
    trend_counter: dict[str, int] = defaultdict(int)
    for item in complaints:
        trend_counter[item["created_at"].strftime("%d %b")] += 1

    metrics = [
        DashboardMetric(label="Total Complaints", value=total_complaints, delta="+12% vs last week"),
        DashboardMetric(label="High Priority Cases", value=len(high_priority), delta="Escalate within 30 mins"),
        DashboardMetric(label="Fraud Exposure", value=f"Rs. {total_amount:,.0f}", delta="Estimated reported loss"),
        DashboardMetric(label="Phishing Alerts", value=sum(item["threat_score"] >= 60 for item in complaints), delta="Live heuristic triggers"),
    ]

    category_breakdown = [{"name": label, "value": count} for label, count in category_counter.items()]
    risk_distribution = [{"name": label, "value": count} for label, count in risk_counter.items()]
    complaint_trend = [{"date": label, "count": trend_counter[label]} for label in sorted(trend_counter.keys(), key=lambda value: datetime.strptime(value, "%d %b"))]
    high_priority_cases = [ComplaintListItem(**item) for item in high_priority[:5]]

    return DashboardOverview(
        metrics=metrics,
        category_breakdown=category_breakdown,
        risk_distribution=risk_distribution,
        complaint_trend=complaint_trend,
        high_priority_cases=high_priority_cases,
    )


@router.get("/recent-alerts", response_model=list[AlertItem])
def recent_alerts(_: dict = Depends(require_current_officer)) -> list[AlertItem]:
    return [AlertItem(**alert) for alert in fetch_alerts()]
