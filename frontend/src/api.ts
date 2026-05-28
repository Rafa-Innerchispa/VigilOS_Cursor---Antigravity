const DEFAULT_API =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8001";

export let API_BASE_URL =
  localStorage.getItem("vigilos_api_url") || DEFAULT_API;

export function cambiarBaseUrl(nuevaUrl: string) {
  API_BASE_URL = nuevaUrl;
  localStorage.setItem("vigilos_api_url", nuevaUrl);
}

export interface NuevaVisitaPayload {
  cedula?: string;
  empresa_proveedor: string;
  nombre_visitante?: string;
  foto_cedula?: string;
  foto_rostro?: string;
  torre?: string;
  departamento?: string;
  placa?: string;
  motivo_visita?: string;
  color_vehiculo?: string;
  cantidad_personas?: number;
  acompanantes?: string; // JSON string
  tipo_visitante?: string;
  tipo_garita?: string;
  usuario_guardia?: string;
  hardware_snapshots?: any;
  tipo_documento?: string;
  nacionalidad?: string;
  pais_origen?: string;
}

export interface AnalisisRiesgo {
  score_riesgo: number;
  nivel: string;
  alerta_visual: boolean;
  confianza_identificacion: number;
  personas_detectadas: number;
  vehiculo_detectado: boolean;
  placa_visible: string | null;
  objetos_sospechosos: boolean;
  iluminacion_adecuada: boolean;
  observaciones: string;
  recomendacion: string;
}

export interface RiskCard {
  visita_id: string;
  timestamp: string;
  score_riesgo: number;
  nivel: string;
  color: string;
  decision: string;
  reporte_guardia: string;
  reporte_openai?: string;
  reporte_fuente?: string;
  visitante: {
    cedula_mascarada?: string | null;
    empresa_proveedor?: string;
    torre?: string | null;
    departamento?: string | null;
    placa?: string | null;
    motivo_visita?: string | null;
  };
  supervision_humana_requerida: boolean;
}

export interface NuevaVisitaResponse {
  cedula?: string;
  empresa_proveedor: string;
  score: number;
  decision: string;
  reporte_guardia: string;
  risk_card: RiskCard;
  detalle?: any;
  historial_visitante?: any[];
  color_vehiculo?: string;
  cantidad_personas?: number;
  acompanantes?: string;
  tipo_visitante?: string;
  tipo_garita?: string;
  usuario_guardia?: string;
  placa?: string;
}

export interface UploadSnapshotResponse {
  status: string;
  origen?: string | null;
  analisis_riesgo: AnalisisRiesgo;
  fuente: string;
}

export interface CedulaScraperResponse {
  cedula: string;
  visitor_name: string;
  company: string;
  fuente: string;
  status: string;
  mock: boolean;
  detalle?: Record<string, unknown>;
}

export interface VisitaRegistro extends NuevaVisitaResponse {
  id: string;
  registrado_en: string;
  nombre_visitante?: string;
}

const STORAGE_KEY = "vigilos_visitas";

export async function checkHealth(): Promise<{
  ok: boolean;
  data?: Record<string, unknown>;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    const data = response.ok
      ? ((await response.json()) as Record<string, unknown>)
      : undefined;
    return { ok: response.ok, data };
  } catch {
    return { ok: false };
  }
}

export async function crearVisita(
  payload: NuevaVisitaPayload,
): Promise<NuevaVisitaResponse> {
  const response = await fetch(`${API_BASE_URL}/api/v1/visita/nueva`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al crear la visita");
  }

  return (await response.json()) as NuevaVisitaResponse;
}

export async function uploadSnapshot(
  snapshot: string,
  origen = "bridge",
): Promise<UploadSnapshotResponse> {
  const endpoints = [
    `${API_BASE_URL}/api/v1/visita/upload-snapshot`,
    `${API_BASE_URL}/api/visita/upload-snapshot`,
  ];
  let response: Response | null = null;
  for (const endpoint of endpoints) {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ snapshot, image_base64: snapshot, origen }),
    });
    if (response.status !== 404) {
      break;
    }
  }

  if (!response) {
    throw new Error("No se pudo contactar endpoint de snapshot");
  }

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al analizar el snapshot");
  }

  return (await response.json()) as UploadSnapshotResponse;
}

