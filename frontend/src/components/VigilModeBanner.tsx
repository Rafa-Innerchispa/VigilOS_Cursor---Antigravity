import { useEffect, useState } from "react";
import {
  checkCloudAvailable,
  deployModeLabel,
  getDeployMode,
  switchDeployMode,
  triggerSync,
  type DeployMode,
} from "../deployMode";
import { API_BASE_URL, refreshApiBaseUrl } from "../api";

export default function VigilModeBanner() {
  const [mode, setMode] = useState<DeployMode>(getDeployMode());
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [cloudOk, setCloudOk] = useState<boolean | null>(null);

  useEffect(() => {
    const onChange = () => setMode(getDeployMode());
    window.addEventListener("vigilos-mode-change", onChange);
    return () => window.removeEventListener("vigilos-mode-change", onChange);
  }, []);

  useEffect(() => {
    const tick = async () => {
      const ok = await checkCloudAvailable();
      setCloudOk(ok);
      if (mode === "cloud" && !ok) {
        switchDeployMode("local");
        refreshApiBaseUrl();
        setMode("local");
        setSyncMsg("Sin nube — cambiado a LOCAL automáticamente");
      }
    };
    tick();
    const id = window.setInterval(tick, 45000);
    return () => window.clearInterval(id);
  }, [mode]);

  const switchMode = async (next: DeployMode) => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      if (next === "cloud") {
        const syncRes = await triggerSync();
        if (syncRes.ok === false) {
          setSyncMsg(`Sync: ${syncRes.error}`);
        }
        await switchDeployMode("cloud");
      } else {
        switchDeployMode("local");
      }
      refreshApiBaseUrl();
      setMode(getDeployMode());
      setSyncMsg(next === "cloud" ? "Modo NUBE activo (Supabase)" : "Modo LOCAL activo (SQLite)");
    } catch (e) {
      setSyncMsg(e instanceof Error ? e.message : "Error al cambiar modo");
      setMode(getDeployMode());
      refreshApiBaseUrl();
    } finally {
      setSyncing(false);
    }
  };

  const onSync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const r = await triggerSync();
      setSyncMsg(
        r.ok === false ? `Error: ${r.error}` : "Réplica local ↔ nube completada",
      );
    } catch (e) {
      setSyncMsg(e instanceof Error ? e.message : "Error de sincronización");
    } finally {
      setSyncing(false);
    }
  };

  const isLocalApi =
    API_BASE_URL.includes("localhost") || API_BASE_URL.includes("127.0.0.1");

  return (
    <div
      className={`sticky top-0 z-[100] border-b px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
        mode === "local"
          ? "bg-amber-950/90 border-amber-500/40"
          : "bg-sky-950/90 border-sky-500/40"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 font-semibold">
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${mode === "local" ? "bg-amber-400" : "bg-sky-400"}`}
          />
          <span>{deployModeLabel(mode)}</span>
        </div>
        <span className="text-slate-400 font-normal text-[10px]">
          API: {API_BASE_URL.replace("https://", "")}
          {!isLocalApi ? " (remota)" : ""}
          {cloudOk === false ? " · Supabase no disponible" : ""}
        </span>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          disabled={syncing}
          onClick={() => switchMode("local")}
          className={`px-2.5 py-1 rounded-lg border ${
            mode === "local"
              ? "bg-amber-600 border-amber-500 text-white"
              : "border-white/10 text-slate-300 hover:bg-white/5"
          }`}
        >
          Local
        </button>
        <button
          type="button"
          disabled={syncing}
          onClick={() => switchMode("cloud")}
          className={`px-2.5 py-1 rounded-lg border ${
            mode === "cloud"
              ? "bg-sky-600 border-sky-500 text-white"
              : "border-white/10 text-slate-300 hover:bg-white/5"
          }`}
        >
          Nube
        </button>
        <button
          type="button"
          disabled={syncing}
          onClick={onSync}
          className="px-2.5 py-1 rounded-lg border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-50"
        >
          {syncing ? "…" : "Sincronizar BD"}
        </button>
        {syncMsg && (
          <span className="text-[10px] text-slate-300 max-w-[240px]">{syncMsg}</span>
        )}
      </div>
    </div>
  );
}
