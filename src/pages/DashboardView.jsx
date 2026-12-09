import { useMemo, useState } from "react";
import { getCapacityMax } from "../lib/capacity.js";
import { SHARE_PATHS } from "../components/ui.jsx";
import { CategoryIcon } from "../lib/categoryIcons.jsx";
import { useIsDesktop } from "../lib/useMediaQuery.js";
import "../styles/typeform.css";
import { coverImgStyle } from "../lib/images.js";
import { mes, getLocale } from "../lib/i18n.js";
import { BarraProgreso, GrupoAvatares } from "../lib/astryx.jsx";
import { profileKeyFor } from "../../shared/profileFields.js";
import { calcularEmbudo, calcularVuelven, calcularCiudades, calcularEdades } from "./dashboardDatos.js";

// ─── Dashboard del organizador ──────────────────────────────────────────────
//
// Pensado para responder, en este orden, lo que un organizador se pregunta:
//   1. ¿Hay algo que requiera mi acción?   → avisos (solicitudes por aprobar)
//   2. ¿Cómo voy?                          → 4 cifras grandes
//   3. ¿Va a más o a menos?                → inscripciones en el tiempo
//   4. ¿Qué es lo próximo?                 → próximo evento con accesos directos
//   5. ¿Qué funciona mejor?                → tabla de eventos (tocable)
//   6. ¿Dónde se pierde gente?             → embudo visitas → inscritos → entraron
//   7. ¿Quién viene y quién repite?        → público y "público que vuelve"
// La estructura sigue las plantillas de Astryx "dashboard" y
// "dashboard-cohort-funnel", con datos reales y la estética de Scan In.
// Dos filtros arriba (periodo y evento) gobiernan TODO lo de debajo; antes las
// cifras eran globales y el detalle por evento vivía escondido en un acordeón.

const TEXT  = "#ffffff";
const SUB   = "rgba(229,238,255,0.64)";
const MUTED = "rgba(229,238,255,0.42)";
const ACCENT = "var(--tf-accent)";
// Colores de datos, validados con el script de dataviz contra el fondo de las
// tarjetas (#1c1c1c): género = categóricos que pasan daltonismo (esmeralda /
// violeta; el rosa anterior no se distinguía con deuteranopía) + gris neutro;
// embudo = rampa ordinal de un solo tono. Cada etapa conserva su tono.
const GEN_H = "#10b981";
const GEN_M = "#9887ef";
const GEN_O = "#6b6b6b";
const TONO_ETAPA = { visitas: "#047857", inscritos: "#10b981", entraron: "#6ee7b7" };
const DIA = 86400000;
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Fecha del evento (YYYY-MM-DD), venga del campo nuevo o del viejo. */
const fechaDe = (ev) => ev.startDate || ev.date || "";
/** Hoy en local como YYYY-MM-DD (comparable como texto con fechaDe). */
const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const esProximo = (ev, hoy) => (ev.endDate || fechaDe(ev) || "9999") >= hoy;

function fechaCorta(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? `${Number(m[3])} ${mes(Number(m[2]) - 1, "short", MESES_CORTOS)}` : "Sin fecha";
}
function diasHasta(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!m) return null;
  const objetivo = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  return Math.round((objetivo - hoy) / DIA);
}
const enDias = (n) => n == null ? "" : n <= 0 ? "Hoy" : n === 1 ? "Mañana" : `En ${n} días`;
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : null);

// ── Género (solo si el formulario lo pregunta) ───────────────────────────────
function generoDe(valor) {
  const v = String(valor ?? "").trim().toLowerCase();
  if (!v) return null;
  if (/^(h|hombre|hombres|masculino|masc|male|man)$/.test(v)) return "h";
  if (/^(mujer|mujeres|femenino|fem|female|woman|f)$/.test(v)) return "m";
  return "otro";
}
function generoDeEventos(eventos) {
  let h = 0, m = 0, o = 0;
  for (const ev of eventos) {
    const campo = (ev.fields || []).find((f) => /g[eé]ner|sexo/i.test(f.label || ""));
    if (!campo) continue;
    for (const r of ev.registrations || []) {
      const g = generoDe(r.data?.[campo.id]);
      if (g === "h") h++; else if (g === "m") m++; else if (g) o++;
    }
  }
  return { h, m, o, total: h + m + o };
}

