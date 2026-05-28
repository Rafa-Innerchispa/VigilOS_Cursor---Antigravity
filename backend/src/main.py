import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from controllers import identity, scraper, visita, vision
from database import init_db

load_dotenv()

# Inicializar tablas de la base de datos (SQLite o PostgreSQL)
init_db()

app = FastAPI(
    title="VigilOS Cloud API",
    version="1.0.0",
    description="Motor de riesgo VigilOS — Bright Data + Gemini + OpenAI",
)

CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
_extra_origins = os.getenv("CORS_ORIGINS", "")
if _extra_origins:
    CORS_ORIGINS.extend(
        origin.strip()
        for origin in _extra_origins.split(",")
        if origin.strip() and origin.strip() not in CORS_ORIGINS
    )

# Configuración definitiva de CORS: permite cualquier origen http/https con credenciales para evitar bloqueos en el MVP/Hackathon
allow_all = os.getenv("CORS_ALLOW_ALL", "true").lower() in ("1", "true", "yes")

if allow_all:
    app.add_middleware(
        CORSMiddleware,
        allow_origin_regex=r"https?://.*",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
else:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(visita.router, prefix="/api/visita")
app.include_router(visita.router, prefix="/api/v1/visita")
app.include_router(scraper.router, prefix="/api/scraper")
app.include_router(scraper.router, prefix="/api/v1/scraper")
app.include_router(identity.router, prefix="/api")
app.include_router(identity.router, prefix="/api/v1")
app.include_router(vision.router, prefix="/api/vision")


@app.get("/health")
async def health():
    from database import database_info

    return {
        "status": "ok",
        "version": "1.0.0",
        "proyecto": "VigilOS_Cursor",
        "database": database_info(),
        "services": {
            "bright_data": "activo" if os.getenv("BRIGHT_DATA_TOKEN") else "sin_token",
            "gemini": "activo" if os.getenv("GEMINI_API_KEY") else "sin_api_key",
            "openai": "activo" if os.getenv("OPENAI_API_KEY") else "sin_api_key",
            "hardware": {
                "hik_cam_ip": os.getenv("HIK_CAM_IP", "192.168.1.10"),
                "hik_door_ip": os.getenv("HIK_DOOR_IP", "192.168.1.11"),
            },
            "sandbox_identidad": os.getenv("BRIGHT_DATA_SANDBOX", "true"),
        },
    }
