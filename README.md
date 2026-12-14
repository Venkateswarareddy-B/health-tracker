# HealthTrack AI v2

> **Your Health. Your Movement. Your AI Companion.**

A full-stack agentic AI healthcare & fitness intelligence platform combining real-time computer vision pose detection, activity tracking, an LangGraph multi-agent assistant, and AI-powered symptom assessment.

> ⚠️ **Medical Disclaimer**: HealthTrack AI is an educational prototype only. It is not a certified medical diagnostic tool and must never replace professional medical advice.

---

## Features

| Module | What it does |
|---|---|
| **AI Symptom Checker** | ML-powered symptom → condition assessment (scikit-learn, 11 conditions) |
| **Live Monitor** | Real-time webcam pose estimation via MediaPipe, posture classification, skeleton overlay |
| **Activity Tracking** | Records sitting/standing/walking/exercise sessions, daily & weekly summaries |
| **Health Analytics** | Recharts dashboards — activity breakdown, posture pie, active vs sitting area chart |
| **AI Assistant** | LangGraph multi-agent chat with 5 specialized agents, rule-based fallback |
| **Wellness Plans** | Generated daily wellness schedules personalized to your activity data |
| **Notifications** | In-app posture alerts, activity reminders, notification center with badge |
| **Assessment History** | Searchable, deletable localStorage-persisted assessment history |

---

## Architecture

```
Browser (React 18 SPA)
  ├── Zustand stores (activity, posture, agent, notifications)
  ├── TanStack Query (server state caching)
  ├── MediaPipe Pose Landmarker (runs locally — no video upload)
  └── Axios → FastAPI

FastAPI (Python 3.14)
  ├── /api/health · /api/symptoms · /api/predict · /api/model-info
  ├── /api/activity · /api/posture · /api/analytics
  └── /api/agent (chat · wellness-plan · status · notifications)
        └── LangGraph Workflow
              START → validate_input → route → [specialized agent] → validate_output → END
              Agents: Health | Activity | Posture | Symptom | Wellness
              Tools:  get_activity_summary · get_posture_summary · generate_wellness_plan · …

ML Pipeline
  dataset.csv → MultiLabelBinarizer → OneVsRestClassifier(LogisticRegression) → model.joblib
```

---

## Project Structure

```
health-tracker/
├── backend/
│   ├── app/
│   │   ├── agents/          # LangGraph nodes: graph.py, state, router, safety, 5 agents
│   │   ├── routes/          # api.py, activity.py, posture.py, analytics.py, agent.py
│   │   ├── schemas/         # Pydantic v2 models: prediction.py, agent_schemas.py
│   │   ├── services/        # ml_service.py, llm_service.py, data_store.py
│   │   ├── tools/           # activity_tools.py, posture_tools.py, wellness_tools.py, assessment_tools.py
│   │   └── main.py
│   ├── ml/
│   │   ├── dataset.csv      # ~160 synthetic symptom-condition records
│   │   ├── train.py         # Training script
│   │   └── artifacts/       # model.joblib, mlb.joblib, metrics.json
│   ├── tests/               # test_api.py (25) + test_new_routes.py (35) = 60 tests
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/      # AppShell.tsx, Sidebar.tsx (7-item nav, collapsible)
│   │   │   ├── ui/          # StatCard, Toast, Skeleton, ConfidenceBar, EmptyState, PageHeader, Disclaimer
│   │   │   ├── charts/      # ActivityBarChart, PosturePieChart
│   │   │   └── notifications/ # NotificationBell.tsx
│   │   ├── pages/           # Dashboard, SymptomChecker, Results, Monitor, Analytics, Assistant, History, About
│   │   ├── stores/          # activityStore, postureStore, agentStore, notificationStore (Zustand)
│   │   ├── hooks/           # usePoseDetection, usePredict, useAssessments, useToast
│   │   ├── services/        # api.ts (Axios, all endpoints)
│   │   ├── types/           # index.ts (all TypeScript interfaces)
│   │   ├── utils/           # cn, format, storage
│   │   └── test/            # 32 Vitest tests
│   ├── tailwind.config.js
│   └── package.json
│
├── .env.example
├── .gitignore
└── README.md
```

---

## ⚡ Quick Start

You need **two terminals** — one for the backend, one for the frontend.

---

## Terminal 1 — Backend

### Step 1: Install Python dependencies

```powershell
cd c:\health-tracker\backend
pip install -r requirements.txt
```

### Step 2: Train the ML model (first time only)

```powershell
python ml/train.py
```

Expected output:
```
[INFO] Loaded 160 records with 11 unique conditions
[INFO] Test Accuracy : 0.7812
[INFO] Model saved → backend/ml/artifacts/model.joblib
```

### Step 3: Start the API server

```powershell
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API is live at **http://localhost:8000**
Interactive docs: **http://localhost:8000/docs**

---

## Terminal 2 — Frontend

### Step 4: Install Node dependencies (first time only)

```powershell
cd c:\health-tracker\frontend
npm install --legacy-peer-deps
```

### Step 5: Start the dev server

```powershell
npm run dev
```

App is live at **http://localhost:5173**

> The Vite proxy forwards all `/api` requests to `http://localhost:8000` automatically — no manual CORS configuration needed during development.

