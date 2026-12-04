# CivicAI — System Architecture & AI/ML Design

## 1. High-Level Architecture

CivicAI follows a clean **3-tier decoupled microservice architecture**:

```
┌────────────────────────┐      REST + JWT       ┌──────────────────────────┐      HTTP JSON / Multipart      ┌──────────────────────────┐
│   React + Vite SPA     │ ◄───────────────────► │  Node.js + Express API   │ ◄─────────────────────────────► │  Python FastAPI AI/ML    │
│  Tailwind + Recharts   │                       │  RBAC, Multer, Services  │                                 │  Scikit-learn + Pillow   │
│  Leaflet OpenStreetMap │                       │  Mongoose ODM            │                                 │  TF-IDF + Cosine + Geo   │
└────────────────────────┘                       └────────────┬─────────────┘                                 └──────────────────────────┘
                                                              │
                                                              ▼
                                                 ┌──────────────────────────┐
                                                 │        MongoDB 8         │
                                                 │ Users, Complaints, Depts │
                                                 │ StatusHistory, Notifs    │
                                                 └──────────────────────────┘
```

### Design Principles
1. **Separation of Concerns**: Frontend handles UI/UX, mapping, and charting; Node/Express handles authentication, RBAC security, file uploads, business workflows, and MongoDB persistence; FastAPI handles NLP/ML inference and geospatial duplicate detection.
2. **Graceful Degradation**: If the Python FastAPI service is temporarily offline, `backend/src/services/aiService.js` seamlessly falls back to a transparent JavaScript keyword/Jaccard baseline (`js-fallback-v1`) so citizen reporting never stalls.
3. **Sample vs Live Data Transparency**: Seeded demonstration records carry `isSampleData: true` while real user submissions carry `isSampleData: false`, surfaced visibly across all dashboards.

---

## 2. AI / ML Pipeline Details (`ai-service/`)

### A. Complaint Category Classification
- **Dataset**: `ai-service/data/civic_complaints_dataset.csv` containing labeled complaints across 6 municipal categories:
  - `Road Damage`
  - `Garbage`
  - `Water Leakage`
  - `Streetlight`
  - `Drainage`
  - `Public Infrastructure`
- **Model**: `TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, stop_words='english')` + `LogisticRegression(class_weight='balanced', C=3.0)`.
- **Explainability**: By multiplying TF-IDF input weights by the predicted class coefficients (`clf.coef_[class_idx]`), the API extracts the exact top contributing n-gram keywords (`keywords`) for every prediction.
- **Validation**: Evaluated via 5-fold Stratified Cross-Validation (`accuracy`, `macro F1`, per-class F1) stored in `ai-service/artifacts/metrics.json`.

### B. Image Feature Analysis (`image_analyzer.py`)
- Uses `Pillow` and `NumPy` to inspect uploaded images for luminance, dark-scene ratio, edge gradient density, asphalt greyness, murky tone, and water reflectance.
- Outputs interpretable `visualSignals` and applies soft probability fusion (`fusionApplied`) alongside the NLP classifier.
- *Upgrade Path*: Replace `analyze_image_bytes()` with a fine-tuned MobileNetV2 / EfficientNet-B0 PyTorch or TensorFlow model trained on labeled road/waste/streetlight photographs.

### C. Hybrid Priority Prediction
- Combines:
  1. Trained `priority_model.joblib` probability expectation (`High` / `Medium` / `Low`)
  2. Category baseline urgency weight (`CATEGORY_URGENCY_BASE`)
  3. Configurable safety hazard rules (`CRITICAL_HAZARD_RULES`, `MEDIUM_URGENCY_RULES`, `LOW_URGENCY_DAMPENERS` in `app/config.py`) — e.g., `open manhole`, `live wire`, `sparking`, `hospital`, `school`, `raw sewage`, `burst`.
- Outputs `predictedPriority` (`High`, `Medium`, `Low`), numeric `priorityScore` (0–100), and human-readable `priorityReasons`.

### D. Duplicate Complaint Detection (`/detect-duplicates`)
- Computes **TF-IDF (1,2-gram) cosine similarity** across active complaints in the database.
- Computes **Haversine geospatial distance** (in meters) between `(latitude, longitude)` pairs.
- Flags potential duplicates when composite similarity + proximity exceeds `DUPLICATE_SIMILARITY_THRESHOLD` within `DUPLICATE_RADIUS_METERS` (default `500m`), returning similarity breakdown and distance in meters to the Admin Duplicate Monitor.

### E. Retraining & Improving the Model
1. Append newly verified admin-reviewed complaints to `ai-service/data/civic_complaints_dataset.csv`.
2. Run `python -m app.ml.trainer` inside `civicai/ai-service/` OR send `POST http://localhost:8000/retrain`.
3. Updated `.joblib` artifacts and `metrics.json` are generated automatically.

---

## 3. Database Schema (MongoDB + Mongoose)

1. **`User`**: `name`, `email`, `passwordHash` (bcrypt), `role` (`citizen | admin | officer`), `department` (ref `Department`), `phone`, `address`.
2. **`Department`**: `name`, `code`, `description`, `categoriesHandled`, `slaHours`, `headOfficerName`, `contactEmail`.
3. **`Complaint`**: `complaintId` (`CIV-YYYY-XXXX`), `citizen` (ref `User`), `title`, `description`, `imageUrl`, `category`, `priority`, `location` (`address`, `area`, `latitude`, `longitude`), `assignedDepartment`, `assignedOfficer`, `status`, `aiMetadata`, `possibleDuplicates`, `duplicateStatus`, `resolutionDetails`, `isSampleData`.
4. **`ComplaintStatusHistory`**: `complaint` (ref `Complaint`), `status`, `remarks`, `updatedBy`, `updatedByName`, `updatedByRole`, `timestamp`.
5. **`Notification`**: `user` (ref `User`), `complaint` (ref `Complaint`), `complaintId`, `title`, `message`, `type`, `isRead`.

---

## 4. Security & Role-Based Access Control (RBAC)

- **Authentication**: Stateless JWT (`Bearer <token>`) verified by `protect` middleware; passwords hashed with `bcryptjs` (salt rounds = 10).
- **Public Registration Hardening**: `/api/auth/register` always assigns `role: 'citizen'`, ignoring any client-supplied role.
- **Data Isolation**:
  - `citizen`: Can only list and view complaints where `citizen === req.user._id`.
  - `officer`: Can only list, view, and update complaints where `assignedDepartment === req.user.department`.
  - `admin`: Full visibility, department/officer assignment, AI prediction review, duplicate confirmation/dismissal, and analytics.
- **File Upload Validation**: Multer enforces MIME & extension whitelist (`jpg`, `jpeg`, `png`, `webp`) and 5MB size limit.