// ── Piezas ──────────────────────────────────────────────────────────────────
function Kpi({ valor, etiqueta, nota, notaColor }) {
  return (
    <div className="panel-card" style={{ padding: "18px 10px 16px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ fontSize: 34, fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1, color: TEXT }}>{valor}</div>
      <div style={{ fontSize: 13.5, color: SUB, marginTop: 8 }}>{etiqueta}</div>
      {nota && <div style={{ fontSize: 12, color: notaColor || MUTED, marginTop: 4, fontWeight: notaColor ? 600 : 400 }}>{nota}</div>}
    </div>
  );
}

function Seccion({ titulo, accion, children, style }) {
  return (
    <section className="panel-card" style={{ padding: "18px 16px", marginBottom: 12, ...style }}>
      {(titulo || accion) && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 14 }}>
          <h2 style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.015em", margin: 0 }}>{titulo}</h2>
          {accion}
        </div>
      )}
      {children}
    </section>
  );
}

/** Barra de inscritos (Astryx ProgressBar). Roja desde el 90 % solo si hay
 *  aforo: sin aforo, `max` es una referencia y llenarla no es un aviso. */
function Barra({ valor, max, alto = 6, conAforo = false, etiqueta = "Inscritos frente al aforo" }) {
  return <BarraProgreso valor={valor} max={max} alto={alto} etiqueta={etiqueta} avisarLleno={conAforo} />;
}

const MAX_CARAS = 5;

/** Nombre del inscrito para sus iniciales: el campo "nombre" del formulario
 *  (el que el organizador ya ve en su lista) o, si no hay, el correo. Sin
 *  foto de perfil: la Política no contempla dársela al organizador. */
function nombreInscrito(ev, r) {
  const campo = (ev.fields || []).find((f) => profileKeyFor(f) === "name");
  const v = campo ? r.data?.[campo.id] : null;
  if (typeof v === "string" && v.trim()) return v.trim();
  return (r.email || "").split("@")[0] || "?";
}

/** Últimos inscritos de un evento, con "+N" para el resto (Astryx AvatarGroup). */
function UltimosInscritos({ ev }) {
  const regs = ev.registrations || [];
  if (!regs.length) return null;
  const ultimos = [...regs].sort((a, b) => Number(b.ts) - Number(a.ts)).slice(0, MAX_CARAS);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 14 }}>
      <GrupoAvatares
        nombres={ultimos.map((r) => nombreInscrito(ev, r))}
        resto={regs.length - ultimos.length}
        etiqueta="Últimos inscritos"
      />
      <span style={{ fontSize: 13, color: SUB }}>Últimos inscritos</span>
    </div>
  );
}

function AccionChica({ children, onClick, icono }) {
  return (
    <button type="button" onClick={onClick} className="ef-hover-fill"
      style={{
        flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5,
        padding: "10px 4px 9px", border: "none", borderRadius: 14, cursor: "pointer",
        background: "rgba(255,255,255,0.08)", color: TEXT, fontSize: 12.5, fontWeight: 500,
      }}>
      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icono}</svg>
      {children}
    </button>
  );
}

