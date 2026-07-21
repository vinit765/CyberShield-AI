from __future__ import annotations

import csv
import re
from datetime import datetime, timezone
from io import StringIO
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import PlainTextResponse, StreamingResponse
from pydantic import BaseModel

from api.dependencies import require_current_officer
from api.config import settings
from database.db import fetch_all_complaints, fetch_complaint_by_id, insert_alert, insert_complaint, update_complaint_status
from models.schemas import ComplaintDetail, ComplaintListItem
from ocr.extractor import extract_text
from services.analysis import analyze_complaint

router = APIRouter(prefix="/complaints", tags=["complaints"])

class StatusUpdateRequest(BaseModel):
    status: str

def _serialize_complaint(data: dict[str, Any]) -> ComplaintListItem:
    return ComplaintListItem(**{key: value for key, value in data.items() if key in ComplaintListItem.model_fields})


@router.get("", response_model=list[ComplaintListItem])
def list_complaints(_: dict = Depends(require_current_officer)) -> list[ComplaintListItem]:
    return [_serialize_complaint(item) for item in fetch_all_complaints()]


@router.get("/export/csv")
def export_complaints_csv(_: dict = Depends(require_current_officer)) -> StreamingResponse:
    complaints = fetch_all_complaints()
    buffer = StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "Investigation ID",
            "Citizen",
            "Incident Type",
            "Scam Category",
            "Fraud Amount",
            "Risk Level",
            "Threat Score",
            "Assigned Officer",
            "Status",
            "Location",
            "Created At",
        ]
    )
    for complaint in complaints:
        writer.writerow(
            [
                complaint["investigation_id"],
                complaint["citizen_name"],
                complaint["incident_type"],
                complaint["scam_category"],
                complaint["fraud_amount"],
                complaint["risk_level"],
                complaint["threat_score"],
                complaint["assigned_officer"],
                complaint["status"],
                complaint["location"],
                complaint["created_at"].isoformat(),
            ]
        )

    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=cybershield-complaints.csv"},
    )


