import os
import logging
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

logger = logging.getLogger(__name__)

# Fallback a SQLite local para desarrollo rápido sin PostgreSQL
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./vigilos.db")

# Configurar argumentos especiales si es SQLite
connect_args = {}
if DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
    logger.info("Usando Base de Datos local SQLite: %s", DATABASE_URL)
else:
    logger.info("Conectando a base de datos externa: %s", DATABASE_URL.split("@")[-1] if "@" in DATABASE_URL else DATABASE_URL)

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
            ("fecha_salida", "TIMESTAMP")
        ]:
            try:
                conn.execute(text(f"ALTER TABLE visitas ADD COLUMN {col_name} {col_type}"))
                conn.commit()
                logger.info(f"Columna {col_name} agregada exitosamente a la tabla visitas.")
            except Exception:
                # La columna ya existe o hay otro error
                pass

def init_db():
    try:
        import models # Importar modelos para que Base los registre
        Base.metadata.create_all(bind=engine)
        logger.info("Tablas de base de datos creadas/verificadas exitosamente.")
        migrate_db()
    except Exception as exc:
        logger.exception("Error inicializando las tablas de base de datos")
