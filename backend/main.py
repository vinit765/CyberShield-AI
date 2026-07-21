from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse  # Added for correct error handling
from pydantic import BaseModel              # Added for FieldNotes data validation

from api.config import settings
from database.db import init_database
from database.seed import seed_database
from routes.auth import router as auth_router
from routes.complaints import router as complaints_router
from routes.dashboard import router as dashboard_router
from routes.intelligence import router as intelligence_router
from routes.officers import router as officers_router

# AI Engine Imports
from ai.rag_chat import ask_legal_copilot 
from ai.case_analyzer import analyze_field_notes # New import for the FIR Drafter

# Data validation model for incoming field notes
class FieldNotes(BaseModel):
    notes: str

def create_app() -> FastAPI:
    init_database()
    seed_database()

    app = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description="AI-powered cybercrime complaint intelligence platform for investigation support.",
    )

    # Ensure local Next.js origins are allowed if config is empty
    origins = settings.cors_origins if settings.cors_origins else [
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ]

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "service": settings.app_name}

    # --- THE LEGAL COPILOT API ENDPOINT ---
    @app.get("/intelligence/chat")
    async def chat_with_legal_copilot(query: str):
        try:
            # Pass the officer's question to your RAG engine
            answer = ask_legal_copilot(query)
            
            # Return the generated answer to the frontend
            return {"answer": answer}
            
        except Exception as e:
            print(f"Error in Legal Copilot: {e}")
            # Use JSONResponse to properly pass the 500 code to Next.js
            return JSONResponse(
                status_code=500,
                content={"answer": f"System Error: Failed to generate legal advice: {str(e)}"}
            )
    # ------------------------------------------

    # --- THE NEW AI FIELD NOTE ANALYZER ENDPOINT ---
    @app.post("/api/intelligence/analyze-notes")
    async def process_notes(request: FieldNotes):
        try:
            result = analyze_field_notes(request.notes)
            
            if "error" in result:
                return JSONResponse(
                    status_code=500, 
                    content={"error": result["error"]}
                )
            return result
        except Exception as e:
            print(f"Error in Case Analyzer: {e}")
            return JSONResponse(
                status_code=500, 
                content={"error": "System Error: Failed to process field notes."}
            )
    # ------------------------------------------

    app.include_router(auth_router, prefix=settings.api_prefix)
    app.include_router(officers_router, prefix=settings.api_prefix)
    app.include_router(complaints_router, prefix=settings.api_prefix)
    app.include_router(dashboard_router, prefix=settings.api_prefix)
    app.include_router(intelligence_router, prefix=settings.api_prefix)
    
    return app


app = create_app()