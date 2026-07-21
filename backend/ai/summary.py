from __future__ import annotations

import os
from functools import lru_cache
from typing import Any

# Swapped out Google GenAI SDK for local Ollama
import ollama

class SummaryGenerator:
    def __init__(self) -> None:
        # We no longer need an API key since we are running 100% locally
        self.model = 'llama3'

    def generate(self, complaint_text: str, context: dict[str, Any]) -> str:
        amount = context.get("fraud_amount", 0)
        category = context.get("scam_category", "Unknown")
        risk_level = context.get("risk_level", "Unknown")
        keywords = ", ".join(context.get("suspicious_keywords", [])) or "None detected"
        url = context.get("suspicious_url", "None provided")

        if self.model:
            prompt = f"""
            You are an expert Cyber Crime Intelligence Analyst for the State Cyber Cell.
            Write a brief, highly professional investigation summary for the following citizen complaint.

            [RAW COMPLAINT]: {complaint_text}

            [MACHINE LEARNING TRIAGE CONTEXT]:
            - Predicted Category: {category}
            - Fraud Exposure: Rs. {amount:,.0f}
            - System Risk Level: {risk_level}
            - Extracted Indicators: {keywords}
            - Suspicious URL: {url}

            [INSTRUCTIONS]:
            1. Write a 2-3 sentence executive summary of the incident.
            2. Do not use markdown formatting like asterisks or hash symbols, just plain professional text.
            3. Keep the tone clinical, objective, and law-enforcement appropriate.
            4. CRITICAL: Always use standard English/Arabic numerals (e.g., Rs. 250,000) for monetary amounts. Do NOT copy Hindi digits or mixed-character text from the raw complaint.
            """
            
            try:
                # Call local Llama3 via Ollama
                response = ollama.generate(model=self.model, prompt=prompt)
                
                if response.get('response'):
                    return response['response'].strip()
            except Exception as e:
                print(f"[WARNING] Local LLM Generation failed: {e}. Falling back to rule-based generation.")

        url_note = "Suspicious URL submitted." if url != "None provided" else "No URL evidence submitted."
        return (
            f"Complaint indicates a {category} pattern with {risk_level} priority. "
            f"Reported exposure is Rs. {amount:,.0f}, with indicators including {keywords}. "
            f"{url_note} Recommended actions: preserve evidence, verify beneficiary trail, and contact the citizen for transaction chronology."
        )

@lru_cache(maxsize=1)
def get_summary_generator() -> SummaryGenerator:
    return SummaryGenerator()