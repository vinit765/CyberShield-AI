# CyberShield Legal AI

An intelligence-driven cybercrime triage and legal decision-support system built for law enforcement. It securely processes unstructured digital evidence, analyzes threat levels, and maps offenses directly to the Bharatiya Nyaya Sanhita (BNS) 2023 and IT Act frameworks to accelerate police investigations.

## 🚀 Key Features & Platform Modules

* **Local OCR Evidence Extraction:** Utilizes EasyOCR to instantly parse and extract verbatim text from uploaded evidence, such as fake notices or chat screenshots. Includes a custom algorithmic translation engine that deciphers obfuscated characters and mixed-script numerals.
* **Agentic Triaging & Risk Scoring Engine:** Employs a local Ollama (Llama 3) deployment to semantically analyze unstructured victim narratives alongside extracted image text. It dynamically calculates financial exposure and assigns localized threat scores.
* **Domain-Restricted Legal Copilot (RAG):** An interactive intelligence assistant powered by ChromaDB vector embeddings. It cross-references case facts strictly against the Bharatiya Nyaya Sanhita (BNS) 2023 and the Information Technology (IT) Act to provide instant, contextual legal mapping.
* **Strict Investigation Guardrails:** Implements highly robust, hardcoded prompt boundaries that aggressively reject out-of-scope user queries (e.g., casual conversation, programming requests) to ensure the AI remains exclusively focused on cyber forensics.
* **Automated FIR & Briefing Generator:** Correlates the digital evidence trail with predictive behavioral threat modeling to auto-draft comprehensive First Information Reports (FIRs), complete with precise penal sections and recommended immediate forensic actions.
* **Officer Dashboard & Case Management:** A secure frontend interface featuring live SQLite integration. It provides role-based access for officers to track incident timelines, manage case statuses, and generate actionable intelligence reports.

## 🛠️ Technology Stack

* **Frontend UI:** Next.js, React, Tailwind CSS
* **Backend API:** Python, FastAPI
* **Database Engine:** SQLite (Live relational data tracking, no static mocks)
* **AI & Machine Learning Core:** Ollama (Llama 3), ChromaDB (`nomic-embed-text`), EasyOCR

## 🚨 Threat Triaging System

The triage engine dynamically categorizes active cases into three priority tiers based on calculated risk (0-100 scale):

* **High Priority (70–100):** Critical threats (e.g., lakhs/crores in financial loss, "digital arrest," extortion). Requires immediate intervention, rapid bank account freeze mandates, and telecom preservation notices.
* **Medium Priority (40–69):** Moderate threats (e.g., e-commerce fraud, task/investment scams, identity theft). Schedules formal investigations and notice generation for IP/KYC logs.
* **Low Priority (0–39):** Informational or minor threats (e.g., unsuccessful phishing, zero financial loss, minor spam). Automated logging for intelligence clustering, trend analysis, and public awareness updates.

## ⚙️ Project Architecture Notes

* **Data Sovereignty:** Designed to process all sensitive citizen data locally on-device.
* **Seamless Pipeline:** Takes raw evidence files, runs OCR extraction, passes data through Llama 3 for reasoning, queries ChromaDB for legal provisions, and displays the structured output on a Next.js/FastAPI dashboard.
