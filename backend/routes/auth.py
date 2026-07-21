from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from api.dependencies import require_current_officer
from database.db import create_officer, fetch_officer_by_email
from models.schemas import AuthResponse, LoginRequest, OfficerProfile, RegisterRequest, SessionResponse
from services.security import build_token_payload, create_access_token, hash_password, verify_password


router = APIRouter(prefix="/auth", tags=["auth"])


def _issue_auth_response(officer: dict) -> AuthResponse:
    token, expires_at = create_access_token(build_token_payload(officer))
    return AuthResponse(
        officer=OfficerProfile(**officer),
        access_token=token,
        expires_at=expires_at,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest) -> AuthResponse:
    existing = fetch_officer_by_email(payload.email.lower())
    if existing:
        raise HTTPException(status_code=409, detail="An officer account already exists for this email address.")

    officer = create_officer(
        name=payload.name.strip(),
        email=payload.email.lower().strip(),
        role=payload.role.strip(),
        unit=payload.unit.strip(),
        password_hash=hash_password(payload.password),
    )
    return _issue_auth_response(officer)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest) -> AuthResponse:
    officer = fetch_officer_by_email(payload.email.lower().strip())
    if not officer or not verify_password(payload.password, officer.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid officer credentials.")
    return _issue_auth_response(officer)


@router.get("/me", response_model=SessionResponse)
def get_session(officer: dict = Depends(require_current_officer)) -> SessionResponse:
    return SessionResponse(officer=OfficerProfile(**officer))
