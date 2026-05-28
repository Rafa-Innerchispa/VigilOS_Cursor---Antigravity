import logging
import os
from urllib.parse import urlparse

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

logger = logging.getLogger(__name__)

# Base de datos EXCLUSIVA de la línea VigilOS_Cursor (no compartir con VigilOS_Cloud)
DEFAULT_SQLITE_URL = "sqlite:///./vigilos_cursor.db"
DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_SQLITE_URL)

# Host de la BD de producción Antigravity — bloqueado en esta línea
VIGILOS_CLOUD_DB_HOST = os.getenv(
    "VIGILOS_CLOUD_DB_HOST", "db.rbxfajwntdfluksybdhe.supabase.co"
)


def _assert_isolated_database(url: str) -> None:
    if VIGILOS_CLOUD_DB_HOST and VIGILOS_CLOUD_DB_HOST in url:
        raise RuntimeError(
            "VigilOS_Cursor no puede usar la misma base de datos que VigilOS_Cloud. "
            "Usa sqlite:///./vigilos_cursor.db en local o crea un proyecto Supabase "
            "distinto y configura DATABASE_URL en .env / service.cursor.yaml."
        )


_assert_isolated_database(DATABASE_URL)

connect_args: dict = {}
if DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
    logger.info("BD Cursor (SQLite local): %s", DATABASE_URL)
else:
    host = urlparse(DATABASE_URL).hostname or "externa"
    logger.info("BD Cursor (PostgreSQL): host=%s", host)

try:
    engine = create_engine(DATABASE_URL, connect_args=connect_args)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base = declarative_base()
except Exception as exc:
    logger.exception("Error configurando el engine de la base de datos")
    raise exc


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def migrate_db():
    from sqlalchemy import text

    with engine.connect() as conn:
        for col_name, col_type in [
            ("color_vehiculo", "VARCHAR(100)"),
            ("cantidad_personas", "INTEGER"),
            ("acompanantes", "TEXT"),
            ("tipo_visitante", "VARCHAR(100)"),
            ("tipo_garita", "VARCHAR(100)"),
            ("usuario_guardia", "VARCHAR(100)"),
            ("tipo_documento", "VARCHAR(50)"),
            ("nacionalidad", "VARCHAR(50)"),
            ("pais_origen", "VARCHAR(100)"),
            ("estado", "VARCHAR(50)"),
            ("fecha_salida", "TIMESTAMP"),
        ]:
            try:
                conn.execute(
                    text(f"ALTER TABLE visitas ADD COLUMN {col_name} {col_type}")
                )
                conn.commit()
                logger.info("Columna %s agregada en visitas (Cursor DB).", col_name)
            except Exception:
                pass


def init_db():
    try:
        import models  # noqa: F401 — registra tablas en Base

        Base.metadata.create_all(bind=engine)
        logger.info("Tablas Cursor creadas/verificadas.")
        migrate_db()
    except Exception:
        logger.exception("Error inicializando tablas Cursor")


def database_info() -> dict:
    if DATABASE_URL.startswith("sqlite"):
        return {"linea": "cursor", "motor": "sqlite", "nombre": "vigilos_cursor.db"}
    parsed = urlparse(DATABASE_URL)
    return {
        "linea": "cursor",
        "motor": "postgresql",
        "host": parsed.hostname,
        "base": (parsed.path or "").lstrip("/") or "postgres",
    }
