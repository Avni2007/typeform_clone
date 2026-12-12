import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.models  # noqa: F401
from app.routes.forms import router as forms_router
from app.routes.health import router as health_router
from app.routes.public import router as public_router
from app.routes.questions import router as questions_router
from app.services.seed import seed_database
from database import Base, SessionLocal, engine

load_dotenv()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Typeform Clone API",
    description="Backend API for the Typeform Builder Clone",
    version="0.2.0",
    lifespan=lifespan,
)

cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in cors_origins if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api")
app.include_router(forms_router, prefix="/api")
app.include_router(questions_router, prefix="/api")
app.include_router(public_router, prefix="/api")


@app.get("/")
def root():
    return {"message": "Typeform Clone API is running"}
