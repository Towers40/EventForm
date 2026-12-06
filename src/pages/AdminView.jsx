// Administración: inscritos de TODOS los eventos (solo el dueño de la
// plataforma, SUPER_ADMIN_EMAIL). Scan In es el Encargado de esos datos y los
// Términos autorizan al administrador a consultarlos para soporte,
// trazabilidad, prevención de fraude y obligaciones legales. El servidor deja
// constancia de cada consulta y exportación (tabla audit_log), que se ve aquí
// mismo en "Registro de consultas".
import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { getLocale } from "../lib/i18n.js";
import { MenuFila, Chevron, IcoSearch } from "../components/ui.jsx";
import EventCrm from "../components/EventCrm.jsx";

const SUB = "var(--tf-muted)";

function fecha(iso) {
  if (!iso) return "Sin fecha";
  const [y, m, d] = String(iso).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(getLocale(), { day: "numeric", month: "short", year: "numeric" });
}

const ACCIONES = { view_registrations: "Consultó inscritos", export_csv: "Exportó CSV" };

export default function AdminView({ token, onOpen }) {
  const [q, setQ] = useState("");
  const [buscar, setBuscar] = useState("");
  const [events, setEvents] = useState(null);
  const [error, setError] = useState("");
  const [registroAbierto, setRegistroAbierto] = useState(false);
  const [registro, setRegistro] = useState(null);

  useEffect(() => {
    let vivo = true;
    api.adminEvents(token, buscar)
      .then((r) => { if (vivo) { setEvents(r.events || []); setError(""); } })
      .catch((e) => { if (vivo) setError(e.message || "No se pudieron cargar los eventos."); });
    return () => { vivo = false; };
  }, [token, buscar]);

  // La búsqueda espera a que se deje de escribir.
  useEffect(() => {
    const t = setTimeout(() => setBuscar(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  const abrirRegistro = async () => {
    const abrir = !registroAbierto;
    setRegistroAbierto(abrir);
    if (abrir) {
      try { setRegistro((await api.adminAuditLog(token)).entries || []); }
      catch { setRegistro([]); }
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: 30, fontWeight: 600, letterSpacing: "-0.03em", margin: "8px 0 8px" }}>Inscritos de todos los eventos</h1>
      <p style={{ margin: "0 0 20px", fontSize: 14, color: SUB, lineHeight: 1.5 }}>
        Como encargado, Scan In puede consultar los inscritos de cualquier evento para soporte y
        trazabilidad. Cada consulta y exportación queda registrada.
      </p>

      <div style={{ position: "relative", marginBottom: 16 }}>
        <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: SUB, lineHeight: 0 }}><IcoSearch size={18} /></span>
        <input className="tf-input-line" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Busca por evento, organizador o correo…"
          style={{ paddingLeft: 46, fontSize: 16 }} />
      </div>

      {error && <p style={{ color: "#f87171", fontSize: 14 }}>{error}</p>}
      {!events && !error && <p style={{ color: SUB }}>Cargando eventos…</p>}
      {events && events.length === 0 && <p style={{ color: SUB }}>No hay eventos con esos filtros.</p>}

      {events && events.length > 0 && (
        <div className="panel-card" style={{ padding: 6, marginBottom: 20 }}>
          {events.map((e) => (
            <button key={e.id} type="button" className="ef-hover-fill" onClick={() => onOpen(e.id)}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, textAlign: "left", padding: "12px 12px", border: "none", borderRadius: 14, background: "transparent", color: "#fff", cursor: "pointer" }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span translate="no" style={{ display: "block", fontSize: 15.5, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.title || "Sin título"}</span>
                <span style={{ display: "block", fontSize: 13, color: SUB, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {fecha(e.startDate)}{e.city ? ` · ${e.city}` : ""} · <span translate="no">{e.host.name || e.host.email}</span>
                </span>
              </span>
              <span style={{ textAlign: "right", flexShrink: 0 }}>
                <span style={{ display: "block", fontSize: 17, fontWeight: 600 }}>{e.regs}</span>
                <span style={{ display: "block", fontSize: 11.5, color: SUB }}>inscritos</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Registro de consultas: la trazabilidad del propio acceso de admin. */}
      <button type="button" onClick={abrirRegistro} aria-expanded={registroAbierto} className="ef-hover-fill"
        style={{ width: "100%", minHeight: 56, display: "flex", alignItems: "center", gap: 12, textAlign: "left", padding: "8px 16px", border: "none", borderRadius: 16, background: "var(--tf-field)", color: "#fff", cursor: "pointer" }}>
        <span style={{ flex: 1, fontSize: 16, fontWeight: 500 }}>Registro de consultas</span>
        <Chevron open={registroAbierto} />
      </button>
      {registroAbierto && (
        <div className="ef-menu-in" style={{ marginTop: 6, padding: 6, borderRadius: 16, background: "var(--tf-field)" }}>
          {!registro && <p style={{ color: SUB, padding: 10, margin: 0 }}>Cargando…</p>}
          {registro && registro.length === 0 && <p style={{ color: SUB, padding: 10, margin: 0 }}>Aún no hay consultas registradas.</p>}
          {registro && registro.map((r) => (
            <MenuFila key={r.id} role="menuitem"
              icon={<span style={{ fontSize: 11, fontWeight: 700 }}>{r.action === "export_csv" ? "CSV" : "VER"}</span>}
              label={ACCIONES[r.action] || r.action}
              desc={`${new Date(r.createdAt).toLocaleString(getLocale())} · ${r.eventTitle || r.targetId} · ${r.actorEmail || ""}`}
              onClick={() => r.targetId && onOpen(r.targetId)} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Inscritos de un evento ajeno, en modo solo lectura (la consulta queda registrada). */
export function AdminEventView({ token, id }) {
  const [ev, setEv] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vivo = true;
    api.adminEvent(token, id)
      .then((r) => { if (vivo) setEv(r.event); })
      .catch((e) => { if (vivo) setError(e.message || "No se pudo cargar el evento."); });
    return () => { vivo = false; };
  }, [token, id]);

  if (error) return <p style={{ color: "#f87171" }}>{error}</p>;
  if (!ev) return <p style={{ color: SUB }}>Cargando…</p>;

  return (
    <div>
      <div className="panel-card" style={{ padding: "14px 18px", marginBottom: 16 }}>
        <p style={{ margin: 0, fontSize: 13, color: SUB }}>Organizador (responsable de los datos)</p>
        <p translate="no" style={{ margin: "2px 0 0", fontSize: 15.5, color: "#fff", fontWeight: 500 }}>
          {ev.host?.name || "—"} <span style={{ color: SUB, fontWeight: 400 }}>· {ev.host?.email}</span>
        </p>
        <p style={{ margin: "8px 0 0", fontSize: 12.5, color: "#fbbf24" }}>
          Acceso de administrador: esta consulta quedó registrada.
        </p>
      </div>
      <EventCrm event={ev} readOnly onExport={() => api.adminAudit(token, "export_csv", ev.id).catch(() => {})} />
    </div>
  );
}
