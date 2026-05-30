import bootstrap_env  # noqa: F401

import logging
import os
import re
from contextvars import ContextVar
from pathlib import Path
from urllib.parse import quote_plus, urlparse

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

logger = logging.getLogger(__name__)

# local = SQLite en PC | cloud = Supabase (réplica también en SQLite)
db_mode_ctx: ContextVar[str] = ContextVar("vigilos_db_mode", default="local")

_BACKEND_DIR = Path(__file__).resolve().parent.parent
_DEFAULT_DB_FILE = _BACKEND_DIR / "vigilos_antigravity.db"

# SQLite solo de esta carpeta (Antigravity / linea produccion)
DEFAULT_SQLITE_URL = f"sqlite:///{_DEFAULT_DB_FILE.as_posix()}"


def _resolve_database_url(url: str) -> str:
    """SQLite relativo → ruta fija en backend/ para que los datos sobrevivan reinicios."""
    if not url.startswith("sqlite"):
        return url
    if url.startswith("sqlite:///./"):
        rel = url[len("sqlite:///./") :]
        return f"sqlite:///{(_BACKEND_DIR / rel).resolve().as_posix()}"
    if url in (
        "sqlite:///vigilos_cursor.db",
        "sqlite:///./vigilos_cursor.db",
        "sqlite:///vigilos_antigravity.db",
        "sqlite:///./vigilos_antigravity.db",
        "sqlite:///./VIGILOS_ANTIGRAVITY.db",
    ):
        return DEFAULT_SQLITE_URL
    return url


DATABASE_URL = _resolve_database_url(os.getenv("DATABASE_URL", DEFAULT_SQLITE_URL))

# Oregon / pcdoctorgye — bloqueada en esta carpeta Antigravity
VIGILOS_CURSOR_DB_HOST = os.getenv(
    "VIGILOS_CURSOR_DB_HOST", "db.cbkdvwqoszqercmrjygh.supabase.co"
)
SUPABASE_PROJECT_REF = os.getenv(
    "SUPABASE_PROJECT_REF", "rbxfajwntdfluksybdhe"
).strip()


def _assert_isolated_database(url: str) -> None:
    if VIGILOS_CURSOR_DB_HOST and VIGILOS_CURSOR_DB_HOST in url:
        raise RuntimeError(
            "VigilOS_Antigravity no puede usar la misma base de datos que VigilOS_Cursor. "
            "Usa sqlite:///./vigilos_antigravity.db en local o crea un proyecto Supabase "
            "distinto y configura DATABASE_URL en .env / service.cursor.yaml."
        )


_assert_isolated_database(DATABASE_URL)


def _normalize_postgres_url(url: str) -> str:
    """
    Codifica contraseñas con @ u otros caracteres especiales.
    Ej.: postgres:clave@@db.host -> postgres:clave%40@db.host
    """
    if not url or "supabase.co" not in url:
        return url
    m = re.match(
        r"^(postgresql(?:\+psycopg2)?://)([^:@]+):(.+)(@db\.[a-z0-9]+\.supabase\.co:\d+/\w+)$",
        url.strip(),
        re.IGNORECASE,
    )
    if m:
        prefix, user, password, host_path = m.groups()
        return f"{prefix}{user}:{quote_plus(password)}{host_path}"
    if "@@db." in url:
        return url.replace("@@db.", "%40@db.", 1)
    return url


REMOTE_DATABASE_URL = _normalize_postgres_url(
    os.getenv("REMOTE_DATABASE_URL", "").strip()
    or os.getenv("DATABASE_URL_REMOTE", "").strip()
)

remote_engine = None
SessionRemote = None
if REMOTE_DATABASE_URL:
    if VIGILOS_CURSOR_DB_HOST and VIGILOS_CURSOR_DB_HOST in REMOTE_DATABASE_URL:
        raise RuntimeError(
            "REMOTE_DATABASE_URL apunta a desarrollo Oregon (cbkd). "
            f"Use produccion Virginia ({SUPABASE_PROJECT_REF}) en Antigravity."
        )
    try:
        remote_engine = create_engine(
            REMOTE_DATABASE_URL,
            pool_pre_ping=True,
            pool_size=3,
            max_overflow=5,
            connect_args={"connect_timeout": 12},
        )
        SessionRemote = sessionmaker(
            autocommit=False, autoflush=False, bind=remote_engine
        )
        _rh = urlparse(REMOTE_DATABASE_URL).hostname
        logger.info("BD remota Antigravity (Supabase): host=%s", _rh)
    except Exception as exc:
        logger.exception(
            "REMOTE_DATABASE_URL no disponible; el sistema seguira solo en SQLite local: %s",
            exc,
        )
        remote_engine = None
        SessionRemote = None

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


def get_active_session_factory():
    mode = db_mode_ctx.get("local").lower()
    if mode == "cloud" and SessionRemote is not None:
        return SessionRemote
    return SessionLocal


def get_db():
    factory = get_active_session_factory()
    db = factory()
    try:
        yield db
    finally:
        db.close()


def after_mutation_sync() -> None:
    from services import db_sync

    db_sync.schedule_sync()


def remote_database_info() -> dict | None:
    if not REMOTE_DATABASE_URL:
        return None
    parsed = urlparse(REMOTE_DATABASE_URL)
    return {
        "motor": "postgresql",
        "host": parsed.hostname,
        "proyecto": "vigilos-cursor-supabase",
    }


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
            ("correo_visitante", "VARCHAR(255)"),
            ("marca_vehiculo", "VARCHAR(100)"),
        ]:
            try:
                conn.execute(
                    text(f"ALTER TABLE visitas ADD COLUMN {col_name} {col_type}")
                )
                conn.commit()
                logger.info("Columna %s agregada en visitas (Cursor DB).", col_name)
            except Exception:
                pass

        for col_name, col_type in [
            ("torre", "VARCHAR(50)"),
            ("departamento", "VARCHAR(50)"),
        ]:
            try:
                conn.execute(
                    text(f"ALTER TABLE usuarios ADD COLUMN {col_name} {col_type}")
                )
                conn.commit()
                logger.info("Columna %s agregada en usuarios.", col_name)
            except Exception:
                pass


def init_db():
    try:
        import models  # noqa: F401 — registra tablas en Base

        Base.metadata.create_all(bind=engine)
        logger.info("Tablas Cursor creadas/verificadas.")
        migrate_db()
        if remote_engine is not None:
            try:
                Base.metadata.create_all(bind=remote_engine)
                from services import db_sync

                db_sync.schedule_sync()
            except Exception:
                logger.warning(
                    "Supabase remoto no disponible al arrancar; SQLite local sigue activo."
                )
    except Exception:
        logger.exception("Error inicializando tablas Cursor")


def database_info() -> dict:
    mode = db_mode_ctx.get("local")
    info: dict = {"modo_activo": mode, "sync_remoto": remote_database_info()}
    if DATABASE_URL.startswith("sqlite"):
        path = DATABASE_URL.replace("sqlite:///", "", 1)
        info.update(
            {
                "linea": "cursor",
                "motor": "sqlite",
                "nombre": Path(path).name,
                "ruta_absoluta": path,
                "persistente": True,
            }
        )
        return info
    parsed = urlparse(DATABASE_URL)
    info.update(
        {
            "linea": "cursor",
            "motor": "postgresql",
            "host": parsed.hostname,
            "base": (parsed.path or "").lstrip("/") or "postgres",
        }
    )
    return info
