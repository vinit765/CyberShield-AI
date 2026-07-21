from __future__ import annotations

import json
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from api.config import settings

_resolved_database_path: Path | None = None


def resolve_database_path() -> Path:
    global _resolved_database_path

    if _resolved_database_path is not None:
        return _resolved_database_path

    primary_path = Path(settings.database_path)
    fallback_path = primary_path.with_name("cybershield_runtime.db")

    last_error: Exception | None = None
    for candidate in (primary_path, fallback_path):
        candidate.parent.mkdir(parents=True, exist_ok=True)
        try:
            connection = sqlite3.connect(candidate, timeout=30)
            connection.execute("PRAGMA journal_mode = MEMORY")
            connection.execute("PRAGMA synchronous = NORMAL")
            connection.execute("CREATE TABLE IF NOT EXISTS __connection_probe (id INTEGER PRIMARY KEY)")
            connection.execute("DROP TABLE IF EXISTS __connection_probe")
            connection.commit()
            connection.close()
            _resolved_database_path = candidate
            return candidate
        except Exception as exc:  # pragma: no cover - environment-specific fallback
            last_error = exc

    if last_error:
        raise last_error
    raise RuntimeError("Unable to resolve a writable SQLite database path.")


def get_connection() -> sqlite3.Connection:
    database_path = resolve_database_path()
    database_path.parent.mkdir(parents=True, exist_ok=True)

    journal_path = database_path.with_name(f"{database_path.name}-journal")
    if journal_path.exists():
        try:
            journal_path.unlink()
        except OSError:
            pass

    connection = sqlite3.connect(database_path, timeout=30)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA journal_mode = MEMORY")
    connection.execute("PRAGMA synchronous = NORMAL")
    return connection


