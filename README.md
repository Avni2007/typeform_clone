# Typeform Builder Clone

A full-stack Typeform clone built with **Next.js 16 (App Router, TypeScript, Tailwind CSS, Framer Motion, dnd-kit)** and **FastAPI (Python, SQLAlchemy, SQLite)**.

## Project Structure

```text
typeform-clone/
├── frontend/          # Next.js App Router + TypeScript + Tailwind CSS
│   ├── app/
│   │   ├── page.tsx                 # Creator Dashboard
│   │   ├── forms/[id]/edit/         # Three-panel Form Builder
│   │   ├── forms/[id]/results/      # Results & Analytics Dashboard
│   │   └── form/[public_id]/        # Public Respondent Experience
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   └── types/
├── backend/           # FastAPI + SQLAlchemy + SQLite
│   ├── app/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── schemas/
│   │   └── services/
│   ├── database.py
│   ├── main.py
│   └── requirements.txt
├── .gitignore
└── README.md
```

## Local Setup & Running

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000` (health check: `GET /api/health`).

### 2. Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at `http://localhost:3000`.

## Environment Variables

### Backend (`backend/.env`)
See `backend/.env.example`:
- `DATABASE_URL`: SQLAlchemy database URL (default: `sqlite:///./typeform_clone.db`)
- `CORS_ORIGINS`: Comma-separated allowed frontend origins (e.g. `http://localhost:3000,https://your-app.vercel.app`)

### Frontend (`frontend/.env.local`)
See `frontend/.env.example`:
- `NEXT_PUBLIC_API_URL`: Base URL of the FastAPI backend (e.g. `http://localhost:8000` or your deployed backend URL)

## Production Deployment

1. **Backend (Render / Railway / Fly.io)**:
   - Start command:
     ```bash
     python -m uvicorn main:app --host 0.0.0.0 --port $PORT
     ```
   - Mount a persistent disk/volume for SQLite and set `DATABASE_URL=sqlite:////data/typeform_clone.db` (or use a managed database URL).
   - Set `CORS_ORIGINS` to your deployed frontend URL.

2. **Frontend (Vercel)**:
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Set `NEXT_PUBLIC_API_URL` to your deployed backend URL.