/** Inscripciones agrupadas por día (o semana) en la ventana elegida. */
function GraficoInscripciones({ regs, rango, alto = 110 }) {
  const { cubos, total, previo } = useMemo(() => {
    const finHoy = new Date(); finHoy.setHours(23, 59, 59, 999);
    const dias = rango;
    const porSemana = dias > 31;
    const tam = porSemana ? 7 : 1;
    const n = Math.ceil(dias / tam);
    const inicio = finHoy.getTime() - dias * DIA + 1;
    const arr = Array.from({ length: n }, (_, i) => {
      const desde = new Date(inicio + i * tam * DIA);
      return { n: 0, desde };
    });
    let tot = 0, prev = 0;
    for (const r of regs) {
      const t = Number(r.ts) || 0;
      if (t >= inicio && t <= finHoy.getTime()) {
        const i = Math.min(n - 1, Math.floor((t - inicio) / (tam * DIA)));
        arr[i].n++; tot++;
      } else if (t >= inicio - dias * DIA && t < inicio) prev++;
    }
    return { cubos: arr, total: tot, previo: prev };
  }, [regs, rango]);

  const max = Math.max(1, ...cubos.map((c) => c.n));
  const delta = previo > 0 ? Math.round(((total - previo) / previo) * 100) : null;
  const etiqueta = (d) => `${d.getDate()} ${mes(d.getMonth(), "short", MESES_CORTOS)}`;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 14 }}>
        <span style={{ fontSize: 30, fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1 }}>{total}</span>
        <span style={{ fontSize: 13.5, color: SUB }}>inscripciones</span>
        {delta != null && (
          <span style={{ marginLeft: "auto", fontSize: 12.5, fontWeight: 600, padding: "3px 8px", borderRadius: 999,
            color: delta >= 0 ? "#6ee7b7" : "#fca5a5", background: delta >= 0 ? "rgba(52,211,153,0.14)" : "rgba(248,113,113,0.14)" }}>
            <svg width={11} height={11} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ marginRight: 4, verticalAlign: "-1px" }}>
              <path d={delta >= 0 ? "M12 5l8 12H4z" : "M12 19L4 7h16z"} />
            </svg>
            <span>{`${Math.abs(delta)}% vs. periodo anterior`}</span>
          </span>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: cubos.length > 20 ? 2 : 5, height: alto }}
        role="img" aria-label={`${total} inscripciones en los últimos ${rango} días`}>
        {cubos.map((c, i) => (
          <div key={i} title={`${etiqueta(c.desde)}: ${c.n}`}
            style={{
              flex: 1, minWidth: 0, borderRadius: 4,
              height: c.n ? `${Math.max(8, (c.n / max) * 100)}%` : 3,
              background: c.n ? ACCENT : "rgba(255,255,255,0.12)",
              opacity: c.n ? 0.95 : 1,
            }} />
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: MUTED, marginTop: 8 }}>
        <span>{etiqueta(cubos[0].desde)}</span>
        <span>Hoy</span>
      </div>
    </div>
  );
}

// ── Piezas nuevas: embudo, público, público que vuelve, tabla ───────────────
const fmtNum = (x) => new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 1 }).format(x);
const isoDeMs = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Control segmentado con la anatomía del SegmentedControl de Astryx (pista
 *  gris, el elegido en píldora blanca). Hecho aquí: el de Astryx arrastra su
 *  sistema de capas y gestos (~70 KB gzip) para tres botones. */
