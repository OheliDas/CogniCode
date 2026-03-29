[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/AcmwgnIU)

<div align="center">
  <img src="https://img.shields.io/badge/Status-Active-success?style=for-the-badge" alt="Status" />
  <img src="https://img.shields.io/badge/Version-2.1-blue?style=for-the-badge" alt="Version" />
  <img src="https://img.shields.io/badge/License-MIT-purple?style=for-the-badge" alt="License" />
</div>

<h1 align="center">CogniCode — The Architectural Sentinel</h1>
<p align="center">AI-Powered Codebase Intelligence for Enterprise Engineering Teams</p>

---

## Problem Statement

Engineering teams inherit massive codebases with zero documentation, make "safe" changes that cascade into outages, and lose institutional knowledge every time someone leaves. CogniCode addresses this by combining real-time AST analysis, LLM-powered reasoning (Llama 3.3 70B), vector-embedded institutional knowledge (ChromaDB), and ephemeral GitOps sandboxing into a single developer dashboard.

---

## Tech Stack

<p align="center">
  <img src="https://img.shields.io/badge/Next.js_15-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/Llama_3.3_70B-0466C8?style=for-the-badge&logo=meta&logoColor=white" alt="Llama 3.3 70B" />
  <img src="https://img.shields.io/badge/ChromaDB-FF6F00?style=for-the-badge" alt="ChromaDB" />
  <img src="https://img.shields.io/badge/GitPython-F05032?style=for-the-badge&logo=git&logoColor=white" alt="GitPython" />
  <img src="https://img.shields.io/badge/React_Flow-ff0072?style=for-the-badge" alt="React Flow" />
</p>

---

## Screenshots

### 1. Main Dashboard & Code Editor
<img src="./assets/images/dashboard.png" width="100%" alt="Main Dashboard" />

### 2. The Legacy Archeologist
<img src="./assets/images/archeologist.png" width="100%" alt="Archeologist" />

### 3. Blast Radius Dependency Graph
<img src="./assets/images/blast-radius.png" width="100%" alt="Dependency Graph" />

### 4. Traffic Simulator & GitOps Sandbox
<img src="./assets/images/sandbox.png" width="100%" alt="Sandbox" />

### 5. Bidirectional Sync
<img src="./assets/images/bidirectional-sync.png" width="100%" alt="Bidirectional Sync" />


---

## Features

| Feature | Description |
|---------|-------------|
| **Legacy Archeologist** | Auto-generates architecture blueprints from undocumented code using AST parsing and LLM inference. Detects design patterns, flags anti-patterns, and computes confidence scores. |
| **Blast Radius Graph** | Interactive React Flow visualization mapping every dependency. Answers "If I change this function, what breaks?" with color-coded severity. |
| **PR Gatekeeper** | Evaluates cyclomatic and cognitive complexity of code. Blocks merges that exceed configurable thresholds. |
| **Traffic Simulator** | Slider-driven load simulation (up to 50k RPS) that predicts cascading bottlenecks by cross-correlating complexity with traffic patterns. |
| **GitOps Sandbox** | One-click ephemeral branch spawning via GitPython. Experiment in isolation, then merge or auto-abort on conflicts. |
| **Bidirectional Sync** | Live drift detection between code and documentation. Auto-regenerates docs on edit (2s debounce) or generates code from markdown specs. |
| **RAG Knowledge Engine** | ChromaDB-powered vector search over your codebase. Answers *why* decisions were made, not just *what* the code does. |

---

## Installation

**Prerequisites:** Python 3.11+, Node.js 18+, npm

### 1. Clone

```bash
git clone https://github.com/YOUR_USERNAME/CogniCode.git
cd CogniCode
```

### 2. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux
pip install -r requirements.txt
cp .env.example .env         # Add your API key
python -m uvicorn main:app --reload --port 8000
```

### 3. Frontend

```bash
cd cognicode-app
npm install
npm run dev
```

Open **http://localhost:3000**, click "Open a Folder", select a codebase, and hit "Analyze".

---

## Environment Variables

```env
# backend/.env
GROQ_API_KEY=your_api_key_here
```

The backend uses **Llama 3.3 70B** for AI analysis. Without a valid key, the app falls back to regex-based structural analysis.

---

## Project Structure

```
CogniCode/
├── backend/
│   ├── main.py                  # API endpoints
│   ├── app/
│   │   ├── llm_service.py       # LLM integration (architecture, sync, gatekeeper)
│   │   ├── ast_service.py       # Python AST parser
│   │   ├── rag_service.py       # ChromaDB vectorization pipeline
│   │   └── models.py            # Pydantic schemas
│   ├── requirements.txt
│   └── .env.example
│
├── cognicode-app/
│   ├── src/
│   │   ├── app/page.tsx         # Main dashboard
│   │   ├── components/
│   │   │   ├── CodeEditor.tsx       # Monaco editor
│   │   │   ├── FileExplorer.tsx     # File browser
│   │   │   ├── BidirectionalSync.tsx # Auto-sync with drift detection
│   │   │   ├── DependencyGraph.tsx  # React Flow visualization
│   │   │   ├── DocumentViewer.tsx   # Markdown renderer
│   │   │   ├── CommandStation.tsx   # PR Gatekeeper panel
│   │   │   └── RAGPanel.tsx         # Knowledge engine
│   │   └── lib/api.ts           # API client
│   └── package.json
│
└── README.md
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/archeologist` | Analyze code architecture |
| `POST` | `/api/v1/ast/blast-radius` | Generate dependency graph |
| `POST` | `/api/v1/gatekeeper/evaluate` | Evaluate code complexity |
| `POST` | `/api/v1/simulate/sandbox` | Simulate traffic load |
| `POST` | `/api/v1/sync/code-to-doc` | Generate docs from code |
| `POST` | `/api/v1/sync/doc-to-code` | Generate code from docs |
| `POST` | `/api/v1/rag/query` | Query knowledge base |
| `POST` | `/api/v1/rag/ingest-repo` | Ingest repository |
| `POST` | `/api/v1/sandbox/spawn` | Create ephemeral branch |
| `POST` | `/api/v1/sandbox/merge` | Merge sandbox branch |
| `GET`  | `/api/v1/health` | Health check |

---

## Team

| Name | Role | Contributions |
|------|------|---------------|
| **Alok** | Project Lead & AI/RAG Core | Project setup, configuration, LLM service (`llm_service.py`), RAG engine (`rag_service.py`), data models, RAG panel, documentation |
| **Sabnur** | Frontend Foundation & Editor | App layout, styling (`globals.css`, `layout.tsx`, `page.tsx`), code editor, command station, API client layer |
| **Oheli** | Visualizations & Blueprints | Dependency graph (React Flow), document viewer, architecture visualization components |
| **Kalkita** | Systems Parsing & Syncing | Backend API routes (`main.py`), AST parser, file explorer, bidirectional sync, type definitions |

---

<div align="center">
  <strong>CogniCode</strong> — Built for engineering teams that refuse to let complexity win.
</div>
