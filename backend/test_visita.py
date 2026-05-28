import httpx

payload = {
    'cedula': '0914832423',
    'empresa_proveedor': 'DOMOTIKA',
    'torre': 'Bellini I',
    'departamento': 'T1204',
    'placa': 'GBA-1234',
    'motivo_visita': 'Mantenimiento de computadoras'
}

print("Enviando petición a la nube...")
r = httpx.post(
    'https://vigilos-backend-818041355855.us-central1.run.app/api/v1/visita/nueva',
    json=payload,
    timeout=60.0
)

print("Código de respuesta:", r.status_code)
if r.status_code == 200:
    import pprint
    pprint.pprint(r.json())
else:
    print("Error:", r.text)

