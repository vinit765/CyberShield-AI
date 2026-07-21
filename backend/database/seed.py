from __future__ import annotations

from contextlib import closing
from database.db import get_connection, upsert_seed_officer
from services.security import hash_password

OFFICERS = [
    ("Inspector N. Patel", "n.patel@cybershield.local", "Inspector", "Ahmedabad Cyber Cell"),
    ("PSI R. Mehta", "r.mehta@cybershield.local", "PSI", "Rajkot Cyber Desk"),
    ("Analyst J. Trivedi", "j.trivedi@cybershield.local", "Analyst", "State Cyber Intelligence"),
    ("Operator S. Khan", "s.khan@cybershield.local", "Operator", "Fraud Response Unit"),
]

def seed_database() -> None:
    # 1. We ONLY seed the initial officer accounts so you can log into the dashboard.
    # The default password for these accounts will be 'CyberShield@123'
    seeded_password_hash = hash_password("CyberShield@123")
    for officer in OFFICERS:
        upsert_seed_officer(*officer, password_hash=seeded_password_hash)

    # 2. We have removed the loop that injects the SAMPLE_COMPLAINTS.
    # The database will now remain empty until you manually submit a real complaint via the UI.
    
    print("[SUCCESS] Database Seeded: Officer accounts created. Complaint tables are clean.")