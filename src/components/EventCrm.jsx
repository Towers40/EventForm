import { Fragment, useState } from "react";
import { IconButton, IcoBack, MenuFila, Chevron, Glyph, IcoHourglass, IcoCheck, IcoShield, SHARE_PATHS } from "./ui.jsx";
import { buildParticipant, groupRegistrations } from "../lib/tickets.js";
import { capacityLabel, isSoldOut } from "../lib/capacity.js";
import { getLocale } from "../lib/i18n.js";
import { profileKeyFor } from "../../shared/profileFields.js";

const SUB  = "rgba(229,238,255,0.5)";
const TEXT = "#ffffff";
const BORDER = "1px solid rgba(255,255,255,0.09)";

const ico = (d) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const ICO_EXPORT = ico(<><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></>);
const ICO_LOCK   = ico(<><rect x="4" y="11" width="16" height="10" rx="2.5" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>);
const ICO_UNLOCK = ico(<><rect x="4" y="11" width="16" height="10" rx="2.5" /><path d="M8 11V7a4 4 0 0 1 7.8-1.2" /></>);
// Menú que se despliega: dos renglones y una flecha hacia abajo (no "…").
const ICO_MENU   = ico(<><path d="M4 6h16" /><path d="M4 11h16" /><path d="m8 15.5 4 4 4-4" /></>);

