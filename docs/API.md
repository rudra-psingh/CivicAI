# CivicAI — REST API & AI Microservice Reference

Base URL (Backend): `http://localhost:5000/api`
Base URL (AI Service): `http://localhost:8000`

All protected backend endpoints require header:
`Authorization: Bearer <jwt_token>`

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new citizen account (`name`, `email`, `password`, optional `phone`, `address`). |
| `POST` | `/api/auth/login` | Public | Authenticate with `email` & `password`; returns `{ token, user }`. |
| `GET` | `/api/auth/me` | Protected | Get currently authenticated user profile & department info. |
| `PUT` | `/api/auth/profile` | Protected | Update `name`, `phone`, or `address`. |

---

## 2. Complaints (`/api/complaints`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/complaints/public-map` | Public | Non-sensitive summary & coordinates for the public Smart City map. |
| `POST` | `/api/complaints/preview-ai` | Protected | Run live AI category, priority, keyword, image & duplicate preview (`multipart/form-data` or JSON). |
| `POST` | `/api/complaints` | Citizen, Admin | Submit complaint (`title`, `description`, `address`, `area`, `latitude`, `longitude`, optional `image`). |
| `GET` | `/api/complaints` | Protected | Role-scoped complaint list. Supports filters: `category`, `priority`, `status`, `search`, `area`, `isSampleData`. |
| `GET` | `/api/complaints/:id` | Protected | Full complaint detail + chronological `ComplaintStatusHistory` (ownership/department enforced). |
| `PATCH` | `/api/complaints/:id/assign` | Admin | Assign `departmentId`, optional `officerId`, and `remarks`. |
| `PATCH` | `/api/complaints/:id/status` | Admin, Officer | Update `status`, `remarks`, and optional `proofImage` file (`multipart/form-data`). |
| `PATCH` | `/api/complaints/:id/ai-review` | Admin | Confirm or override AI `category` / `priority` with `reason`. |
| `GET` | `/api/complaints/duplicates/alerts` | Admin | List complaints flagged by AI duplicate detection. |
| `PATCH` | `/api/complaints/:id/duplicate` | Admin | Resolve duplicate flag (`action: "confirm_duplicate" | "dismiss"`). |

---

## 3. Departments, Analytics & Notifications

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/departments` | Protected | List all 6 municipal departments, assigned officers, and workload stats. |
| `GET` | `/api/analytics/dashboard` | Protected | Role-scoped KPIs, monthly trends, category/priority distributions, dept performance, and AI insights. |
| `GET` | `/api/notifications` | Protected | Retrieve latest 30 notifications and `unreadCount`. |
| `PATCH` | `/api/notifications/:id/read` | Protected | Mark single notification as read. |
| `PATCH` | `/api/notifications/read-all` | Protected | Mark all notifications for current user as read. |
| `GET` | `/api/health` | Public | Backend, MongoDB mode, and FastAPI AI connection status. |

---

## 4. Python FastAPI AI Service (`http://localhost:8000`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | AI service health, model version, and 5-fold CV accuracy. |
| `GET` | `/model-info` | Detailed training metrics, vocabulary size, and per-class F1 scores. |
| `POST` | `/retrain` | Retrain category and priority models from `data/civic_complaints_dataset.csv`. |
| `POST` | `/analyze` | Classify complaint JSON `{ title, description }` into category, priority, score, keywords, and department. |
| `POST` | `/analyze-upload` | Multipart form classification supporting optional uploaded image analysis. |
| `POST` | `/detect-duplicates` | Run TF-IDF cosine similarity + Haversine geospatial proximity check against existing complaints. |
| `POST` | `/analytics/insights` | Generate urban hotspots and automated operational recommendations from complaint records. |