def ensure_column(conn: sqlite3.Connection, table_name: str, column_name: str, definition: str) -> None:
    existing_columns = {
        row["name"] for row in conn.execute(f"PRAGMA table_info({table_name})").fetchall()
    }
    if column_name not in existing_columns:
        conn.execute(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {definition}")


def init_database() -> None:
    try:
        _init_database_once()
    except sqlite3.OperationalError as exc:
        if "disk I/O error" not in str(exc):
            raise

        database_path = resolve_database_path()
        journal_path = database_path.with_name(f"{database_path.name}-journal")
        for path in (journal_path, database_path):
            if path.exists():
                try:
                    path.unlink()
                except OSError:
                    pass
        _init_database_once()


def _init_database_once() -> None:
    with closing(get_connection()) as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS officers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                role TEXT NOT NULL,
                unit TEXT NOT NULL,
                active INTEGER NOT NULL DEFAULT 1,
                password_hash TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL DEFAULT ''
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS complaints (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                investigation_id TEXT NOT NULL UNIQUE,
                citizen_name TEXT NOT NULL,
                complaint_text TEXT NOT NULL,
                suspicious_url TEXT,
                image_path TEXT,
                fraud_amount REAL NOT NULL,
                incident_type TEXT NOT NULL,
                scam_category TEXT NOT NULL,
                classification_confidence REAL NOT NULL,
                threat_score INTEGER NOT NULL,
                phishing_probability REAL NOT NULL,
                risk_level TEXT NOT NULL,
                summary TEXT NOT NULL,
                ai_insights_json TEXT NOT NULL,
                ocr_text TEXT NOT NULL DEFAULT '',
                suspicious_keywords_json TEXT NOT NULL,
                assigned_officer TEXT NOT NULL,
                status TEXT NOT NULL,
                location TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                severity TEXT NOT NULL,
                message TEXT NOT NULL,
                related_investigation_id TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        ensure_column(conn, "officers", "password_hash", "TEXT NOT NULL DEFAULT ''")
        ensure_column(conn, "officers", "created_at", "TEXT NOT NULL DEFAULT ''")
        conn.commit()


def row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {key: row[key] for key in row.keys()}


def parse_complaint_row(row: sqlite3.Row) -> dict[str, Any]:
    data = row_to_dict(row)
    data["classification_confidence"] = round(float(data["classification_confidence"]), 3)
    data["phishing_probability"] = round(float(data["phishing_probability"]), 3)
    data["fraud_amount"] = round(float(data["fraud_amount"]), 2)
    data["ai_insights_json"] = json.loads(data["ai_insights_json"])
    data["suspicious_keywords_json"] = json.loads(data["suspicious_keywords_json"])
    data["created_at"] = datetime.fromisoformat(data["created_at"])
    data["updated_at"] = datetime.fromisoformat(data["updated_at"])
    return data


def parse_officer_row(row: sqlite3.Row) -> dict[str, Any]:
    officer = row_to_dict(row)
    officer["active"] = bool(officer["active"])
    return officer


def insert_alert(title: str, severity: str, message: str, related_investigation_id: str) -> None:
    timestamp = datetime.now(timezone.utc).isoformat()
    with closing(get_connection()) as conn:
        conn.execute(
            """
            INSERT INTO alerts (title, severity, message, related_investigation_id, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (title, severity, message, related_investigation_id, timestamp),
        )
        conn.commit()


def insert_complaint(payload: dict[str, Any]) -> int:
    with closing(get_connection()) as conn:
        cursor = conn.execute(
            """
            INSERT INTO complaints (
                investigation_id,
                citizen_name,
                complaint_text,
                suspicious_url,
                image_path,
                fraud_amount,
                incident_type,
                scam_category,
                classification_confidence,
                threat_score,
                phishing_probability,
                risk_level,
                summary,
                ai_insights_json,
                ocr_text,
                suspicious_keywords_json,
                assigned_officer,
                status,
                location,
                created_at,
                updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload["investigation_id"],
                payload["citizen_name"],
                payload["complaint_text"],
                payload.get("suspicious_url"),
                payload.get("image_path"),
                payload["fraud_amount"],
                payload["incident_type"],
                payload["scam_category"],
                payload["classification_confidence"],
                payload["threat_score"],
                payload["phishing_probability"],
                payload["risk_level"],
                payload["summary"],
                json.dumps(payload["ai_insights_json"]),
                payload.get("ocr_text", ""),
                json.dumps(payload["suspicious_keywords_json"]),
                payload["assigned_officer"],
                payload["status"],
                payload["location"],
                payload["created_at"],
                payload["updated_at"],
            ),
        )
        conn.commit()
        return int(cursor.lastrowid)


def fetch_all_complaints() -> list[dict[str, Any]]:
    with closing(get_connection()) as conn:
        rows = conn.execute("SELECT * FROM complaints ORDER BY datetime(created_at) DESC").fetchall()
    return [parse_complaint_row(row) for row in rows]


def fetch_complaint_by_id(complaint_id: int) -> dict[str, Any] | None:
    with closing(get_connection()) as conn:
        row = conn.execute("SELECT * FROM complaints WHERE id = ?", (complaint_id,)).fetchone()
    return parse_complaint_row(row) if row else None


def fetch_officers() -> list[dict[str, Any]]:
    with closing(get_connection()) as conn:
        rows = conn.execute("SELECT * FROM officers WHERE active = 1 ORDER BY name ASC").fetchall()
    return [parse_officer_row(row) for row in rows]


def fetch_officer_by_email(email: str) -> dict[str, Any] | None:
    with closing(get_connection()) as conn:
        row = conn.execute("SELECT * FROM officers WHERE email = ?", (email,)).fetchone()
    return parse_officer_row(row) if row else None


def fetch_officer_by_id(officer_id: int) -> dict[str, Any] | None:
    with closing(get_connection()) as conn:
        row = conn.execute("SELECT * FROM officers WHERE id = ?", (officer_id,)).fetchone()
    return parse_officer_row(row) if row else None


def create_officer(name: str, email: str, role: str, unit: str, password_hash: str) -> dict[str, Any]:
    timestamp = datetime.now(timezone.utc).isoformat()
    with closing(get_connection()) as conn:
        cursor = conn.execute(
            """
            INSERT INTO officers (name, email, role, unit, active, password_hash, created_at)
            VALUES (?, ?, ?, ?, 1, ?, ?)
            """,
            (name, email, role, unit, password_hash, timestamp),
        )
        conn.commit()
        officer_id = int(cursor.lastrowid)
    officer = fetch_officer_by_id(officer_id)
    if not officer:
        raise RuntimeError("Officer record could not be loaded after creation.")
    return officer


def upsert_seed_officer(name: str, email: str, role: str, unit: str, password_hash: str) -> None:
    timestamp = datetime.now(timezone.utc).isoformat()
    with closing(get_connection()) as conn:
        conn.execute(
            """
            INSERT INTO officers (name, email, role, unit, active, password_hash, created_at)
            VALUES (?, ?, ?, ?, 1, ?, ?)
            ON CONFLICT(email) DO UPDATE SET
                name = excluded.name,
                role = excluded.role,
                unit = excluded.unit,
                active = 1,
                password_hash = CASE
                    WHEN officers.password_hash = '' THEN excluded.password_hash
                    ELSE officers.password_hash
                END,
                created_at = CASE
                    WHEN officers.created_at = '' THEN excluded.created_at
                    ELSE officers.created_at
                END
            """,
            (name, email, role, unit, password_hash, timestamp),
        )
        conn.commit()


def fetch_alerts(limit: int = 8) -> list[dict[str, Any]]:
    with closing(get_connection()) as conn:
        rows = conn.execute(
            "SELECT * FROM alerts ORDER BY datetime(created_at) DESC LIMIT ?",
            (limit,),
        ).fetchall()
    alerts = [row_to_dict(row) for row in rows]
    for alert in alerts:
        alert["created_at"] = datetime.fromisoformat(alert["created_at"])
    return alerts

def fetch_officer_metrics(officer_name: str) -> dict[str, int]:
    with closing(get_connection()) as conn:
        row = conn.execute(
            """
            SELECT 
                COUNT(CASE WHEN status = 'Open' THEN 1 END) as active_cases,
                COUNT(CASE WHEN status = 'Open' AND risk_level IN ('CRITICAL', 'HIGH') THEN 1 END) as risk_alerts
            FROM complaints 
            WHERE assigned_officer = ?
            """,
            (officer_name,)
        ).fetchone()
        
    return {
        "active_cases": row["active_cases"] if row and row["active_cases"] else 0,
        "risk_alerts": row["risk_alerts"] if row and row["risk_alerts"] else 0
    }

def update_complaint_status(complaint_id: int, new_status: str) -> bool:
    """Updates the status of a complaint and refreshes the updated_at timestamp."""
    timestamp = datetime.now(timezone.utc).isoformat()
    with closing(get_connection()) as conn:
        cursor = conn.execute(
            """
            UPDATE complaints 
            SET status = ?, updated_at = ?
            WHERE id = ?
            """,
            (new_status, timestamp, complaint_id),
        )
        conn.commit()
        return cursor.rowcount > 0