function exportCsv(event, registrations) {
  const fields = event.fields || [];
  const headers = [
    "Ticket",
    "Fecha",
    "Check-in",
    "Marketing",
    ...fields.map((f) => f.label),
  ];
  const rows = registrations.map((r) => {
    const p = buildParticipant(event, r);
    return [
      r.id,
      new Date(r.ts).toISOString(),
      r.used ? "Sí" : "No",
      r.consentMarketing ? "Sí" : "No",
      ...fields.map((f) => {
        const v = r.data[f.id];
        if (Array.isArray(v)) return v.join("; ");
        if (typeof v === "boolean") return v ? "Sí" : "No";
        return v ?? "";
      }),
    ];
  });
  const csv = [headers, ...rows]
    .map((row) =>
      row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")
    )
    .join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${event.slug || event.id}-inscritos.csv`;
  a.click();
}

const fechaHora = (ms) => new Date(Number(ms)).toLocaleString(getLocale(), { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Valor de un campo tal como lo escribió la persona; correo y teléfono, como
 *  enlace para escribirle o llamarla por su evento. */
function ValorCampo({ field, valor }) {
  if (typeof valor === "boolean" || field.type === "checkbox") return valor ? "Sí" : "No";
  const texto = Array.isArray(valor) ? valor.join(", ") : String(valor);
  const clave = profileKeyFor(field);
  if (clave === "email" && /^[^\s@]+@[^\s@]+$/.test(texto)) return <a href={`mailto:${texto}`}>{texto}</a>;
  if (clave === "phone" && /\d{6,}/.test(texto.replace(/\D/g, ""))) return <a href={`tel:${texto.replace(/[^\d+]/g, "")}`}>{texto}</a>;
  return texto;
}

/**
 * Datos de una persona: lo que respondió en el formulario de ESTE evento, sus
 * entradas y las autorizaciones que dio (con la versión de la Política). Nada
 * más: ni su foto ni datos de su cuenta, que la Política no cubre entregar al
 * organizador.
 */
function DetallePersona({ event, grupo }) {
  const reg = grupo.items[0]; // la inscripción más reciente
  const campos = (event.fields || []).filter((f) => {
    const v = reg.data?.[f.id];
    return !(v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length));
  });
  const promo = grupo.items.some((i) => i.consentMarketing);
  const version = grupo.items.find((i) => i.policyVersion)?.policyVersion;
  return (
    <div className="crm-detalle ef-menu-in">
      <h3>Datos del formulario</h3>
      {campos.length ? (
        <dl className="crm-datos">
          {campos.map((f) => (
            <Fragment key={f.id}>
              <dt translate="no">{f.label}</dt>
              <dd translate="no"><ValorCampo field={f} valor={reg.data[f.id]} /></dd>
            </Fragment>
          ))}
        </dl>
      ) : <p style={{ margin: 0, color: SUB }}>No respondió ningún campo.</p>}

      <h3>{grupo.total === 1 ? "Entrada" : "Entradas"}</h3>
      <dl className="crm-datos">
        {grupo.items.map((i) => (
          <Fragment key={i.id}>
            <dt style={{ fontFamily: "monospace", fontSize: 12 }} translate="no">{i.id}</dt>
            <dd>
              {i.waitlist ? "En lista de espera" : i.approved === false ? "Por aprobar" : i.used ? (i.checkedInAt ? `Ingresó · ${fechaHora(i.checkedInAt)}` : "Ingresó") : "Aún no ingresa"}
              <span style={{ display: "block", fontSize: 12, color: SUB, marginTop: 1 }}>{`Inscrito · ${fechaHora(i.ts)}`}</span>
            </dd>
          </Fragment>
        ))}
      </dl>

      <h3>Autorizaciones</h3>
      <dl className="crm-datos">
        <dt>Tratamiento de datos</dt>
        <dd>{version ? `Aceptó la Política de privacidad (versión ${version})` : "Aceptó la Política de privacidad"}</dd>
        <dt>Promociones</dt>
        <dd className={promo ? undefined : "crm-no-promo"}>{promo ? "Autorizó recibirlas" : "No autorizó: no le envíes publicidad"}</dd>
      </dl>
    </div>
  );
}

// `readOnly`: vista del administrador de la plataforma sobre un evento ajeno —
// solo consulta y exportación (que avisa con `onExport` para registrarla).
export default function EventCrm({ event, onBack, onToggleSoldOut, onShare, onSetApproval, initialFilter = "todos", readOnly = false, onExport }) {
  const regs = event.registrations || [];
  const enFila = event.waitlist || []; // lista de espera, por orden de llegada
  const checked = regs.filter((r) => r.used).length;
  const needsApproval = Boolean(event.requireApproval);
  const pending = regs.filter((r) => r.approved === false).length;

  const [filtro, setFiltro] = useState(initialFilter);
  const [menuOpen, setMenuOpen] = useState(false);
  const [abierta, setAbierta] = useState(null); // persona desplegada (clave del grupo)
  const cerrada = isSoldOut(event);
  // Una fila por persona, no por entrada: quien reservó 3 aparecía 3 veces.
  const grupos = groupRegistrations(event, regs);
  const verFila = filtro === "espera" && enFila.length > 0;
  const gruposFila = groupRegistrations(event, enFila).reverse();
  const conAccion = needsApproval || verFila;
  const darCupo = (ids) => {
    if (cerrada && !confirm("El evento está lleno. ¿Dar un cupo extra a esta persona?")) return;
    onSetApproval?.(ids, true);
  };
  const visibles = verFila ? gruposFila : filtro === "pendientes" ? grupos.filter((g) => g.pendientes > 0) : grupos;

  return (
    <div>
      {/* Volver vive en el encabezado de la app. */}
      {onBack && (
        <div style={{ marginBottom: 20 }}>
          <IconButton title="Volver" tone="soft" onClick={onBack}><IcoBack /></IconButton>
        </div>
      )}

      <div className="panel-card" style={{ marginBottom: 24 }}>
        <div className="panel-card-header">
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 500, color: TEXT }}>CRM — <span translate="no">{event.title}</span></h2>
          <p style={{ margin: "8px 0 0", fontSize: 14, color: SUB }}>
            {capacityLabel(event)} · {checked} ingresaron ·{" "}
            <span style={{ color: cerrada ? "#f87171" : "#34d399", fontWeight: 600 }}>
              {cerrada ? "Venta cerrada" : "Venta abierta"}
            </span>
          </p>
          {enFila.length > 0 && (
            <p style={{ margin: "8px 0 0", fontSize: 13.5, fontWeight: 600, color: SUB }}>
              <Glyph icon={IcoHourglass} />{enFila.length === 1 ? "1 persona en lista de espera" : `${enFila.length} personas en lista de espera`}
            </p>
          )}
          {needsApproval && (
            <p style={{ margin: "8px 0 0", fontSize: 13.5, fontWeight: 700, color: pending ? "#fbbf24" : "#a7f3d0" }}>
              {pending
                ? <><Glyph icon={IcoHourglass} />{`${pending} solicitud${pending === 1 ? "" : "es"} por aprobar — su QR no funciona hasta que la apruebes`}</>
                : <><Glyph icon={IcoCheck} />Sin solicitudes pendientes</>}
            </p>
          )}
        </div>
        {/* Acciones del evento: un solo menú desplegable que se abre aquí
            mismo (empuja la tabla), en vez de tres botones sueltos. */}
        {readOnly ? (
          <div style={{ padding: 16 }}>
            <button type="button" className="soft-btn soft-btn-secondary" onClick={() => { exportCsv(event, regs); onExport?.(); }}>
              Exportar CSV (Excel)
            </button>
          </div>
        ) : (
        <div style={{ padding: 16 }}>
          <button type="button" onClick={() => setMenuOpen((v) => !v)} aria-haspopup="menu" aria-expanded={menuOpen} className="ef-hover-fill"
            style={{ width: "100%", minHeight: 56, display: "flex", alignItems: "center", gap: 12, textAlign: "left", padding: "8px 16px 8px 8px", border: "none", borderRadius: 16, background: "var(--tf-field)", color: "#fff", cursor: "pointer" }}>
            <span style={{ width: 40, height: 40, borderRadius: 12, background: "var(--tf-surface-2)", display: "grid", placeItems: "center", flexShrink: 0 }}>{ICO_MENU}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 16, fontWeight: 500 }}>Opciones</span>
              <span style={{ display: "block", fontSize: 13, color: "var(--tf-muted)", marginTop: 1 }}>Compartir, exportar y venta</span>
            </span>
            <Chevron open={menuOpen} />
          </button>
          {menuOpen && (
            <div role="menu" aria-label="Opciones del evento" className="ef-menu-in" style={{ marginTop: 6, padding: 6, borderRadius: 16, background: "var(--tf-field)" }}>
              <MenuFila role="menuitem" icon={ico(SHARE_PATHS)} label="Compartir enlace" desc="Envía la página de inscripción"
                onClick={() => { setMenuOpen(false); onShare?.(); }} />
              <MenuFila role="menuitem" icon={ICO_EXPORT} label="Exportar CSV (Excel)" desc={regs.length === 1 ? "1 inscripción" : `${regs.length} inscripciones`}
                onClick={() => { setMenuOpen(false); exportCsv(event, regs); }} />
              <MenuFila role="menuitem"
                icon={event.manualSoldOut ? ICO_UNLOCK : ICO_LOCK}
                tone={event.manualSoldOut ? undefined : "danger"}
                label={event.manualSoldOut ? "Reabrir venta de entradas" : "Cerrar venta"}
                desc={event.manualSoldOut ? "Vuelve a aceptar inscripciones" : "Marca el evento como agotado"}
                onClick={() => { setMenuOpen(false); onToggleSoldOut(!event.manualSoldOut); }} />
            </div>
          )}
        </div>
        )}
      </div>

      {/* Filtro: aprobación y lista de espera */}
      {(needsApproval || enFila.length > 0) && (
        <div className="dash-seg crm-filtro">
          {[
            { key: "todos", label: `Todos (${grupos.length})` },
            ...(needsApproval ? [{ key: "pendientes", label: `Por aprobar (${grupos.filter(g => g.pendientes > 0).length})` }] : []),
            ...(enFila.length ? [{ key: "espera", label: `En espera (${gruposFila.length})` }] : []),
          ].map((f) => (
            <button key={f.key} type="button" aria-pressed={filtro === f.key || (f.key === "todos" && filtro === "espera" && !verFila)} onClick={() => setFiltro(f.key)}>
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* Recordatorio para el organizador (Responsable del tratamiento,
          Términos §5): para qué puede usar estos datos. */}
      {verFila && (
        <p className="crm-aviso">
          <IcoHourglass size={18} />
          <span>Van por orden de llegada. Si alguien cancela o subes la capacidad, el cupo pasa solo a la primera persona y le llega su entrada por correo.</span>
        </p>
      )}
      {!readOnly && regs.length > 0 && (
        <p className="crm-aviso">
          <IcoShield size={18} />
          <span>Estos datos te los dieron tus asistentes para este evento. Úsalos solo para gestionarlo y envía promociones únicamente a quien las autorizó. Toca a una persona para ver sus datos.</span>
        </p>
      )}

      <div className="panel-card">
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "rgba(255,255,255,0.09)", textAlign: "left" }}>
                {["Asistente", "Entradas", "Registro", "Ingreso", "Marketing", ...(verFila ? ["Cupo"] : needsApproval ? ["Aprobación"] : [])].map((h) => (
                  <th key={h} style={{ padding: 12, borderBottom: BORDER, color: SUB, fontWeight: 700, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibles.length === 0 ? (
                <tr>
                  <td colSpan={conAccion ? 6 : 5} style={{ padding: 24, textAlign: "center", color: SUB }}>
                    {filtro === "pendientes" ? "No hay solicitudes por aprobar" : "Sin inscripciones aún"}
                  </td>
                </tr>
              ) : (
                visibles.map((g) => {
                  const ids = g.items.map((i) => i.id);
                  const pendientesIds = g.items.filter((i) => i.approved === false).map((i) => i.id);
                  const abiertaEsta = abierta === g.key;
                  return (
                    <Fragment key={g.key}>
                    <tr style={{ borderBottom: abiertaEsta ? "none" : "1px solid rgba(255,255,255,0.05)" }}>
                      <td style={{ padding: 0, color: TEXT }}>
                        <button type="button" className="crm-persona" aria-expanded={abiertaEsta}
                          onClick={() => setAbierta(abiertaEsta ? null : g.key)}>
                          <span style={{ flex: 1, minWidth: 0 }}>
                            <span translate="no" style={{ display: "block", fontWeight: 700 }}>{g.name}</span>
                            {g.email && <span translate="no" style={{ display: "block", fontSize: 11.5, color: SUB, marginTop: 2 }}>{g.email}</span>}
                          </span>
                          <Chevron open={abiertaEsta} />
                        </button>
                      </td>
                      <td style={{ padding: 12, whiteSpace: "nowrap" }}>
                        <span style={{ fontWeight: 800, color: g.total > 1 ? "#34d399" : TEXT, fontSize: 14 }}>{g.total}</span>
                        <span style={{ color: SUB, fontSize: 11.5, marginLeft: 5 }}>{g.total === 1 ? "entrada" : "entradas"}</span>
                        {/* Los códigos solo cuando son pocos: con 5 la celda se vuelve ilegible. */}
                        {g.total <= 3 && (
                          <div style={{ fontFamily: "monospace", fontSize: 10.5, color: SUB, marginTop: 3, lineHeight: 1.5 }}>
                            {ids.join(" · ")}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: 12, color: SUB, whiteSpace: "nowrap" }}>{new Date(g.ts).toLocaleString(getLocale())}</td>
                      <td style={{ padding: 12, whiteSpace: "nowrap" }}>
                        <span style={{
                          background: g.usadas ? "rgba(52,211,153,0.2)" : "rgba(52,211,153,0.15)",
                          color: g.usadas ? "#34d399" : "#a7f3d0",
                          padding: "4px 10px", borderRadius: 100, fontSize: 11, fontWeight: 700,
                        }}>
                          {verFila ? "EN ESPERA" : g.usadas === 0 ? "PENDIENTE" : g.usadas === g.total ? "INGRESÓ" : `${g.usadas}/${g.total} INGRESARON`}
                        </span>
                      </td>
                      <td style={{ padding: 12, color: SUB }}>{g.items.some((i) => i.consentMarketing) ? "Sí" : "No"}</td>
                      {verFila && (
                        <td style={{ padding: 12, whiteSpace: "nowrap" }}>
                          {readOnly ? "—" : (
                            <button type="button" onClick={() => darCupo(ids)}
                              style={{ padding: "6px 14px", borderRadius: 8, fontSize: 11.5, fontWeight: 800, cursor: "pointer", background: "rgba(52,211,153,0.16)", color: "#a7f3d0", border: "1px solid rgba(52,211,153,0.35)" }}>
                              Dar cupo
                            </button>
                          )}
                        </td>
                      )}
                      {needsApproval && !verFila && (
                        <td style={{ padding: 12, whiteSpace: "nowrap" }}>
                          {readOnly ? (
                            <span style={{ color: g.pendientes > 0 ? "#fbbf24" : "#a7f3d0", fontSize: 11, fontWeight: 700 }}>
                              {g.pendientes > 0 ? "PENDIENTE" : "APROBADO"}
                            </span>
                          ) : g.pendientes > 0 ? (
                            <button type="button" onClick={() => onSetApproval?.(pendientesIds, true)}
                              style={{ padding: "6px 14px", borderRadius: 8, fontSize: 11.5, fontWeight: 800, cursor: "pointer", background: "rgba(52,211,153,0.16)", color: "#a7f3d0", border: "1px solid rgba(52,211,153,0.35)" }}>
                              {g.pendientes === g.total ? `Aprobar ${g.total > 1 ? "las " + g.total : ""}` : `Aprobar ${g.pendientes} restantes`}
                            </button>
                          ) : (
                            <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                              <span style={{ background: "rgba(52,211,153,0.15)", color: "#a7f3d0", padding: "4px 10px", borderRadius: 100, fontSize: 11, fontWeight: 700 }}>
                                APROBADO
                              </span>
                              {g.usadas === 0 && (
                                <button type="button" onClick={() => onSetApproval?.(ids, false)}
                                  style={{ padding: "4px 10px", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer", background: "transparent", color: SUB, border: BORDER }}>
                                  Revocar
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                    {abiertaEsta && (
                      <tr className="crm-detalle-fila">
                        <td colSpan={conAccion ? 6 : 5}><DetallePersona event={event} grupo={g} /></td>
                      </tr>
                    )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