---

## Running Tests

### Backend tests (60 tests)

```powershell
cd c:\health-tracker\backend
python -m pytest tests/ -v
```

### Frontend tests (32 tests)

```powershell
cd c:\health-tracker\frontend
npm test
```

---

## Environment Variables

Copy `.env.example` to `.env` and edit as needed:

```powershell
copy .env.example .env
```

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Backend URL used by the React app |
| `OPENAI_API_KEY` | *(unset)* | Optional — enables GPT-4o-mini in the AI assistant |
| `ANTHROPIC_API_KEY` | *(unset)* | Optional — enables Claude Haiku instead |

The backend auto-detects which key is set. If neither is present, the AI assistant falls back to deterministic rule-based responses. The UI clearly labels which mode is active.

---

## MediaPipe Setup

No installation needed. The Live Monitor page loads the MediaPipe Pose Landmarker WASM runtime from the official CDN on first use:

```
https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm
https://storage.googleapis.com/mediapipe-models/...
```

**Requirements:**
- A working webcam
- Chrome, Edge, or Firefox (Chrome recommended for best WebGL performance)
- Internet connection on first load (model is cached by the browser after)

**Privacy:** All video processing runs locally in your browser. No frames are stored or transmitted.

---

## LLM Configuration

### With an LLM (optional but recommended for best assistant responses)

```powershell
# PowerShell
$env:OPENAI_API_KEY = "sk-..."
# then start the backend
python -m uvicorn app.main:app --reload --port 8000
```

Or set it in a `.env` file (python-dotenv is loaded automatically by uvicorn).

### Without an LLM (default)

The rule-based fallback activates automatically. It uses keyword-matching to route questions about activity, posture, wellness planning, and symptoms to pre-written response templates. The AI Assistant UI shows an amber "Rule-based fallback" badge so users know the difference.

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Server and model status |
| GET | `/api/symptoms` | Supported symptom list |
| POST | `/api/predict` | ML symptom prediction |
| GET | `/api/model-info` | Model type, accuracy, conditions |
| POST | `/api/activity/session` | Record an activity session |
| GET | `/api/activity/summary` | Today's activity totals |
| GET | `/api/activity/history` | 7-day daily breakdown |
| POST | `/api/posture/event` | Record a posture detection event |
| GET | `/api/posture/summary` | Today's posture summary |
| GET | `/api/analytics/weekly` | Weekly analytics aggregate |
| POST | `/api/agent/chat` | Chat with the AI health assistant |
| POST | `/api/agent/wellness-plan` | Generate a personalized wellness plan |
| GET | `/api/agent/status` | LLM/agent system status |
| GET | `/api/agent/notifications` | In-app notifications |
| POST | `/api/agent/notifications/{id}/read` | Mark notification read |
| POST | `/api/agent/notifications/{id}/dismiss` | Dismiss notification |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS 3, Framer Motion |
| State | Zustand 4, TanStack Query 5 |
| Forms | React Hook Form 7, Zod 3 |
| Charts | Recharts 2 |
| Computer Vision | MediaPipe Tasks Vision 0.10 |
| Backend | Python 3.14, FastAPI 0.115+, Pydantic v2, Uvicorn |
| ML | scikit-learn 1.8, NumPy 2.4, Pandas 3.0, Joblib |
| AI Agents | LangGraph, LangChain (optional), rule-based fallback |
| Testing | Pytest 9 (backend) · Vitest 1.6 + RTL (frontend) |

---

## Safety & Privacy

- **No video storage** — MediaPipe runs entirely in the browser
- **No PII collected** — no login, no personal data transmitted
- **Symptom data** — stored in browser localStorage only
- **Activity/posture data** — stored in backend in-memory store (cleared on server restart)
- **Medical disclaimer** — displayed prominently throughout the app
- **Emergency escalation** — the AI assistant detects high-risk symptom terms and appends emergency services guidance
- **LLM isolation** — API keys are server-side only, never sent to the browser

---

## Limitations

- The ML model is trained on a **synthetic dataset** — it has no clinical validity
- MediaPipe posture classification uses joint angles and may misclassify in poor lighting or unusual camera angles
- The in-memory backend store **resets on server restart** — no persistent database in this prototype
- The LangGraph agents have **no long-term memory** beyond the current conversation
- Activity estimates (steps, calories) are **not provided** — the app tracks time-based categories only

---

## AI Usage Disclosure

**Tool used:** Kiro AI (agentic coding assistant)

**AI-generated:**
- Initial scaffolding of all source files
- Synthetic training dataset structure
- LangGraph agent boilerplate
- React component structure and Tailwind styling

**Manually reviewed and verified:**
- All Pytest and Vitest tests run and confirmed passing (92 total)
- MediaPipe integration architecture (browser-local, no upload)
- LangGraph fallback logic and rule-based response content
- Safety disclaimer language and emergency escalation text
- Pandas 3.x / Python 3.14 compatibility fixes
- React 18 vs 19 dependency resolution
- Agent intent routing accuracy verified against test cases
