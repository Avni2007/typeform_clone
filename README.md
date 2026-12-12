# Typeform Builder Clone

A full-stack Typeform clone built with **Next.js 16 (App Router, TypeScript, Tailwind CSS, Framer Motion, dnd-kit)** and **FastAPI (Python, SQLAlchemy, SQLite)**.

## Features

- **Creator Authentication**: Signed session-cookie & Bearer-token authentication (`/login`) protecting all creator CRUD, builder, and results endpoints.
- **Creator Dashboard (`/`)**: Analytics overview (Total Forms, Published, Drafts, Total Responses), search, All/Drafts/Published filters, responsive mobile drawer, create/rename/duplicate/delete/publish/unpublish, and copy public link.
- **Three-Panel Form Builder (`/forms/[id]/edit`)**:
  - 8 question types: `short_text`, `long_text`, `multiple_choice`, `dropdown`, `email`, `number`, `yes_no`, `rating`.
  - Drag-and-drop question reordering (`dnd-kit`), debounced autosave, required toggle, description/help text, numeric min/max & rating scale settings, and live respondent preview.
- **Public Respondent Experience (`/form/[public_id]`)**: Full-screen, one-question-at-a-time conversational UI with Framer Motion transitions, progress bar, Enter/Arrow keyboard navigation, client & server validation, duplicate-submission prevention, and Thank-You screen (no login required).
- **Results & Analytics (`/forms/[id]/results`)**: Question-level summary statistics, response filtering, individual response detail modal, and CSV export.

## Architecture & Database Schema

```text
Form (1) ──< (N) Question
 │                 │
 │                 │ (1)
 ▼ (N)             ▼ (N)
Response (1) ──< Answer   [UniqueConstraint(response_id, question_id)]
```

- **forms**: `id`, `title`, `description`, `status` (`draft`/`published`), `public_id` (unique), `created_at`, `updated_at`
- **questions**: `id`, `form_id` (FK), `title`, `description`, `type`, `required`, `position`, `options` (JSON), `settings` (JSON)
- **responses**: `id`, `form_id` (FK), `submitted_at`
- **answers**: `id`, `response_id` (FK), `question_id` (FK), `value` (JSON)

## API Reference

- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Forms (Protected)**: `GET /api/forms`, `POST /api/forms`, `GET /api/forms/{id}`, `PATCH /api/forms/{id}`, `DELETE /api/forms/{id}`, `POST /api/forms/{id}/duplicate`, `POST /api/forms/{id}/publish`, `POST /api/forms/{id}/unpublish`, `GET /api/forms/{id}/results`
- **Questions (Protected)**: `POST /api/forms/{id}/questions`, `PUT /api/forms/{id}/questions/reorder`, `PATCH /api/questions/{id}`, `DELETE /api/questions/{id}`
- **Public (No Auth, Rate-Limited)**: `GET /api/public/forms/{public_id}`, `POST /api/public/forms/{public_id}/responses`

## Local Setup & Running

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

Default creator credentials (override via `CREATOR_EMAIL` / `CREATOR_PASSWORD`):
- Email: `creator@typeform.local`
- Password: `typeform123`

### 2. Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

## Deployment (Render + Vercel)

- **Backend (Render)**: Uses `render.yaml` (`rootDir: backend`, `python -m uvicorn main:app --host 0.0.0.0 --port $PORT`, `PYTHON_VERSION=3.11.9`). Mount a persistent disk at `/data` with `DATABASE_URL=sqlite:////data/typeform_clone.db` for persistent SQLite storage (Render Free's local filesystem is ephemeral).
- **Frontend (Vercel)**: Set `Root Directory` to `frontend`, `Framework Preset` to `Next.js`, and `NEXT_PUBLIC_API_URL` to your Render backend URL.
