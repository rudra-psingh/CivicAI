# CivicAI — Smart Civic Issue Reporting & Resolution System

**CivicAI** is a full-stack, AI-powered Smart City SaaS platform built as a B.Tech Computer Science Engineering Capstone Project. It enables citizens to report civic infrastructure issues with photos and interactive GPS pinpointing while using a Python FastAPI + Scikit-learn NLP/ML microservice to classify issues, score safety priority, detect geospatial duplicates, and route complaints to municipal departments.

---

## Key Features

### 1. Citizen Portal
- Secure registration & JWT authentication (`bcrypt` password hashing)
- Interactive **Report Issue** form with drag-and-drop photo upload, browser geolocation auto-detect, and click-to-pin **Leaflet + OpenStreetMap** map
- **Live AI Classification Preview** before submitting (predicted category, confidence score, explainable NLP keywords, priority score & reasoning, recommended department, and nearby duplicate warning)
- Dedicated confirmation page with unique Complaint ID (`CIV-YYYY-XXXX`)
- Personal dashboard with KPIs, interactive map, real-time notifications, and step-by-step **Status Timeline** (`Submitted -> Under Review -> Assigned -> In Progress -> Resolved / Rejected`)

### 2. Municipal Admin Command Center
- City-wide KPIs (Total, Pending, In Progress, Resolved, High Priority)
- **Recharts** visualizations: Complaint Trends area chart, Category Distribution pie chart, Monthly Statistics bar chart, and Department SLA performance table
- Search & multi-filter across category, priority, status, location, and data source (`Live Report` vs `Demo Seed`)
- Assign complaints to departments & officers, update statuses, and review/override AI classifications
- **AI Duplicate Complaint Monitor**: side-by-side comparison showing TF-IDF text similarity & GPS distance in meters, with Confirm Duplicate / Dismiss actions

### 3. Department Officer Desk
- Strictly isolated queue showing only complaints assigned to the officer's department
- Interactive map of department field locations
- Update field progress (`Assigned -> In Progress -> Resolved / Rejected`), add resolution remarks, and upload **Proof of Resolution** photographs

### 4. Python FastAPI AI/ML Microservice
- **NLP Category Classifier**: `TfidfVectorizer(ngram_range=(1,2))` + `LogisticRegression` trained on `ai-service/data/civic_complaints_dataset.csv` with 5-fold cross-validation metrics
- **Image Visual Cue Analyzer**: Uses `Pillow` & `NumPy` to inspect brightness, dark ratio, edge density, and surface tone cues alongside NLP text features
- **Hybrid Priority Prediction**: Combines ML priority probabilities with category weights and configurable critical hazard rules (`open manhole`, `live wire`, `hospital`, `school`, `raw sewage`, etc.)
- **Duplicate Detection**: TF-IDF cosine similarity + Haversine geospatial distance (`<= 500m`)

---

## Project Structure

```
/civicai
  /frontend          # React 18 + Vite + Tailwind CSS + Recharts + Leaflet
  /backend           # Node.js + Express + Mongoose + JWT + Multer
  /ai-service        # Python + FastAPI + Scikit-learn + Pillow
  /docs              # ARCHITECTURE.md & API.md
  .env.example
  README.md
```

---

## Prerequisites

- **Node.js** v20+ and **npm** v10+
- **Python** 3.10+ (with `pip`)
- **MongoDB** 6+ running locally on `mongodb://127.0.0.1:27017`
  *(Note: For effortless testing/viva demos when local MongoDB service isn't started, `backend` supports `MONGO_FALLBACK_MEMORY=true` using `mongodb-memory-server` automatically.)*

---

## Installation & Running Locally

Open **3 terminals** inside `civicai/`:

### Terminal 1 — Python FastAPI AI/ML Service (Port `8000`)
```bash
cd civicai/ai-service
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

python -m pip install -r requirements.txt
python -m app.ml.trainer
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
Verify AI service health: `http://localhost:8000/health` and interactive Swagger docs at `http://localhost:8000/docs`.

### Terminal 2 — Node.js + Express Backend (Port `5000`)
```bash
cd civicai/backend
cp .env.example .env
npm install
npm run seed   # Optional: server also auto-seeds on first startup if DB is empty
npm run dev
```
Verify backend health: `http://localhost:5000/api/health`.

### Terminal 3 — React + Vite Frontend (Port `5173`)
```bash
cd civicai/frontend
cp .env.example .env
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## Demo Accounts (Pre-Seeded)

| Role | Email | Password |
| --- | --- | --- |
| **Citizen** | `aarav.sharma@civicai.demo` | `Citizen@123` |
| **Citizen 2** | `priya.patel@civicai.demo` | `Citizen@123` |
| **Municipal Admin** | `admin@civicai.demo` | `Admin@123` |
| **Roads Officer** | `roads.officer@civicai.demo` | `Officer@123` |
| **Sanitation Officer** | `waste.officer@civicai.demo` | `Officer@123` |
| **Water Board Officer** | `water.officer@civicai.demo` | `Officer@123` |
| **Streetlight Officer** | `lights.officer@civicai.demo` | `Officer@123` |
| **Drainage Officer** | `drainage.officer@civicai.demo` | `Officer@123` |
| **Infra Officer** | `infra.officer@civicai.demo` | `Officer@123` |

*Sample demonstration records are explicitly marked with a `Demo Seed` badge, whereas new complaints submitted by users carry a `Live Report` badge.*

---

## Documentation
- [System Architecture & ML Pipeline](docs/ARCHITECTURE.md)
- [REST API & FastAPI Endpoints](docs/API.md)
