# Jira GenTest: AI-Powered Test Case Generator

An enterprise-grade tool to transform Jira User Stories into structured, exportable test cases using Claude 3.5 Sonnet.

## Architecture

```mermaid
graph LR
    User -->|React Dashboard| Frontend
    Frontend -->|REST API| Backend[FastAPI]
    Backend -->|atlassian-python-api| Jira
    Backend -->|Anthropic API| Claude[LLM]
    Claude -->|JSON Test Cases| Backend
    Backend -->|Parsed Data| Frontend
```

## Features

- **Jira Integration:** Fetched Summary, Description, and AC directly.
- **AI-Driven:** Uses Claude 3.5 Sonnet to generate high-quality test coverage.
- **Configurable Templates:** Ships with Functional, Regression, Smoke, Edge, and Security templates.
- **Premium UI:** Glassmorphic dashboard with real-time feedback and stats.
- **Exports:** Copy TSV (for Jira/Xray paste), Export Markdown, and Export CSV.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, Framer Motion, Lucide Icons.
- **Backend:** FastAPI, Python, Atlassian-Python-API, Anthropic SDK.

## Setup Instructions

### Backend
1. `cd backend`
2. `pip install -r requirements.txt`
3. Copy `.env.example` to `.env` (optional, as keys can be entered in UI)
4. `python main.py` or `uvicorn main:app --reload`

### Frontend
1. `cd frontend`
2. `npm install`
3. `npm run dev`

### Docker (Optional)
Run using the provided Dockerfile in `/backend`.

## Environment Variables
- `ANTHROPIC_API_KEY`: Required if not provided in the UI.
- `JIRA_BASE_URL`: Optional (can be entered in UI).

## Usage
1. Enter Jira credentials in the **Connection Panel**.
2. Click **Test Connection**.
3. Enter a **Jira Issue ID** (e.g., PROJ-123) and click **Fetch**.
4. Paste your **Anthropic API Key**.
5. Select a **Template** and click **Generate**.
6. Edit and **Export** your test cases!
