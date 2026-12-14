# MedAccess M+ — Clinical Intelligence, 3D Anatomy & Live Emergency Network

**Live Application:** https://med-access-n5bs.vercel.app/

[![Live Frontend](https://img.shields.io/badge/Live%20App-Vercel-0066FF?style=for-the-badge&logo=vercel)](https://med-access-n5bs.vercel.app/)
[![Backend API](https://img.shields.io/badge/API%20Gateway-Render-0F2958?style=for-the-badge&logo=render)](https://medaccess-dlc0.onrender.com/health)
[![AI Engine](https://img.shields.io/badge/ML%20%26%20AI%20Engine-FastAPI-0D7377?style=for-the-badge&logo=fastapi)](https://medaccess-2-4zjp.onrender.com/)
[![Maps](https://img.shields.io/badge/Maps%20%26%20Routing-OpenStreetMap%20%2B%20OSRM-111315?style=for-the-badge)](#3-real-time-geospatial--dispatch-architecture)

**MedAccess M+** is a full-stack clinical intelligence, 3D anatomical exploration, and real-time emergency healthcare platform. It combines an ensemble machine-learning triage engine, multimodal prescription PDF/image analysis (`google-genai`), continuous vital-sign risk stratification, Three.js interactive 3D organ/nerve dissection, and zero-key OpenStreetMap + OSRM live hospital, pharmacy, and ambulance dispatch mapping.

---

## 1. Live Production Endpoints

| Service | Platform | URL | Role |
| --- | --- | --- | --- |
| **Web Client (`frontend/`)** | Vercel | https://med-access-n5bs.vercel.app/ | React 18 + Vite clinical UI, 3D WebGL stage, Leaflet maps, GIS OAuth |
| **API Gateway (`backend/`)** | Render | https://medaccess-dlc0.onrender.com/health | Express REST API, JWT/Google OAuth, SSE streams, OSM/OSRM proxy |
| **ML & AI Engine (`ai-service/`)** | Render | https://medaccess-2-4zjp.onrender.com/ | FastAPI disease classifier, multi-output risk GBR, Gemini 2.5 Flash |

---

## 2. System Design & High-Level Architecture

MedAccess follows a **decoupled 3-tier microservice architecture** separating UI rendering, real-time geospatial/auth orchestration, and Python ML/LLM inference.

```mermaid
flowchart TB
    subgraph Client["Presentation Tier — Vercel (React 18 + Vite)"]
        UI["Clinical UI (Home, 3D Anatomy, BioSync Portal, Hospitals, Emergency, AI Expert)"]
        Ctx["ClinicalStateContext (Live Vitals, Symptoms, Risk Profile)"]
        Stage["Anatomy3DStage (Studio HD 3D + Three.js WebGL + SVG Cutaways)"]
        Map["MapComponent (Leaflet + OSM Tiles + OSRM Route Polyline)"]
        GIS["Google Identity Services Button"]
    end

    subgraph Gateway["API Gateway & Real-Time Layer — Render (Node.js + Express)"]
        Auth["Auth & OAuth Controller (JWT + Google tokeninfo)"]
        OSM["osmService (Nominatim Bounded jsonv2 + Overpass Promise.any + 5m Cache)"]
        SSE["SSE Event Streams (/hospitals/stream, /ambulances/stream)"]
        AIProxy["AI Gateway (/api/ai/*)"]
        DBMode["Hybrid Persistence (MongoDB Atlas + In-Memory Fallback)"]
    end

    subgraph AI["Clinical ML & Multimodal AI Tier — Render (Python + FastAPI)"]
        Classifier["Calibrated Disease Classifier (67 Conditions x 268 Symptoms)"]
        RiskGBR["Multi-Output GradientBoostingRegressor (Vital Risk Scoring)"]
        RxParser["Multimodal Document Analyzer (PDF/Image -> Vitals + Rx)"]
        Gemini["Google Gemini 2.5 Flash (google-genai SDK)"]
    end

    subgraph External["External Open & Cloud Services"]
        Nominatim["OpenStreetMap Nominatim & Overpass Mirrors"]
        OSRM["Project OSRM Road Routing Engine"]
        OSMTiles["OpenStreetMap Tile CDN (tile.openstreetmap.org)"]
        GoogleAuth["oauth2.googleapis.com/tokeninfo"]
        Atlas["MongoDB Atlas Cluster"]
    end

    UI --> Ctx
    UI --> Stage
    UI --> Map
    UI --> GIS
    Map -->|"Free raster tiles"| OSMTiles

    Client -->|"HTTPS JSON / FormData / EventSource"| Gateway
    Auth --> GoogleAuth
    Auth --> DBMode
    DBMode <--> Atlas

    OSM --> Nominatim
    OSM --> OSRM
    SSE -->|"Push bed & dispatch updates"| Client

    AIProxy --> AI
    Classifier --> Gemini
    RxParser -->|"types.Part.from_bytes"| Gemini
    RxParser -->|"Auto-sync HR, BP, SpO2, Glucose, Weight, Height"| Ctx
```

### Design Principles
- **Zero Paid Map Dependency:** Eliminates Google Maps/Places billing by combining **OpenStreetMap raster tiles**, **Nominatim bounded `jsonv2` (`extratags=1`)**, a fast **4.5s `Promise.any` Overpass mirror race**, and **OSRM driving polylines**.
- **Shared Reactive Clinical State (`ClinicalStateContext`):** Updating a vital sign manually, syncing a fitness app, uploading a prescription PDF, or running symptom triage propagates across the **BioSync Analytics dashboard** and **3D Anatomy AI Analyzer** dynamically.
- **Resilient Hybrid Persistence (`backend/config/db.js`):** Connects to MongoDB Atlas when available and drops into an in-memory JWT + live override store cleanly if Atlas is unreachable, preventing downtime.
- **Self-Healing ML Runtime (`ai-service/main.py`):** Smoke-tests serialized `.pkl` artifacts against the container's Python/`scikit-learn` runtime on boot; if a cross-version unpickle mismatch occurs (e.g., `_loss`), automatically rebuilds compatible artifacts in ~1–2 seconds before serving traffic.
- **Strict Route Protection (`ProtectedRoute.jsx`):** Only the landing page (`/`) and authentication routes (`/login`, `/register`, `/pharmacy-login`, `/pharmacy-register`) are publicly accessible; all clinical, diagnostic, map, and admin portals enforce sign-in and redirect back to the requested route.

---

## 3. Real-Time Geospatial & Dispatch Architecture

```mermaid
sequenceDiagram
    participant U as User Browser (Leaflet)
    participant B as Express API (osmService)
    participant N as OSM Nominatim / Overpass
    participant R as OSRM Routing API

    U->>B: GET /api/hospitals/nearby & /api/pharmacies/nearby
    B->>B: Check 5-min spatial cache & in-flight deduplication map
    alt Cache Miss
        B->>N: Bounded jsonv2 query (extratags=1, addressdetails=1)
        N-->>B: Real facilities, coordinates, phones, specialties
        opt < 4 Results
            B->>N: Parallel Promise.any Overpass query (4.5s timeout)
        end
    end
    B-->>U: Enriched hospitals + pharmacies + EMS stations
    U->>B: POST /api/ambulances/dispatch
    B->>R: Driving route from EMS station to patient lat/lng
    R-->>B: Distance, ETA, full GeoJSON coordinate polyline
    B-->>U: Dispatch record + live SSE broadcast
    U->>U: Animate ambulance marker along OSRM road route
```

### Data Transparency (`Verified Live` vs `Est.`)
- **Live & Real:** Hospital names, addresses, coordinates, emergency tags, specialties, phones, pharmacies (`Rx`), ambulance station locations, and OSRM road routes are fetched live from OpenStreetMap and Project OSRM.
- **Estimated vs Verified Capacity:** Public OpenStreetMap feeds do not publish live hospital bed occupancy. Facilities without a hospital-admin override are transparently badged **`OSM • Est. Cap.`** (`~Beds` / `~ICU`), whereas facilities updated via `PUT /api/hospitals/:id/availability` or MongoDB hospital records display **`Verified Live`** and push immediately over Server-Sent Events (`/api/hospitals/stream`).

---

## 4. Machine Learning & Multimodal AI Pipeline

```mermaid
flowchart LR
    Symptoms["Symptom Input (Synonym + Exact Match)"] --> Ensemble["4-Model Soft-Voting Ensemble (LR + MLP + LightGBM + XGBoost)"]
    Ensemble --> Top5["Top-5 Differential Predictions + Urgency + Margin Certainty"]
    Top5 --> Gemini1["Gemini 2.5 Flash Synthesis (Anatomy & ER Red Flags)"]

    Vitals["8 Continuous Vitals (Age, HR, Sys/Dia BP, SpO2, Glucose, Steps, Symptoms)"] --> GBR["Multi-Output GradientBoostingRegressor"]
    GBR --> Risks["CV Risk %, Neuro Risk %, Metabolic Risk %, Composite Score, Organ Scores"]

    Doc["Prescription / Lab PDF or Image"] --> GeminiMM["Gemini 2.5 Flash Multimodal (Part.from_bytes)"]
    GeminiMM --> Extracted["Classification + Medications + Extracted Vitals -> BioSync Sync"]
```

### Multi-Architecture Disease Benchmark ([`ml_benchmark.json`](ai-service/ml_benchmark.json))
Evaluated on `67` clinical conditions across `268` symptoms (`17,420` stratified samples with hallmark dropout and comorbidity noise):

| Model Architecture | Top-1 Acc | Top-3 Acc | Top-5 Acc | Macro-F1 | Log-Loss | Train Time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Logistic Regression | 99.63% | 100.0% | 100.0% | 99.63% | 0.0333 | 0.69s |
| Random Forest | 96.64% | 99.37% | 99.63% | 96.65% | 1.1078 | 1.24s |
| Extra Trees | 93.66% | 97.79% | 98.31% | 93.80% | 1.1356 | 1.68s |
| Neural Network (MLP) | 99.54% | 100.0% | 100.0% | 99.54% | 0.0215 | 5.86s |
| LightGBM | 99.31% | 99.89% | 99.97% | 99.31% | 0.0302 | 8.11s |
| XGBoost | 99.31% | 99.91% | 99.94% | 99.31% | 0.0259 | 10.06s |
| **MedAccess Soft-Voting Ensemble (`LR + MLP + LGBM + XGB`)** | **99.48%** | **100.0%** | **100.0%** | **99.48%** | **0.0219** | **27.62s** |

- **Vital-Sign Risk Stratification (`MultiOutputRegressor(GradientBoostingRegressor)`):** Mean $R^2 = \mathbf{0.9397}$ across `6,000` continuous patient telemetry records.

---

## 5. Key Platform Capabilities

- **3D Interactive Anatomy & Nerve Dissection (`/interactive-anatomy`):**
  - Covers **Neurology, Cardiology, Pulmonology, Hepatology, Nephrology, Gastroenterology, and Orthopedics**.
  - Supports **Studio HD 3D** (tilt + anatomical hotspots), **WebGL Neural**, **Solid 3D**, and **Mesh** modes via Three.js (`Anatomy3DStage.jsx`).
  - Explodes organs into discrete anatomical partitions with non-overlapping left/right cranial & autonomic nerve callouts, custom tissue/histology cutaway panels (`TissueCutawayPanel.jsx`), and live Gemini clinical field lookups.
- **BioSync Patient Portal (`/patient-portal`):**
  - Dynamic **Neural Activity**, **Brain Symmetry**, **Hippocampal Volume**, **Gray Matter**, and **Composite Health Score** powered by the live ML risk model.
  - Self-service sliders for **Weight (kg)**, **Height (cm)** (auto-calculated **BMI**), **BP**, **Heart Rate**, **SpO2**, **Glucose**, and **Age**.
  - One-click telemetry sync from **Apple Health**, **Google Fit**, **Fitbit**, and **Garmin**.
  - Built-in **Digital Prescription Generator (`DigitalRxGenerator.jsx`)** with **Print / Save PDF**, **Copy Rx JSON**, and direct order links to **Tata 1mg**, **PharmEasy**, **Apollo 24|7**, and **Netmeds**.
- **Diagnostic Expert & Multimodal Prescription AI (`/ai-assistant`):**
  - **Symptom Triage:** Multi-symptom classifier returning top differential conditions, urgency, specialist, affected structures, and Gemini clinical synthesis.
  - **Prescription & Report PDF/Image Analyzer:** Direct multimodal extraction via Gemini `types.Part.from_bytes` (no local Tesseract binary required) with automatic syncing of extracted vitals back into BioSync.
- **Live Hospital, Pharmacy & EMS Dispatch Network (`/hospitals`, `/pharmacies`, `/emergency`):**
  - City geocoding across any global location via Nominatim, toggleable **Hospital (`H`)**, **Pharmacy (`Rx`)**, and **Ambulance (`AMB`)** map pins, live SSE bed updates, and animated OSRM road dispatch tracking.
- **Authentication, Google OAuth & Role Portals (`/login`, `/register`, `/hospital-admin`, `/pharmacy-admin`):**
  - Email/password JWT auth + **Google Identity Services (`Continue with Google`)** verified server-side against `oauth2.googleapis.com/tokeninfo`.
  - Protected routes across the entire app plus Hospital Admin and Pharmacy Admin management dashboards.

---

## 6. Repository Structure

```text
MedAccess/
├── render.yaml                         # Render blueprint for medaccess-ai + medaccess-backend
├── ai-service/                         # Python 3 / FastAPI ML & Gemini Engine
│   ├── main.py                         # API server, self-healing model loader, /predict, /risk-score, /medical-info
│   ├── train_model.py                  # Dataset generator, 6-model benchmark trainer, risk GBR trainer
│   ├── report_analyzer.py              # Multimodal PDF/image prescription & lab parser (google-genai)
│   ├── requirements.txt                # fastapi, uvicorn, scikit-learn, xgboost, lightgbm, google-genai
│   ├── ml_benchmark.json               # Held-out evaluation metrics across 6 architectures + ensemble
│   └── disease_metadata.json           # Clinical metadata (urgency, structures, specialist, diagnostics)
├── backend/                            # Node.js / Express API Gateway
│   ├── server.js                       # Express app, dynamic CORS (Vercel + localhost), /health
│   ├── config/db.js                    # MongoDB Atlas connector with in-memory fallback mode
│   ├── services/osmService.js          # Nominatim + Overpass Promise.any + OSRM routing + spatial cache
│   ├── controllers/
│   │   ├── authController.js           # JWT + Google ID token verification + hybrid user store
│   │   ├── hospitalController.js       # Nearby hospitals, geocode, OSRM route, SSE /stream, availability updates
│   │   ├── ambulanceController.js      # Nearby EMS units, OSRM live dispatch, SSE /stream
│   │   ├── pharmacyController.js       # Live OSM pharmacies & Gemini medicine analysis
│   │   └── aiController.js             # Proxy bridge to FastAPI AI service
│   ├── routes/                         # Modular Express route handlers
│   └── models/                         # Mongoose schemas (User, Ambulance, Appointment, BloodRequest, etc.)
└── frontend/                           # React 18 + Vite + Tailwind CSS Client
    ├── vercel.json                     # SPA rewrite + Cross-Origin-Opener-Policy header for GIS popups
    └── src/
        ├── App.jsx                     # Route table with ProtectedRoute + global Back to Home navigation
        ├── context/
        │   ├── AuthContext.jsx         # Auth session & token persistence
        │   ├── ClinicalStateContext.jsx# Shared vitals, symptoms, diagnosis & live ML risk profile
        │   └── LocationContext.jsx     # Browser geolocation context
        ├── services/
        │   ├── api.js                  # Auto-resolving API base URL (localhost vs Render) + interceptors
        │   ├── authService.js          # Auth, OAuth, hospital, pharmacy, donor & report API clients
        │   └── mapService.js           # Distance & OSM navigation helpers
        ├── components/
        │   ├── Anatomy3DStage.jsx      # Studio HD 3D + Three.js WebGL organ & nerve partition viewer
        │   ├── TissueCutawayPanel.jsx  # System-specific 3D cutaway & SVG histology schematics
        │   ├── MapComponent.jsx        # Leaflet OpenStreetMap viewer with OSRM polylines & Rx/H/AMB pins
        │   ├── DigitalRxGenerator.jsx  # Digital Rx builder, Print/PDF, and delivery app deep links
        │   ├── GoogleSignInButton.jsx  # Google Identity Services client button
        │   ├── ProtectedRoute.jsx      # Route guard preserving destination redirect
        │   ├── SymptomChecker.jsx      # Interactive ML symptom selector & triage UI
        │   ├── ReportAnalyzer.jsx      # Prescription PDF/image upload + BioSync vital auto-sync
        │   └── Navbar.jsx / Chatbot.jsx / ClinicalCharts.jsx / HospitalCard.jsx
        └── pages/                      # Home, InteractiveAnatomy, PatientPortal, AIAssistant, Hospitals, Emergency, Auth, Admins
```

---

## 7. API Reference Summary

### Node Gateway (`https://medaccess-dlc0.onrender.com`)
- `GET /health` — Server status, active DB mode (`mongodb` or `in-memory-fallback`), Google OAuth status.
- `POST /api/auth/register` • `POST /api/auth/login` • `POST /api/auth/oauth/google` • `GET /api/auth/profile`
- `GET /api/hospitals/nearby` • `GET /api/hospitals/geocode` • `GET /api/hospitals/route` • `GET /api/hospitals/stream` (SSE) • `PUT /api/hospitals/:id/availability`
- `GET /api/pharmacies/nearby` • `GET /api/ambulances/nearby` • `POST /api/ambulances/dispatch` • `GET /api/ambulances/stream` (SSE)
- `GET /api/ai/status` • `POST /api/ai/risk-score` • `POST /api/ai/diagnose` *(Auth)* • `POST /api/ai/analyze-report` *(Auth)* • `POST /api/ai/medical-info` • `POST /api/ai/chat`

### Python AI Engine (`https://medaccess-2-4zjp.onrender.com`)
- `GET /` — Model & Gemini readiness status
- `GET /benchmarks` • `GET /symptoms`
- `POST /predict` — Ensemble disease differential + Gemini clinical synthesis
- `POST /risk-score` — Continuous CV, Neuro, Metabolic & Composite organ scores
- `POST /medical-info` — Structured anatomical/nerve JSON synthesis
- `POST /analyze-report` — Multimodal prescription PDF/image classification & vital extraction

---

## 8. Environment Variables Reference

| Service | Variable | Required | Description |
| --- | --- | --- | --- |
| `ai-service/.env` | `GEMINI_API_KEY` | Yes | Google Gemini API key for multimodal Rx OCR & clinical synthesis |
| `backend/.env` | `PORT` | Yes | Server port (`5000`) |
| `backend/.env` | `JWT_SECRET` | Yes | Secret for signing session JWTs |
| `backend/.env` | `AI_SERVICE_URL` | Yes | URL of `ai-service` (no trailing slash) |
| `backend/.env` | `FRONTEND_URL` | Yes | Allowed frontend origin (e.g. `https://med-access-n5bs.vercel.app`) |
| `backend/.env` | `GOOGLE_CLIENT_ID` | Optional | Google OAuth 2.0 Web Client ID for `Sign in with Google` |
| `backend/.env` | `MONGODB_URI` | Optional | MongoDB Atlas URI (falls back cleanly to in-memory mode if omitted) |
| `frontend/.env` | `VITE_API_URL` | Optional | Backend `/api` base URL (auto-targets Render in production if omitted) |
| `frontend/.env` | `VITE_GOOGLE_CLIENT_ID` | Optional | Google OAuth 2.0 Web Client ID matching backend `GOOGLE_CLIENT_ID` |

---

## 9. Local Development Setup

```bash
# 1. Start AI & ML Service (http://127.0.0.1:8000)
cd ai-service
pip install -r requirements.txt
# Configure ai-service/.env with GEMINI_API_KEY
python train_model.py        # Optional: re-run full benchmark & generate .pkl artifacts
uvicorn main:app --host 127.0.0.1 --port 8000

# 2. Start Backend API Gateway (http://localhost:5000)
cd ../backend
npm install
# Configure backend/.env (PORT=5000, JWT_SECRET, AI_SERVICE_URL=http://127.0.0.1:8000, FRONTEND_URL=http://127.0.0.1:5173)
node server.js

# 3. Start Frontend Dev Server (http://127.0.0.1:5173)
cd ../frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

---

> **Clinical Disclaimer:** MedAccess M+ is an educational & clinical decision-support system. Predictions, 3D anatomical overlays, and automated document extractions do not constitute a medical diagnosis. Always consult a licensed physician or call emergency medical services in urgent situations.