export async function scraperCedula(
  cedula: string,
): Promise<CedulaScraperResponse> {
  const response = await fetch(`${API_BASE_URL}/api/v1/scraper/cedula/${cedula}`);
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al consultar scraper de cédula");
  }
  return (await response.json()) as CedulaScraperResponse;
}

export async function getHistorialVisitante(cedula: string): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/api/v1/visita/historial?cedula=${cedula}`);
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al obtener historial del visitante");
  }
  return (await response.json()) as any[];
}

export function guardarVisitaLocal(
  visita: NuevaVisitaResponse,
  meta?: { nombre?: string },
): VisitaRegistro {
  const registro: VisitaRegistro = {
    ...visita,
    id: visita.risk_card?.visita_id ?? crypto.randomUUID(),
    registrado_en: new Date().toISOString(),
    nombre_visitante: meta?.nombre,
  };

  const anteriores = getVisitasLocales();
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([registro, ...anteriores].slice(0, 50)),
  );
  return registro;
}

export function getVisitasLocales(): VisitaRegistro[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as VisitaRegistro[];
  } catch {
    return [];
  }
}

export function decisionBadgeClass(decision: string): string {
  if (decision === "acceso") {
    return "border-emerald-500/50 bg-emerald-500/15 text-emerald-300";
  }
  if (decision === "revision") {
    return "border-amber-500/50 bg-amber-500/15 text-amber-300";
  }
  return "border-rose-500/50 bg-rose-500/15 text-rose-300";
}

export function nivelDotClass(nivel: string): string {
  if (nivel === "bajo") return "bg-emerald-500";
  if (nivel === "medio") return "bg-amber-500";
  return "bg-rose-500";
}

export async function registrarUsuario(payload: any): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/v1/identity/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al registrar usuario");
  }
  return response.json();
}

export async function loginUsuario(payload: any): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/v1/identity/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al iniciar sesión");
  }
  return response.json();
}

export async function recuperarPassword(email: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/v1/identity/recover`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al enviar correo de recuperación");
  }
  return response.json();
}

export async function resetPassword(payload: any): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/v1/identity/reset`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al restablecer contraseña");
  }
  return response.json();
}

export async function listarUsuarios(): Promise<any[]> {
  const response = await fetch(`${API_BASE_URL}/api/v1/identity/users`);
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al obtener lista de usuarios");
  }
  return response.json() as Promise<any[]>;
}

export async function aprobarUsuario(payload: any): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/v1/identity/approve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al actualizar usuario");
  }
  return response.json();
}

export async function registrarSalida(visitaId: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/v1/visita/registrar-salida`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visita_id: visitaId }),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al registrar la salida");
  }
  return response.json();
}

export function validarCedulaEcuatoriana(cedula: string): boolean {
  const c = cedula.trim().replace(/\D/g, "");
  if (c.length !== 10) return false;
  
  const provincia = parseInt(c.substring(0, 2), 10);
  if (provincia < 1 || provincia > 24) return false;
  
  const tercerDigito = parseInt(c.charAt(2), 10);
  if (tercerDigito < 0 || tercerDigito > 6) return false;
  
  const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let valor = parseInt(c.charAt(i), 10) * coeficientes[i];
    if (valor > 9) valor -= 9;
    suma += valor;
  }
  
  const verificadorCalculado = (10 - (suma % 10)) % 10;
  const verificadorReal = parseInt(c.charAt(9), 10);
  return verificadorCalculado === verificadorReal;
}

export async function scraperPlaca(placa: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/v1/scraper/placa/${placa}`);
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al consultar la placa");
  }
  return response.json();
}

export async function getVisitaPorId(visitaId: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/api/v1/visita/${visitaId}`);
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Error al obtener la visita");
  }
  return response.json();
}
