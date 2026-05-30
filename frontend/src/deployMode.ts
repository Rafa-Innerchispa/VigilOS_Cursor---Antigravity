export type DeployMode = "local" | "cloud";

const MODE_KEY = "vigilos_deploy_mode";
const LOCAL_API =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8001";
/** Misma API local con header cloud hasta tener Cloud Run Cursor desplegado */
const CLOUD_API =
  import.meta.env.VITE_CLOUD_API_URL?.trim() || LOCAL_API;

export function getDeployMode(): DeployMode {
  const v = localStorage.getItem(MODE_KEY);
  return v === "cloud" ? "cloud" : "local";
}

export function setDeployMode(mode: DeployMode): void {
  localStorage.setItem(MODE_KEY, mode);
  localStorage.setItem(
    "vigilos_api_url",
    mode === "cloud" ? CLOUD_API : LOCAL_API,
  );
  window.dispatchEvent(new CustomEvent("vigilos-mode-change", { detail: mode }));
}

export function getApiUrlForMode(mode: DeployMode): string {
  return mode === "cloud" ? CLOUD_API : LOCAL_API;
}

export function getActiveApiUrl(): string {
  return getApiUrlForMode(getDeployMode());
}

export function deployModeLabel(mode: DeployMode): string {
  return mode === "local"
    ? "LOCAL · SQLite + réplica Supabase"
    : "NUBE · Supabase primario + réplica local";
}

export async function triggerSync(): Promise<Record<string, unknown>> {
  const paths = ["/api/v1/sync/run", "/api/sync/run"];
  let lastErr = "Sync no disponible";
  for (const path of paths) {
    try {
      const res = await fetch(`${LOCAL_API}${path}`, {
        method: "POST",
        headers: { "X-VigilOS-Mode": getDeployMode() },
      });
      const text = await res.text();
      if (res.ok) {
        return text ? JSON.parse(text) : { ok: true };
      }
      try {
        const j = JSON.parse(text);
        lastErr = j.detail || text;
      } catch {
        lastErr = text || `HTTP ${res.status}`;
      }
    } catch (e) {
      lastErr = e instanceof Error ? e.message : String(e);
    }
  }
  return { ok: false, error: lastErr };
}

export async function checkCloudAvailable(): Promise<boolean> {
  try {
    const res = await fetch(`${LOCAL_API}/health`, {
      headers: { "X-VigilOS-Mode": "cloud" },
    });
    if (!res.ok) return false;
    const data = await res.json();
    const sync = data?.sync as { remote_configured?: boolean } | undefined;
    return Boolean(sync?.remote_configured);
  } catch {
    return false;
  }
}

export async function switchDeployMode(next: DeployMode): Promise<void> {
  if (next === "cloud") {
    await triggerSync();
    const ok = await checkCloudAvailable();
    if (!ok) {
      setDeployMode("local");
      throw new Error(
        "Sin conexión a Supabase. Se mantiene modo LOCAL. Revisa REMOTE_DATABASE_URL.",
      );
    }
  }
  setDeployMode(next);
}
