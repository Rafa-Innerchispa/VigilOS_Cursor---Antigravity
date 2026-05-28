# VigilOS_Cursor — Línea de desarrollo independiente

Esta carpeta es la **única** que debe abrirse en Cursor.  
`VigilOS_Cloud` queda para Antigravity (puertos 8000 / 5173 / 8080).

## Flujo operativo (QR)

```text
1. Residente / Recepción  →  crea pre-registro (estado: esperado) + QR por email
2. Lobby peatonal         →  recopila datos, cámaras, historial, riesgo
3. Garita vehicular       →  escanea QR, verifica placa/color/ocupantes, aprueba ingreso
```

| Rol en app | Pantalla | Función |
|------------|----------|---------|
| `residente` | ResidentPortal | Genera invitación + QR |
| `guardia_lobby_*` | GuardianScreen | Recopilación completa en lobby |
| `guardia_garita_*` | LobbyScreen | Validación QR + ingreso vehicular |
| `admin` | AdminDashboard | Usuarios, aprobaciones, simulador de roles |

## Puertos

| Servicio | Puerto |
|----------|--------|
| Backend | **8001** |
| Frontend | **5175** |
| Bridge | **8081** |

## Arranque manual

```bat
scripts\iniciar_vigilos_cursor.bat
```

## Arranque automático al encender Windows

```powershell
powershell -ExecutionPolicy Bypass -File scripts\instalar_arranque_automatico.ps1
```

## Git

```bash
git status
git add .
git commit -m "tu mensaje"
```

No commitear `.env` (está en `.gitignore`).