@router.get("/{complaint_id}", response_model=ComplaintDetail)
def get_complaint(complaint_id: int, _: dict = Depends(require_current_officer)) -> ComplaintDetail:
    complaint = fetch_complaint_by_id(complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    return ComplaintDetail(
        **complaint,
        timeline=complaint["ai_insights_json"].get("timeline")
        or [
            {"time": complaint["created_at"].isoformat(), "event": "Complaint logged"},
            {"time": complaint["updated_at"].isoformat(), "event": f"Status updated to {complaint['status']}"},
        ],
    )


@router.get("/{complaint_id}/report")
def get_investigation_report(complaint_id: int, _: dict = Depends(require_current_officer)) -> PlainTextResponse:
    complaint = fetch_complaint_by_id(complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")

    report = "\n".join(
        [
            f"Investigation ID: {complaint['investigation_id']}",
            f"Citizen: {complaint['citizen_name']}",
            f"Incident Type: {complaint['incident_type']}",
            f"Scam Category: {complaint['scam_category']}",
            f"Risk Level: {complaint['risk_level']}",
            f"Threat Score: {complaint['threat_score']}",
            f"Assigned Officer: {complaint['assigned_officer']}",
            f"Status: {complaint['status']}",
            f"Summary: {complaint['summary']}",
            f"Indicators: {', '.join(complaint['suspicious_keywords_json']) or 'None'}",
        ]
    )
    return PlainTextResponse(report, headers={"Content-Disposition": "attachment; filename=investigation-report.txt"})


@router.post("", response_model=ComplaintDetail)
async def create_complaint(
    citizen_name: str = Form(...),
    complaint_text: str = Form(...),
    suspicious_url: str = Form(""),
    fraud_amount: float = Form(...),
    incident_type: str = Form(...),
    assigned_officer: str = Form("Inspector N. Patel"),
    status: str = Form("Open"),
    location: str = Form("Ahmedabad"),
    image: UploadFile | None = File(default=None),
    _: dict = Depends(require_current_officer),
) -> ComplaintDetail:
    stored_path: str | None = None
    if image and image.filename:
        suffix = Path(image.filename).suffix or ".png"
        filename = f"{datetime.now(timezone.utc):%Y%m%d%H%M%S}_{Path(image.filename).stem}{suffix}"
        upload_path = Path(settings.upload_dir) / filename
        upload_path.parent.mkdir(parents=True, exist_ok=True)
        upload_path.write_bytes(await image.read())
        stored_path = f"/uploads/{filename}"

    ocr_result = extract_text(str(Path(settings.upload_dir) / Path(stored_path).name) if stored_path else None)
    
    # --- AGENTIC OVERRIDE LOGIC ---
    final_fraud_amount = fraud_amount
    
    # If user claimed 0, but we have an image, let's search it for money
    if final_fraud_amount == 0 and ocr_result["text"]:
        # Matches English digits, Hindi/Devanagari digits (०-९), and letter substitutions (O, o, l, I)
        money_matches = re.findall(r'(?:Rs\.?|INR|₹)\s*([0-9०-९oOlI\s\,\.]+)', ocr_result["text"], re.IGNORECASE)
        
        if money_matches:
            amounts = []
            # Map Hindi digits and scammer text-tricks to standard Arabic numerals
            translation_table = str.maketrans("०१२३४५६७८९oOlI", "01234567890011")
            
            for match in money_matches:
                # 1. Decrypt the fake/Hindi numbers into real digits
                translated_match = match.translate(translation_table)
                
                # 2. Clean out spaces and commas
                clean_num = translated_match.replace(',', '').replace(' ', '')
                
                # 3. Remove trailing periods
                clean_num = clean_num.rstrip('.')
                
                try:
                    amounts.append(float(clean_num))
                except ValueError:
                    pass
                    
            if amounts:
                # Assume the highest number is the total fraud exposure
                final_fraud_amount = max(amounts)
                print(f"[AGENTIC OVERRIDE] Corrected Rs. 0 to Rs. {final_fraud_amount} based on OCR evidence.")
    # ------------------------------

    payload = {
        "citizen_name": citizen_name,
        "complaint_text": complaint_text,
        "suspicious_url": suspicious_url or None,
        "fraud_amount": final_fraud_amount,
        "incident_type": incident_type,
        "assigned_officer": assigned_officer,
        "status": status,
        "location": location,
    }
    
    analyzed = analyze_complaint(payload, ocr_text=ocr_result["text"])
    timestamp = datetime.now(timezone.utc).isoformat()
    record = {
        **payload,
        **analyzed,
        "image_path": stored_path,
        "created_at": timestamp,
        "updated_at": timestamp,
    }
    complaint_id = insert_complaint(record)

    if record["risk_level"] == "HIGH":
        insert_alert(
            title="Immediate Review Required",
            severity="HIGH",
            message=f"{record['investigation_id']} scored HIGH risk with threat score {record['threat_score']}.",
            related_investigation_id=record["investigation_id"],
        )

    saved = fetch_complaint_by_id(complaint_id)
    if not saved:
        raise HTTPException(status_code=500, detail="Complaint created but could not be reloaded.")

    timeline = saved["ai_insights_json"].get("timeline") or analyzed["timeline"]
    saved["ai_insights_json"]["timeline"] = timeline
    return ComplaintDetail(**saved, timeline=timeline)

@router.patch("/{complaint_id}/status")
def change_complaint_status(
    complaint_id: int, 
    request: StatusUpdateRequest,
    _: dict = Depends(require_current_officer)
) -> dict[str, str]:
    allowed_statuses = ["Open", "Investigating", "Resolved", "Archived"]
    if request.status not in allowed_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of {allowed_statuses}")
        
    success = update_complaint_status(complaint_id, request.status)
    
    if not success:
        raise HTTPException(status_code=404, detail="Complaint not found.")
        
    return {"message": f"Complaint {complaint_id} status updated to {request.status}"}