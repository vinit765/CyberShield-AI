# CyberShield AI Lite

CyberShield AI Lite is a production-style cybercrime complaint intelligence platform for secure local operation. It provides officer authentication, complaint intake, phishing analysis, OCR evidence extraction, scam classification, investigation tracking, and cyber intelligence dashboards without paid API dependencies.

## Stack

- Frontend: Next.js, TypeScript, Tailwind CSS, reusable ShadCN-style components, Recharts
- Backend: FastAPI, SQLite, local file upload handling
- Intelligence layer: scikit-learn, phishing heuristics, OCR with Tesseract, optional local transformer enrichment
- Authentication: local officer registration and login with signed access tokens

## Platform Modules

1. Officer authentication with session persistence
2. Complaint submission with URL and screenshot evidence
3. Phishing detection and threat scoring
4. OCR keyword extraction
5. Scam classification and summary generation
6. Investigation queue and report export
7. Dashboard analytics and cyber intelligence views

## API Routes

### Authentication
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Operations
- `GET /api/officers`
- `GET /api/complaints`
- `POST /api/complaints`
- `GET /api/complaints/{complaint_id}`
- `GET /api/complaints/export/csv`
- `GET /api/complaints/{complaint_id}/report`
- `GET /api/dashboard/overview`
- `GET /api/dashboard/recent-alerts`
- `GET /api/intelligence/summary`


Frontend URL: `http://localhost:3000`

## Operational Notes

- Seeded officer accounts and complaint records are created on first backend startup.
- New officer accounts can be registered from the sign-in flow.
- Protected frontend modules use the same local authentication service and token validation flow.
- OCR degrades gracefully when Tesseract is unavailable.
- Classification and summarization run locally.

## Review Flow

1. Register or sign in as an officer.
2. Open the dashboard and verify live metrics.
3. Submit a complaint with text, amount, URL, and screenshot evidence.
4. Review classification, phishing indicators, OCR keywords, and risk scoring.
5. Open the investigation and intelligence panels to inspect operational analytics.
