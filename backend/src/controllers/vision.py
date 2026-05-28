import asyncio

from fastapi import APIRouter
from pydantic import BaseModel, Field

from services import gemini

router = APIRouter(tags=["vision"])


class VisionRequest(BaseModel):
    foto_cedula: str | None = None
    foto_rostro: str | None = None


@router.post("/analizar")
async def analizar_vision(body: VisionRequest):
    ocr_result, match_result = await asyncio.gather(
        gemini.ocr_cedula(body.foto_cedula),
        gemini.match_facial(body.foto_cedula, body.foto_rostro),
        return_exceptions=True,
    )

    def _safe(item: object) -> dict:
        if isinstance(item, Exception):
            return {"error": str(item)}
        return item if isinstance(item, dict) else {"raw": item}

    ocr = _safe(ocr_result)
    match = _safe(match_result)
    parsed_match = match.get("parsed") or {}

    return {
        "datos_extraidos": ocr.get("parsed", {}),
        "match_facial": {
            "mismo_individuo": parsed_match.get("mismo_individuo"),
            "confianza": parsed_match.get("confianza"),
            "observaciones": parsed_match.get("observaciones"),
        },
        "detalle": {"ocr": ocr, "match": match},
    }
