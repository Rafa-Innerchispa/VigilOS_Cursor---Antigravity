import { useEffect, useState } from "react";
import { listarUsuarios, aprobarUsuario } from "../api";

interface AdminDashboardProps {
  user: any;
  onLogout: () => void;
}

export default function AdminDashboard({ user, onLogout }: AdminDashboardProps) {
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const cargarUsuarios = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listarUsuarios();
      setUsuarios(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar usuarios");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, []);

  const handleUpdateUser = async (userId: string, aprobado: boolean, rol: string) => {
    setSuccess(null);
    setError(null);
    try {
      await aprobarUsuario({ user_id: userId, aprobado, rol });
      setSuccess("Usuario actualizado correctamente");
      cargarUsuarios(); // recargar
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar usuario");
    }
  };

  const getRolLabel = (rol: string) => {
    switch (rol) {
      case "admin": return "Administrador";
      case "guardia_lobby_principal": return "Lobby Principal (Peatonal)";
      case "guardia_lobby_estudios": return "Estudios Bellini (Peatonal)";
      case "guardia_garita_entrada": return "Garita de Entrada (Vehicular)";
      case "guardia_garita_salida": return "Garita de Salida (Vehicular)";
      case "residente": return "Residente";
      case "pendiente": return "Pendiente de Asignación";
      default: return rol;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-white/10 px-4 py-4 flex items-center justify-between max-w-5xl mx-auto">
        <div>
          <p className="text-xs uppercase tracking-widest text-sky-400">Panel de Control</p>
          <h1 className="text-xl font-bold">Administrador: {user.nombre_completo}</h1>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-slate-300 hover:bg-white/5 transition-colors"
        >
          Cerrar Sesión
        </button>
      </header>

      <main className="max-w-5xl mx-auto p-4 space-y-6">
        <div className="bg-slate-900 border border-white/10 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white">Aprobación y Asignación de Garitas</h2>
            <button
              type="button"
              onClick={cargarUsuarios}
              className="text-xs text-sky-400 border border-sky-500/20 bg-sky-500/5 px-2.5 py-1.5 rounded-lg hover:bg-sky-500/10 transition-colors"
            >
              Recargar Lista
            </button>
          </div>

          {error && (
            <p className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2 mb-4">
              {error}
            </p>
          )}
          {success && (
            <p className="text-sm text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2 mb-4">
              {success}
            </p>
          )}

          {loading ? (
            <p className="text-sm text-slate-400 animate-pulse text-center py-10">Cargando usuarios...</p>
          ) : usuarios.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-10">No hay otros usuarios registrados en el sistema.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-slate-300">
                <thead className="text-xs uppercase bg-white/5 text-slate-400">
                  <tr>
                    <th scope="col" className="px-4 py-3">Nombre</th>
                    <th scope="col" className="px-4 py-3">Correo</th>
                    <th scope="col" className="px-4 py-3">Estado actual</th>
                    <th scope="col" className="px-4 py-3">Garita / Rol asignado</th>
                    <th scope="col" className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {usuarios.map((u) => {
                    const isCurrentUser = u.id === user.id;
                    return (
                      <tr key={u.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-4 py-4 font-medium text-white">{u.nombre_completo}</td>
                        <td className="px-4 py-4 font-mono text-xs">{u.email}</td>
                        <td className="px-4 py-4">
                          <span
                            className={`text-xs px-2 py-0.5 rounded font-bold uppercase ${
                              u.aprobado
                                ? "bg-emerald-500/10 text-emerald-400"
                                : "bg-rose-500/10 text-rose-400"
                            }`}
                          >
                            {u.aprobado ? "Aprobado" : "Pendiente"}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-xs font-semibold text-sky-300">
                          {getRolLabel(u.rol)}
                        </td>
                        <td className="px-4 py-4 text-right">
                          {isCurrentUser ? (
                            <span className="text-xs text-slate-500 italic">Eres tú</span>
                          ) : (
                            <div className="flex items-center justify-end gap-2">
                              {/* Selector de rol */}
                              <select
                                defaultValue={u.rol}
                                id={`rol-${u.id}`}
                                className="bg-slate-950 border border-white/10 rounded px-2 py-1 text-xs text-white outline-none focus:border-sky-500 h-8"
                              >
                                <option value="pendiente">Pendiente</option>
                                <option value="guardia_lobby_principal">Lobby Principal (Peatonal)</option>
                                <option value="guardia_lobby_estudios">Estudios Bellini (Peatonal)</option>
                                <option value="guardia_garita_entrada">Garita Entrada (Vehicular)</option>
                                <option value="guardia_garita_salida">Garita Salida (Vehicular)</option>
                                <option value="residente">Residente</option>
                                <option value="admin">Administrador</option>
                              </select>

                              {/* Botón aprobar/desaprobar */}
                              <button
                                type="button"
                                onClick={() => {
                                  const select = document.getElementById(`rol-${u.id}`) as HTMLSelectElement;
                                  const selectedRol = select?.value || "pendiente";
                                  const nextAprobado = selectedRol !== "pendiente";
                                  handleUpdateUser(u.id, nextAprobado, selectedRol);
                                }}
                                className="h-8 rounded bg-sky-600 px-3 text-xs font-semibold hover:bg-sky-500 transition-colors text-white"
                              >
                                Guardar
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