function Segmentos({ etiqueta, valor, opciones, onCambio }) {
  return (
    <div className="dash-seg" role="radiogroup" aria-label={etiqueta}>
      {opciones.map(([v, l]) => {
        const activo = String(v) === String(valor);
        return (
          <button key={v} type="button" role="radio" aria-checked={activo} tabIndex={activo ? 0 : -1}
            className={activo ? "is-on" : undefined}
            onClick={() => onCambio(String(v))}
            onKeyDown={(e) => {
              if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
              e.preventDefault();
              const i = opciones.findIndex(([x]) => String(x) === String(valor));
              const n = (i + (e.key === "ArrowRight" ? 1 : -1) + opciones.length) % opciones.length;
              onCambio(String(opciones[n][0]));
              e.currentTarget.parentElement.children[n]?.focus();
            }}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

function FlechaDer() {
  return (
    <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
const ICO_BAJA = (
  <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 7 7 7 4-4 7 7" /><path d="M14 17h7v-7" /></svg>
);

/** Embudo Visitas → Inscritos → Entraron, con la caída de cada paso. */
function Embudo({ datos }) {
  const { etapas, pasos, desde, conVisitas, hayPasados } = datos;
  const max = Math.max(1, ...etapas.map((x) => x.n));
  return (
    <Seccion titulo="Embudo"
      accion={conVisitas ? (
        <span style={{ fontSize: 12.5, color: MUTED, whiteSpace: "nowrap" }}>
          <span>Visitas desde</span> <span>{fechaCorta(isoDeMs(desde))}</span>
        </span>
      ) : null}>
      <div className="dash-embudo" role="list">
        {etapas.map((x) => (
          <div key={x.clave} className="dash-embudo-fila" role="listitem">
            <span className="dash-embudo-etq">{x.etiqueta}</span>
            <span className="dash-embudo-pista" aria-hidden="true">
              <span style={{ width: `${(x.n / max) * 100}%`, background: TONO_ETAPA[x.clave] }} />
            </span>
            <span className="dash-embudo-n">{x.n}</span>
          </div>
        ))}
      </div>
      {pasos.length > 0 && (
        <div className="dash-pasos">
          {pasos.map((p) => (
            <div key={p.de} className="dash-paso">
              <div className="dash-paso-etq"><span>{p.de}</span><FlechaDer /><span>{p.a}</span></div>
              <div className="dash-paso-valor">
                <span className="dash-paso-pct">{p.pct == null ? "—" : `${fmtNum(p.pct)}%`}</span>
                {p.pct != null && p.pct < 100 && (
                  <span className="dash-chip">{ICO_BAJA}{`−${fmtNum(Math.round((100 - p.pct) * 10) / 10)}%`}</span>
                )}
              </div>
              <div className="dash-paso-nota">
                {p.a === "Entraron" ? `${p.n} de ${p.base} entraron` : `${p.n} de ${p.base} visitas`}
              </div>
            </div>
          ))}
        </div>
      )}
      {!conVisitas && (
        <p className="dash-nota">Las visitas a la página de tus eventos se cuentan desde ahora. Aquí verás cuántas terminan en inscripción.</p>
      )}
      {!hayPasados && etapas.some((x) => x.n > 0) && (
        <p className="dash-nota">La asistencia aparece cuando pase el evento.</p>
      )}
    </Seccion>
  );
}

/** Barras horizontales de un solo tono, una por categoría (ciudad, edad). */
function BarrasLista({ filas, total, propias }) {
  const max = Math.max(1, ...filas.map((f) => f.n));
  return (
    <div className="dash-lista">
      {filas.map((f) => (
        <div key={f.etiqueta} className="dash-lista-fila">
          <span className="dash-lista-etq" translate={propias && f.propio ? "no" : undefined}>{f.etiqueta}</span>
          <span className="dash-lista-pista" aria-hidden="true"><span style={{ width: `${(f.n / max) * 100}%` }} /></span>
          <span className="dash-lista-val"><b>{pct(f.n, total)}%</b> <span>{f.n}</span></span>
        </div>
      ))}
    </div>
  );
}

function Subtitulo({ children }) {
  return <h3 style={{ fontSize: 13.5, fontWeight: 600, color: SUB, margin: "18px 0 10px", letterSpacing: 0 }}>{children}</h3>;
}

/** Público: género (barra segmentada), ciudad y edad (barras). */
function Publico({ genero, ciudades, edades }) {
  if (!genero.total && !ciudades.total && !edades.total) return null;
  const partes = [["Hombres", genero.h, GEN_H], ["Mujeres", genero.m, GEN_M], ["Otro / sin responder", genero.o, GEN_O]];
  const visibles = partes.filter(([, n]) => n > 0);
  return (
    <Seccion titulo="Público">
      {genero.total > 0 && (<>
        <Subtitulo>Género</Subtitulo>
        <div className="dash-segmentada" aria-hidden="true">
          {visibles.map(([l, n, c]) => <span key={l} style={{ flex: n, background: c }} />)}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px", marginTop: 10, fontSize: 13, color: SUB }}>
          {partes.filter(([, n], i) => n > 0 || i < 2).map(([l, n, c]) => (
            <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 9, height: 9, borderRadius: 2, background: c }} />
              <span>{l}</span> <b style={{ color: TEXT, fontWeight: 600 }}>{pct(n, genero.total)}%</b>
            </span>
          ))}
        </div>
      </>)}
      {ciudades.total > 0 && (<>
        <Subtitulo>Ciudad</Subtitulo>
        <BarrasLista filas={ciudades.filas} total={ciudades.total} propias />
      </>)}
      {edades.total > 0 && (<>
        <Subtitulo>Edad</Subtitulo>
        <BarrasLista filas={edades.filas} total={edades.total} />
      </>)}
    </Seccion>
  );
}

/** Tabla con la anatomía de la de Astryx (columnas con `key`, `header`,
 *  `width`, `align`, `renderCell`; filas compactas con divisor), pero en un
 *  <table> semántico: la de Astryx trae menús, capas y gestos (~60 KB gzip)
 *  que aquí no se usan, y para 8 filas no compensa. */
function Tabla({ columnas, filas, etiqueta, hover = false }) {
  return (
    <table className={`dash-tabla-t${hover ? " dash-tabla-hover" : ""}`} aria-label={etiqueta}>
      <colgroup>{columnas.map((c) => <col key={c.key} style={c.width ? { width: c.width } : undefined} />)}</colgroup>
      <thead>
        <tr>{columnas.map((c) => <th key={c.key} scope="col" style={{ textAlign: c.align || "start" }}>{c.header}</th>)}</tr>
      </thead>
      <tbody>
        {filas.map((f) => (
          <tr key={f.id}>{columnas.map((c) => <td key={c.key} style={{ textAlign: c.align || "start" }}>{c.renderCell(f)}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

/** Color de una celda de "público que vuelve": esmeralda más intenso cuanto
 *  más gente vuelve (un solo tono). El texto, blanco u oscuro, el que más
 *  contraste dé sobre el color resultante. */
function colorCelda(p) {
  const a = 0.14 + 0.86 * (p / 100);
  const mezcla = [16, 185, 129].map((c, i) => a * c + (1 - a) * [28, 28, 28][i]);
  const lin = (c) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin(mezcla[0]) + 0.7152 * lin(mezcla[1]) + 0.0722 * lin(mezcla[2]);
  const conBlanco = 1.05 / (L + 0.05);
  const conOscuro = (L + 0.05) / 0.0555;
  return { background: `rgba(16,185,129,${a.toFixed(2)})`, color: conBlanco >= conOscuro ? "#ffffff" : "#03140c" };
}

function Celda({ c }) {
  if (!c) return <span className="dash-calor-vacio">—</span>;
  return <span className="dash-calor" style={colorCelda(c.pct)}>{c.pct}%</span>;
}

const personasTxt = (n) => (n === 1 ? "1 persona" : `${n} personas`);

/** Público que vuelve: cohortes por evento (plantilla dashboard-cohort-funnel). */
function Vuelven({ datos }) {
  const columnas = [
    {
      key: "evento", header: "Evento", width: null,
      renderCell: (f) => (
        <span className="dash-celda-ev">
          <span className="dash-celda-tit" translate="no">{f.ev.title || "Sin título"}</span>
          <span className="dash-celda-sub"><span>{fechaCorta(fechaDe(f.ev))}</span> · <span>{personasTxt(f.tam)}</span></span>
        </span>
      ),
    },
    ...[0, 1, 2, 3].map((k) => ({
      key: `c${k}`, header: k === 0 ? "Siguiente" : `+${k + 1}`, width: k === 0 ? 68 : 52, align: "center",
      renderCell: (f) => <Celda c={f.celdas[k]} />,
    })),
  ];
  return (
    <Seccion titulo="Público que vuelve"
      accion={datos.personas > 0 ? <span style={{ fontSize: 12.5, color: MUTED, whiteSpace: "nowrap" }}>{`${datos.repiten} de ${datos.personas} repiten`}</span> : null}>
      <p className="dash-nota" style={{ margin: "-4px 0 12px" }}>De quienes se inscribieron a cada evento, cuántos se inscribieron también a los siguientes.</p>
      <div className="dash-tabla">
        <Tabla columnas={columnas} filas={datos.filas} etiqueta="Público que vuelve" />
      </div>
    </Seccion>
  );
}

/** Tus eventos: tabla (plantilla dashboard). Tocar uno lo elige en el filtro. */
function TusEventos({ eventos, hoy, onElegir }) {
  const columnas = [
    {
      key: "evento", header: "Evento", width: null,
      renderCell: (e) => (
        <button type="button" className="dash-celda-ev dash-celda-btn" onClick={() => onElegir(e.id)}>
          {e.title ? <span className="dash-celda-tit" translate="no">{e.title}</span> : <span className="dash-celda-tit">Sin título</span>}
          <span className="dash-celda-sub">{fechaCorta(fechaDe(e))}</span>
        </button>
      ),
    },
    {
      key: "visitas", header: "Visitas", width: 66, align: "end",
      renderCell: (e) => <span className="dash-celda-num">{e.viewsSince ? e.views || 0 : "—"}</span>,
    },
    {
      key: "inscritos", header: "Inscritos", width: 78, align: "end",
      renderCell: (e) => {
        const n = (e.registrations || []).length;
        const cap = getCapacityMax(e.capacity, e);
        return <span className="dash-celda-num">{n}{cap ? <span style={{ color: MUTED, fontWeight: 400 }}> / {cap}</span> : null}</span>;
      },
    },
    {
      key: "asistencia", header: "Asistencia", width: 92, align: "end",
      renderCell: (e) => {
        const regs = e.registrations || [];
        const paso = fechaDe(e) && fechaDe(e) <= hoy;
        const v = paso ? pct(regs.filter((r) => r.used).length, regs.length) : null;
        return <span className="dash-celda-num">{v == null ? "—" : `${v}%`}</span>;
      },
    },
  ];
  return (
    <Seccion titulo="Tus eventos" accion={<span style={{ fontSize: 12.5, color: MUTED }}>por inscritos</span>}>
      <div className="dash-tabla">
        <Tabla columnas={columnas} filas={eventos} etiqueta="Tus eventos" hover />
      </div>
    </Seccion>
  );
}

// ── Vista ───────────────────────────────────────────────────────────────────
export default function DashboardView({ events = [], onNew, onOpen, onValidate, onShare }) {
  const [periodo, setPeriodo] = useState("todos");     // proximos | pasados | todos
  const [eventoId, setEventoId] = useState("");         // "" = todos
  const [rango, setRango] = useState(30);               // días del gráfico
  const escritorio = useIsDesktop();
  const hoy = hoyISO();

  // Eventos dentro del periodo (sin borradores).
  const enPeriodo = useMemo(() => {
    const base = events.filter((e) => !e.isDraft);
    if (periodo === "proximos") return base.filter((e) => esProximo(e, hoy));
    if (periodo === "pasados") return base.filter((e) => !esProximo(e, hoy));
    return base;
  }, [events, periodo, hoy]);

  // Si el evento elegido sale del periodo, se vuelve a "Todos".
  const elegido = enPeriodo.find((e) => e.id === eventoId) || null;
  const alcance = useMemo(() => (elegido ? [elegido] : enPeriodo), [elegido, enPeriodo]);

  const m = useMemo(() => {
    const regs = alcance.flatMap((e) => e.registrations || []);
    const checkins = regs.filter((r) => r.used).length;
    // Asistencia: solo eventos que ya empezaron. En uno futuro nadie ha podido
    // entrar todavía y contaba como un 0 % que no significaba nada.
    const regsPasados = alcance.filter((e) => fechaDe(e) && fechaDe(e) <= hoy).flatMap((e) => e.registrations || []);
    const checkinsPasados = regsPasados.filter((r) => r.used).length;
    let aforo = 0, conAforo = 0, regsConAforo = 0;
    for (const e of alcance) {
      const cap = getCapacityMax(e.capacity, e);
      if (cap) { aforo += cap; conAforo++; regsConAforo += (e.registrations || []).length; }
    }
    const semana = Date.now() - 7 * DIA;
    const pendientes = alcance
      .map((e) => ({ ev: e, n: (e.registrations || []).filter((r) => r.approved === false).length }))
      .filter((x) => x.n > 0);
    return {
      regs, checkins, aforo, conAforo, regsConAforo, regsPasados: regsPasados.length, checkinsPasados,
      nuevasSemana: regs.filter((r) => Number(r.ts) >= semana).length,
      proximos: alcance.filter((e) => esProximo(e, hoy)).length,
      pendientes,
      totalPendientes: pendientes.reduce((n, x) => n + x.n, 0),
    };
  }, [alcance, hoy]);

  const proximo = useMemo(() => {
    const lista = (elegido ? [elegido] : events.filter((e) => !e.isDraft))
      .filter((e) => esProximo(e, hoy) && fechaDe(e))
      .sort((a, b) => fechaDe(a).localeCompare(fechaDe(b)));
    return lista[0] || null;
  }, [events, elegido, hoy]);

  const ranking = useMemo(
    () => [...enPeriodo].sort((a, b) => (b.registrations?.length || 0) - (a.registrations?.length || 0)),
    [enPeriodo]
  );
  const genero = useMemo(() => generoDeEventos(alcance), [alcance]);
  const embudo = useMemo(() => calcularEmbudo(alcance, hoy), [alcance, hoy]);
  const ciudades = useMemo(() => calcularCiudades(alcance), [alcance]);
  const edades = useMemo(() => calcularEdades(alcance), [alcance]);
  const vuelven = useMemo(() => calcularVuelven(enPeriodo), [enPeriodo]);

  // ── Vacío ──
  if (!events.filter((e) => !e.isDraft).length) {
    return (
      <div className="dash">
        <h1 style={{ fontSize: 34, fontWeight: 600, letterSpacing: "-0.03em", margin: "8px 0 8px" }}>Dashboard</h1>
        <div className="panel-card" style={{ padding: "40px 24px", textAlign: "center", marginTop: 20 }}>
          <p style={{ fontSize: 17, fontWeight: 600, margin: "0 0 6px" }}>Aún no hay datos</p>
          <p style={{ fontSize: 14.5, color: SUB, margin: "0 0 20px" }}>Crea tu primer evento y aquí verás inscripciones, asistencia y aforo.</p>
          {onNew && <button type="button" className="soft-btn soft-btn-primary" onClick={onNew}>Crear evento</button>}
        </div>
      </div>
    );
  }

  const total = m.regs.length;
  const ocupacion = m.aforo ? pct(m.regsConAforo, m.aforo) : null;
  const asistencia = pct(m.checkinsPasados, m.regsPasados);
  const diasProx = proximo ? diasHasta(fechaDe(proximo)) : null;

  const bloqueGrafico = (<>
      {/* ── 3. Evolución ── */}
      <Seccion titulo="Inscripciones"
        accion={
          <Segmentos etiqueta="Días del gráfico" valor={rango} onCambio={(v) => setRango(Number(v))}
            opciones={[[7, "7 d"], [30, "30 d"], [90, "90 d"]]} />
        }>
        <GraficoInscripciones regs={m.regs} rango={rango} alto={escritorio ? 190 : 110} />
      </Seccion>

  </>);
  const bloqueProximo = (<>
      {/* ── 4. Próximo evento ── */}
      {proximo && (() => {
        const n = (proximo.registrations || []).length;
        const cap = getCapacityMax(proximo.capacity, proximo);
        return (
          <Seccion titulo={elegido ? "Este evento" : "Próximo evento"}
            accion={<span style={{ fontSize: 12.5, fontWeight: 600, padding: "4px 10px", borderRadius: 999, background: "rgba(52,211,153,0.14)", color: "#6ee7b7" }}>{enDias(diasProx)}</span>}>
            <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 14 }}>
              {proximo.headerImage
                ? <span style={{ width: 52, height: 52, borderRadius: 14, overflow: "hidden", flexShrink: 0, display: "block" }}><img src={proximo.headerImage} alt="" width={52} height={52} style={coverImgStyle(proximo.imagePos, proximo.imageZoom)} /></span>
                : <CategoryIcon slug={proximo.category || "otro"} size={52} />}
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.015em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} translate="no">{proximo.title}</div>
                <div style={{ fontSize: 13.5, color: SUB, marginTop: 2 }}>
                  {fechaCorta(fechaDe(proximo))}{proximo.startTime ? ` · ${proximo.startTime}` : ""}{proximo.city ? ` · ${proximo.city}` : ""}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, marginBottom: 7 }}>
              <span style={{ color: SUB }}>Inscritos</span>
              <span style={{ fontWeight: 600 }}>{n}{cap ? <span style={{ color: MUTED, fontWeight: 400 }}> / {cap}</span> : ""}</span>
            </div>
            <Barra valor={n} max={cap || Math.max(n, 1)} conAforo={!!cap} />
            <UltimosInscritos ev={proximo} />
            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <AccionChica onClick={() => onOpen?.(proximo.id)} icono={<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6" /></>}>Inscritos</AccionChica>
              <AccionChica onClick={() => onShare?.(proximo)} icono={SHARE_PATHS}>Compartir</AccionChica>
              <AccionChica onClick={() => onValidate?.(proximo.id)} icono={<><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" /><path d="M7 12h10" /></>}>Escanear</AccionChica>
            </div>
          </Seccion>
        );
      })()}

  </>);
  const bloqueEmbudo = <Embudo datos={embudo} />;
  const bloquePublico = <Publico genero={genero} ciudades={ciudades} edades={edades} />;
  // Público que vuelve: con varios eventos con inscritos y sin uno elegido.
  const bloqueVuelven = !elegido && vuelven.filas.length > 0 ? <Vuelven datos={vuelven} /> : null;
  const bloqueRanking = !elegido && ranking.length > 1 ? (
    <TusEventos eventos={ranking.slice(0, 8)} hoy={hoy}
      onElegir={(id) => { setEventoId(id); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
  ) : null;

  return (
    <div className="dash">
      <div className="dash-head">
      <div>
        <h1 style={{ fontSize: 34, fontWeight: 600, letterSpacing: "-0.03em", margin: "8px 0 6px" }}>Dashboard</h1>
        <p style={{ fontSize: 15, color: SUB, margin: "0 0 18px" }}>Lo importante de tus eventos, de un vistazo.</p>
      </div>

      {/* ── Filtros: gobiernan todo lo de abajo ── */}
      <div className="dash-filtros">
      <div style={{ marginBottom: 10 }}>
        <Segmentos etiqueta="Periodo" valor={periodo} onCambio={setPeriodo}
          opciones={[["todos", "Todos"], ["proximos", "Próximos"], ["pasados", "Pasados"]]} />
      </div>
      <label className="dash-select" style={{ position: "relative", display: "block", marginBottom: 18 }}>
        <span className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Evento</span>
        <select value={elegido ? elegido.id : ""} onChange={(e) => setEventoId(e.target.value)}
          style={{
            width: "100%", height: 48, padding: "0 44px 0 16px", borderRadius: 14, border: "none",
            background: "var(--tf-field)", color: TEXT, fontSize: 15.5, fontWeight: 500,
            appearance: "none", WebkitAppearance: "none", cursor: "pointer",
          }}>
          <option value="">Todos los eventos ({enPeriodo.length})</option>
          {enPeriodo.map((e) => (
            <option key={e.id} value={e.id}>{e.title || "Sin título"} · {fechaCorta(fechaDe(e))}</option>
          ))}
        </select>
        <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={SUB} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"
          style={{ position: "absolute", right: 16, top: 15, pointerEvents: "none" }} aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </label>
      </div>
      </div>

      {/* ── 1. Lo que requiere acción ── */}
      {m.totalPendientes > 0 && (
        <button type="button" className="ef-hover-fill"
          onClick={() => onOpen?.(m.pendientes[0].ev.id, "pendientes")}
          style={{
            width: "100%", display: "flex", alignItems: "center", gap: 12, textAlign: "left",
            padding: "14px 16px", marginBottom: 12, border: "none", borderRadius: 18, cursor: "pointer",
            background: "rgba(251,191,36,0.14)", color: "#fbbf24",
          }}>
          <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
          <span style={{ flex: 1, fontSize: 14.5, fontWeight: 600 }}>
            {m.totalPendientes} {m.totalPendientes === 1 ? "solicitud por aprobar" : "solicitudes por aprobar"}
            <span style={{ display: "block", fontSize: 12.5, fontWeight: 400, opacity: 0.85, marginTop: 2 }}>
              {m.pendientes.length === 1 ? m.pendientes[0].ev.title : `En ${m.pendientes.length} eventos`} · su QR no funciona hasta que apruebes
            </span>
          </span>
          <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d="m9 18 6-6-6-6" /></svg>
        </button>
      )}

      {/* ── 2. Cifras clave ── */}
      <div className="dash-kpis">
        <Kpi valor={total} etiqueta="Inscritos"
          nota={m.nuevasSemana > 0 ? `+${m.nuevasSemana} esta semana` : "sin nuevas esta semana"}
          notaColor={m.nuevasSemana > 0 ? "#6ee7b7" : null} />
        <Kpi valor={asistencia != null ? `${asistencia}%` : "—"} etiqueta="Asistencia"
          nota={m.regsPasados ? `${m.checkinsPasados} de ${m.regsPasados} entraron` : "cuando pase el evento"} />
        <Kpi valor={ocupacion != null ? `${ocupacion}%` : "—"} etiqueta="Ocupación"
          nota={m.aforo ? `${m.regsConAforo} de ${m.aforo} cupos` : "sin aforo definido"} />
        <Kpi valor={elegido ? (esProximo(elegido, hoy) ? enDias(diasHasta(fechaDe(elegido))) : "Pasado") : alcance.length}
          etiqueta={elegido ? "Estado" : "Eventos"}
          nota={elegido ? fechaCorta(fechaDe(elegido)) : `${m.proximos} ${m.proximos === 1 ? "próximo" : "próximos"}`} />
      </div>

      {/* Móvil: una columna. Ordenador: dos columnas — lo que se analiza
          (embudo, evolución, eventos, público que vuelve) a la izquierda y lo
          que se hace o se mira de un vistazo (próximo evento, público) a la
          derecha. */}
      {escritorio ? (
        <div className="dash-cols">
          <div>{bloqueEmbudo}{bloqueGrafico}{bloqueRanking}{bloqueVuelven}</div>
          <div>{bloqueProximo}{bloquePublico}</div>
        </div>
      ) : (
        <>{bloqueEmbudo}{bloqueGrafico}{bloqueProximo}{bloquePublico}{bloqueVuelven}{bloqueRanking}</>
      )}

      {elegido && (
        <button type="button" className="soft-btn soft-btn-ghost" style={{ width: "100%", marginTop: 4 }} onClick={() => setEventoId("")}>
          Ver todos los eventos
        </button>
      )}
    </div>
  );
}
