"""Réplica bidireccional SQLite (local) <-> PostgreSQL (Supabase Cursor)."""

from __future__ import annotations

import logging
import threading
from datetime import datetime
from typing import Any, Type

from sqlalchemy.orm import Session

import models

logger = logging.getLogger(__name__)

_sync_lock = threading.Lock()
_last_sync: datetime | None = None
_last_error: str | None = None

SYNC_MODELS: list[Type[Any]] = [
    models.Visita,
    models.Usuario,
    models.Acompanante,
    models.Persona,
    models.SecurityAlert,
]


def _row_ts(row: Any) -> datetime:
    ts = getattr(row, "timestamp", None)
    if isinstance(ts, datetime):
        return ts
    fs = getattr(row, "fecha_salida", None)
    if isinstance(fs, datetime):
        return fs
    return datetime.min


def _to_dict(instance: Any) -> dict[str, Any]:
    return {
        col.name: getattr(instance, col.name)
        for col in instance.__table__.columns
    }


def _upsert(session: Session, model: Type[Any], data: dict[str, Any]) -> None:
    pk = data.get("id")
    if not pk:
        return
    existing = session.query(model).filter(model.id == pk).first()
    if existing:
        if _row_ts(existing) >= _row_ts_type(data):
            return
        for key, value in data.items():
            setattr(existing, key, value)
    else:
        session.add(model(**data))


def _row_ts_type(data: dict[str, Any]) -> datetime:
    ts = data.get("timestamp")
    if isinstance(ts, datetime):
        return ts
    fs = data.get("fecha_salida")
    if isinstance(fs, datetime):
        return fs
    return datetime.min


def _merge_table(local: Session, remote: Session, model: Type[Any]) -> dict[str, int]:
    pushed = pulled = merged = 0
    local_rows = {r.id: r for r in local.query(model).all()}
    remote_rows = {r.id: r for r in remote.query(model).all()}
    all_ids = set(local_rows) | set(remote_rows)

    for row_id in all_ids:
        loc = local_rows.get(row_id)
        rem = remote_rows.get(row_id)
        if loc and rem:
            if _row_ts(loc) >= _row_ts(rem):
                _upsert(remote, model, _to_dict(loc))
            else:
                _upsert(local, model, _to_dict(rem))
            merged += 1
        elif loc:
            _upsert(remote, model, _to_dict(loc))
            pushed += 1
        elif rem:
            _upsert(local, model, _to_dict(rem))
            pulled += 1

    return {"pushed": pushed, "pulled": pulled, "merged": merged}


def run_sync() -> dict[str, Any]:
    global _last_sync, _last_error
    from database import SessionLocal, SessionRemote, remote_engine

    if not remote_engine or not SessionRemote:
        return {
            "ok": False,
            "error": "REMOTE_DATABASE_URL no configurada en .env",
        }

    with _sync_lock:
        local_db = SessionLocal()
        remote_db = SessionRemote()
        stats: dict[str, Any] = {"tables": {}, "ok": True}
        try:
            import models as _models  # noqa: F401
            from database import Base, remote_engine as re

            Base.metadata.create_all(bind=re)

            for model in SYNC_MODELS:
                stats["tables"][model.__tablename__] = _merge_table(
                    local_db, remote_db, model
                )
            local_db.commit()
            remote_db.commit()
            _last_sync = datetime.utcnow()
            _last_error = None
            logger.info("Sync Cursor completado: %s", stats)
        except Exception as exc:
            local_db.rollback()
            remote_db.rollback()
            _last_error = str(exc)
            stats["ok"] = False
            stats["error"] = str(exc)
            logger.exception("Error en sync Cursor")
        finally:
            local_db.close()
            remote_db.close()
        return stats


def schedule_sync() -> None:
    if not _remote_configured():
        return

    def _job() -> None:
        try:
            run_sync()
        except Exception:
            logger.exception("Sync en segundo plano falló")

    threading.Thread(target=_job, daemon=True).start()


def _remote_configured() -> bool:
    from database import SessionRemote

    return SessionRemote is not None


def sync_status() -> dict[str, Any]:
    from database import remote_database_info

    return {
        "remote_configured": _remote_configured(),
        "last_sync": _last_sync.isoformat() if _last_sync else None,
        "last_error": _last_error,
        "remote": remote_database_info(),
    }
