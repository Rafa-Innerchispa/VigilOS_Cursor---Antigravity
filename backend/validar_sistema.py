"""
Validación integral VigilOS_Cursor (sin gastar créditos AIML en inferencias).
  cd backend
  set PYTHONPATH=src
  ..\.venv\Scripts\python.exe validar_sistema.py
"""
from __future__ import annotations

import asyncio
import os
import sys
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")
sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))

import bootstrap_env  # noqa: F401

from services.aiml_client import aiml_configured, intelligence_via_aiml
from services.intelligence_ctx import gateway_label, set_intel_override, reset_intel_override


def check(name: str, ok: bool, detail: str = "") -> bool:
    mark = "OK" if ok else "FAIL"
    msg = f"  [{mark}] {name}"
    if detail:
        msg += f" — {detail}"
    print(msg)
    return ok


async def main() -> int:
    print("=" * 60)
    print("  VALIDACION VigilOS_Cursor")
    print("=" * 60)
    fails = 0

    fails += 0 if check(".env AIML_API_KEY", aiml_configured()) else 1
    fails += 0 if check("INTELLIGENCE_VIA_AIML activo", intelligence_via_aiml()) else 1
    fails += 0 if check("Bright Data token", bool(os.getenv("BRIGHT_DATA_TOKEN"))) else 1
    if os.getenv("SPEECHMATICS_API_KEY"):
        check("Speechmatics key", True)
    else:
        print("  [WARN] Speechmatics key — opcional (SPEECHMATICS_API_KEY)")
    fails += 0 if check("Supabase URL", bool(os.getenv("REMOTE_DATABASE_URL"))) else 1
    fails += 0 if check("Gemini directo (fallback)", bool(os.getenv("GEMINI_API_KEY"))) else 1

    # Override header logic
    tok = set_intel_override("direct")
    try:
        fails += 0 if check("Override direct", not intelligence_via_aiml()) else 1
    finally:
        reset_intel_override(tok)
    tok2 = set_intel_override("aiml")
    try:
        fails += 0 if check("Override aiml", intelligence_via_aiml()) else 1
    finally:
        reset_intel_override(tok2)

    fails += 0 if check("Gateway label", gateway_label(True) == "aiml_api") else 1

    # Imports críticos
    try:
        from controllers import vision, visita, sistema, hackathon  # noqa: F401
        from services import gemini, bright_data, openai_client  # noqa: F401
        check("Imports backend", True)
    except Exception as exc:
        fails += 1
        check("Imports backend", False, str(exc)[:120])

    # Supabase ping (opcional si hay red)
    try:
        from sqlalchemy import text
        from database import SessionRemote, remote_engine

        if remote_engine and SessionRemote:
            db = SessionRemote()
            db.execute(text("SELECT 1"))
            db.close()
            check("Supabase conectada", True)
        else:
            check("Supabase engine", False, "no inicializado")
            fails += 1
    except Exception as exc:
        err = str(exc)[:100]
        if "translate host name" in err or "getaddrinfo" in err:
            print(f"  [WARN] Supabase conectada — sin red/DNS en este entorno (prueba en tu PC)")
        else:
            check("Supabase conectada", False, err)
            fails += 1

    # TestClient FastAPI (sin LLM)
    try:
        from fastapi.testclient import TestClient
        from main import app

        client = TestClient(app)
        h = client.get("/health")
        fails += 0 if check("/health status", h.status_code == 200) else 1
        if h.status_code == 200:
            j = h.json()
            intel = j.get("services", {}).get("inteligencia", {})
            fails += 0 if check("/health aiml_api_key", intel.get("aiml_api_key") is True) else 1
            fails += 0 if check("/health gateway aiml", "aimlapi" in str(intel.get("gateway", ""))) else 1

        v = client.post("/api/v1/vision/analizar", json={})
        fails += 0 if check("/vision sin fotos -> 400", v.status_code == 400) else 1

        d = client.get("/api/v1/sistema/diagnostico")
        fails += 0 if check("/sistema/diagnostico", d.status_code == 200) else 1

        sp = client.get("/api/v1/speech/status")
        fails += 0 if check("/speech/status", sp.status_code == 200) else 1

        # Override header
        r_direct = client.get(
            "/health",
            headers={"X-Vigil-Inteligencia": "direct"},
        )
        if r_direct.status_code == 200:
            g = r_direct.json()["services"]["inteligencia"]["gateway"]
            fails += 0 if check("Header direct -> gateway direct", g == "direct") else 1
        else:
            fails += 1
            check("Header direct", False)

    except Exception as exc:
        fails += 1
        check("TestClient FastAPI", False, str(exc)[:120])

    print("=" * 60)
    if fails == 0:
        print("  RESULTADO: TODO OK")
    else:
        print(f"  RESULTADO: {fails} fallo(s) — revise .env y reinicie backend")
    print("=" * 60)
    return 1 if fails else 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
