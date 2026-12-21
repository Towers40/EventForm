import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { getCapacityMax } from "../lib/capacity.js";
import { SHARE_PATHS } from "../components/ui.jsx";
import { CategoryIcon } from "../lib/categoryIcons.jsx";
import { useIsDesktop } from "../lib/useMediaQuery.js";
import "../styles/typeform.css";
import { coverImgStyle, miniaturaPortada } from "../lib/images.js";
import { mes } from "../lib/i18n.js";
import { BarraProgreso, GrupoAvatares, CalendarioRango, BotonListo } from "../lib/astryx.jsx";
import { profileKeyFor } from "../../shared/profileFields.js";
import { calcularVuelven, ventanaDe, cifrasDashboard, asistenciaDe, desdeIso, isoLocal } from "./dashboardDatos.js";

// ─── Dashboard del organizador ──────────────────────────────────────────────
//
// Pensado para responder, en este orden, lo que un organizador se pregunta:
//   1. ¿Hay algo que requiera mi acción?   → avisos (solicitudes por aprobar)
//   2. ¿Cómo voy?                          → 4 cifras grandes, por periodo
//   3. ¿Va a más o a menos?                → inscripciones en el tiempo
//   4. ¿Qué es lo próximo?                 → próximo evento con accesos directos
//   5. ¿Qué funciona mejor?                → ranking de eventos en tabla (tocable)
// Dos filtros arriba (Todos/Próximos/Pasados y evento) gobiernan TODO lo de
// debajo. Las cuatro cifras tienen además su propio periodo (semana, mes, año
// o fechas) para analizar un tramo concreto; con un evento elegido no se
// muestra: las cifras son las de ese evento y "Inscritos" abre su lista.

const TEXT  = "#ffffff";
const SUB   = "rgba(229,238,255,0.64)";
const MUTED = "rgba(229,238,255,0.42)";
const ACCENT = "var(--tf-accent)";
const MUJER = "#f2a2c0";
const DIA = 86400000;
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESES_LARGOS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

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
function Pildora({ activa, children, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activa}
      style={{
        height: 38, padding: "0 15px", borderRadius: 999, cursor: "pointer", flexShrink: 0,
        fontSize: 14, fontWeight: 500, whiteSpace: "nowrap",
        background: activa ? "#ffffff" : "transparent",
        border: activa ? "1px solid #ffffff" : "1px solid rgba(229,238,255,0.24)",
        color: activa ? "#000000" : "#ffffff",
      }}>
      {children}
    </button>
  );
}

/** Cifra grande. Con `onClick` es un botón y muestra `accion` (p. ej. "Ver
 *  datos") para que se vea que se puede tocar. Dentro de un botón solo van
 *  <span> (en bloque), no <div>. */
function Kpi({ valor, etiqueta, nota, notaColor, onClick, accion, ariaLabel }) {
  const contenido = (<>
    <span style={{ display: "block", fontSize: 34, fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1, color: TEXT }}>{valor}</span>
    <span style={{ display: "block", fontSize: 13.5, color: SUB, marginTop: 8 }}>{etiqueta}</span>
    {nota && <span style={{ display: "block", fontSize: 12, color: notaColor || MUTED, marginTop: 4, fontWeight: notaColor ? 600 : 400 }}>{nota}</span>}
    {accion && (
      <span className="dash-kpi-accion">
        {accion}
        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
      </span>
    )}
  </>);
  const estilo = { padding: "18px 10px 16px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" };
  if (!onClick) return <div className="panel-card" style={estilo}>{contenido}</div>;
  return (
    <button type="button" className="panel-card dash-kpi-boton ef-hover-fill" onClick={onClick} aria-label={ariaLabel} style={estilo}>
      {contenido}
    </button>
  );
}

/** Miniatura de la portada (o la baldosa de la categoría si no tiene). Pide a
 *  Cloudinary una versión pequeña y, si falla, vuelve a la original. */
function Miniatura({ ev, tam = 40, radio = 10 }) {
  const original = ev.headerImage || "";
  const ancho = Math.min(640, tam * 4 * Math.ceil(Math.max(1, Number(ev.imageZoom) || 1)));
  const [src, setSrc] = useState(() => miniaturaPortada(original, ancho));
  if (!original) return <CategoryIcon slug={ev.category || "otro"} size={tam} />;
  return (
    <span className="dash-mini" style={{ width: tam, height: tam, borderRadius: radio }}>
      <img src={src} alt="" width={tam} height={tam} loading="lazy" decoding="async"
        onError={() => { if (src !== original) setSrc(original); }}
        style={coverImgStyle(ev.imagePos, ev.imageZoom)} />
    </span>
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
            {/* Un solo texto: así lo traduce el patrón de en.js/pt.js. */}
            {`${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}% vs. periodo anterior`}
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

// ── Público que vuelve ──────────────────────────────────────────────────────
/** Color de una celda: esmeralda más intenso cuanto más gente vuelve (un solo
 *  tono). El texto, blanco u oscuro, el que más contraste dé sobre el color. */
function colorCelda(p) {
  const a = 0.14 + 0.86 * (p / 100);
  const mezcla = [16, 185, 129].map((c, i) => a * c + (1 - a) * [28, 28, 28][i]);
  const lin = (c) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin(mezcla[0]) + 0.7152 * lin(mezcla[1]) + 0.0722 * lin(mezcla[2]);
  const conBlanco = 1.05 / (L + 0.05);
  const conOscuro = (L + 0.05) / 0.0555;
  return { background: `rgba(16,185,129,${a.toFixed(2)})`, color: conBlanco >= conOscuro ? "#ffffff" : "#03140c" };
}

const personasTxt = (n) => (n === 1 ? "1 persona" : `${n} personas`);
const COLUMNAS_VUELVEN = ["Siguiente", "+2", "+3", "+4"];

/** De quienes se inscribieron a cada evento, qué parte se inscribió también a
 *  los siguientes (cohortes por evento; misma persona = mismo correo). */
function Vuelven({ datos }) {
  return (
    <Seccion titulo="Público que vuelve"
      accion={datos.personas > 0 ? <span style={{ fontSize: 12.5, color: MUTED, whiteSpace: "nowrap" }}>{`${datos.repiten} de ${datos.personas} repiten`}</span> : null}>
      <p className="dash-nota">De quienes se inscribieron a cada evento, cuántos se inscribieron también a los siguientes.</p>
      <div className="dash-tabla">
        <table className="dash-tabla-t" aria-label="Público que vuelve">
          <colgroup><col /><col style={{ width: 68 }} /><col style={{ width: 48 }} /><col style={{ width: 48 }} /><col style={{ width: 48 }} /></colgroup>
          <thead>
            <tr>
              <th scope="col">Evento</th>
              {COLUMNAS_VUELVEN.map((c) => <th key={c} scope="col" style={{ textAlign: "center" }}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {datos.filas.map((f) => (
              <tr key={f.id}>
                <td>
                  <span className="dash-celda-ev">
                    {f.ev.title ? <span className="dash-celda-tit" translate="no">{f.ev.title}</span> : <span className="dash-celda-tit">Sin título</span>}
                    <span className="dash-celda-sub"><span>{fechaCorta(fechaDe(f.ev))}</span> · <span>{personasTxt(f.tam)}</span></span>
                  </span>
                </td>
                {f.celdas.map((c, k) => (
                  <td key={k} style={{ textAlign: "center" }}>
                    {c ? <span className="dash-calor" style={colorCelda(c.pct)}>{c.pct}%</span> : <span className="dash-calor-vacio">—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Seccion>
  );
}

// ── Periodo de las cifras ───────────────────────────────────────────────────
const TIPOS_PERIODO = [["todo", "Todo"], ["semana", "Semana"], ["mes", "Mes"], ["anio", "Año"], ["fechas", "Fechas"]];
const CLAVE_PERIODO = "ef_dash_periodo"; // sessionStorage: sobrevive a abrir Inscritos y volver

function leerPeriodo() {
  try {
    const v = JSON.parse(sessionStorage.getItem(CLAVE_PERIODO) || "null");
    if (v && TIPOS_PERIODO.some(([k]) => k === v.tipo)) {
      return { tipo: v.tipo, salto: Number(v.salto) || 0, fechas: v.fechas?.start && v.fechas?.end ? v.fechas : null };
    }
  } catch { /* sin almacenamiento */ }
  return { tipo: "todo", salto: 0, fechas: null };
}

const diaMes = (d, conAnio) => `${d.getDate()} ${mes(d.getMonth(), "short", MESES_CORTOS)}${conAnio ? ` ${d.getFullYear()}` : ""}`;

/** "21 – 27 dic", "29 dic – 4 ene 2027"… El año solo si no es el actual. */
function rangoTxt(desde, hasta) {
  const a = desdeIso(desde), b = desdeIso(hasta);
  const anio = new Date().getFullYear();
  if (desde === hasta) return diaMes(a, a.getFullYear() !== anio);
  const otroAnio = a.getFullYear() !== b.getFullYear();
  if (!otroAnio && a.getMonth() === b.getMonth()) return `${a.getDate()} – ${diaMes(b, b.getFullYear() !== anio)}`;
  return `${diaMes(a, otroAnio || a.getFullYear() !== anio)} – ${diaMes(b, otroAnio || b.getFullYear() !== anio)}`;
}

/** Título (relativo si lo hay: "Esta semana", "Mes pasado"…) y fechas. */
function etiquetaPeriodo(v) {
  const a = desdeIso(v.desde);
  const rel = (cero, menos, mas) => (v.salto === 0 ? cero : v.salto === -1 ? menos : v.salto === 1 ? mas : null);
  if (v.tipo === "semana") return { titulo: rel("Esta semana", "Semana pasada", "Próxima semana"), fechas: rangoTxt(v.desde, v.hasta) };
  if (v.tipo === "mes") return { titulo: rel("Este mes", "Mes pasado", "Próximo mes"), fechas: `${mes(a.getMonth(), "long", MESES_LARGOS)} ${a.getFullYear()}` };
  if (v.tipo === "anio") return { titulo: rel("Este año", "Año pasado", "Próximo año"), fechas: String(a.getFullYear()) };
  return { titulo: null, fechas: rangoTxt(v.desde, v.hasta) };
}

// Con qué se compara (para las notas): "vs. mes anterior", "0 la semana anterior".
const ANTERIOR = { semana: ["la", "semana"], mes: ["el", "mes"], anio: ["el", "año"], fechas: ["el", "periodo"] };

function notaInscritos(actual, previo, tipo) {
  const [art, nombre] = ANTERIOR[tipo] || ANTERIOR.fechas;
  if (!previo) return { txt: `${previo || 0} ${art} ${nombre} anterior`, color: null };
  const d = Math.round(((actual - previo) / previo) * 100);
  if (d === 0) return { txt: `igual que ${art} ${nombre} anterior`, color: null };
  return { txt: `${d > 0 ? "▲" : "▼"} ${Math.abs(d)}% vs. ${nombre} anterior`, color: d > 0 ? "#6ee7b7" : "#fca5a5" };
}

function notaEventos(c) {
  const real = c.realizados === 1 ? "1 realizado" : `${c.realizados} realizados`;
  const prox = c.proximos === 1 ? "1 próximo" : `${c.proximos} próximos`;
  if (!c.eventos) return "sin eventos en el periodo";
  if (!c.proximos) return real;
  if (!c.realizados) return prox;
  return `${real} · ${prox}`;
}

const Flecha = ({ d }) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/** Todo · Semana · Mes · Año · Fechas, y debajo el periodo con flechas (o, en
 *  "Fechas", el rango, que se toca para cambiarlo). */
function SelectorPeriodo({ tipo, ventana, onTipo, onSalto, onHoy, onFechas }) {
  const et = ventana ? etiquetaPeriodo(ventana) : null;
  return (
    <div className="dash-periodo">
      <div className="dash-seg" role="group" aria-label="Periodo de las cifras">
        {TIPOS_PERIODO.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={tipo === k} onClick={() => onTipo(k)}>{l}</button>
        ))}
      </div>
      {ventana && (
        <div className="dash-periodo-nav">
          {tipo === "fechas" ? (
            <button type="button" className="dash-periodo-rango" onClick={onFechas} aria-label="Cambiar las fechas">
              <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
              <span translate="no">{et.fechas}</span>
            </button>
          ) : (<>
            <button type="button" className="dash-flecha" onClick={() => onSalto(-1)} aria-label="Periodo anterior"><Flecha d="m15 18-6-6 6-6" /></button>
            {/* Lejos de hoy, tocar el periodo vuelve al actual. */}
            {ventana.salto !== 0 ? (
              <button type="button" className="dash-periodo-txt" onClick={onHoy} title="Volver al periodo actual">
                {et.titulo && <span className="dash-periodo-t1">{et.titulo}</span>}
                <span className={et.titulo ? "dash-periodo-t2" : "dash-periodo-t1"} translate="no">{et.fechas}</span>
              </button>
            ) : (
              <span className="dash-periodo-txt" aria-live="polite">
                {et.titulo && <span className="dash-periodo-t1">{et.titulo}</span>}
                <span className={et.titulo ? "dash-periodo-t2" : "dash-periodo-t1"} translate="no">{et.fechas}</span>
              </span>
            )}
            <button type="button" className="dash-flecha" onClick={() => onSalto(1)} aria-label="Periodo siguiente"><Flecha d="m9 18 6-6-6-6" /></button>
          </>)}
        </div>
      )}
    </div>
  );
}

/** Hoja (como la de la fecha de Crear evento) para elegir el rango de días. */
function HojaFechas({ valor, onListo, onCerrar }) {
  const [borrador, setBorrador] = useState(valor);
  useEffect(() => {
    const tecla = (e) => { if (e.key === "Escape") onCerrar(); };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [onCerrar]);
  return createPortal(
    <div className="dtp-hoja-fondo" onClick={onCerrar}>
      <div className="dtp-hoja" role="dialog" aria-modal="true" aria-labelledby="dash-hoja-titulo" onClick={(e) => e.stopPropagation()}>
        <p id="dash-hoja-titulo" className="dtp-hoja-titulo">Elige las fechas</p>
        <p className="dash-hoja-sub">Toca el primer día y después el último.</p>
        <div className="dtp-hoja-cuerpo">
          <div className="dtp-calendar">
            <CalendarioRango value={borrador} focusDate={borrador?.end || isoLocal(new Date())} onChange={(r) => r?.start && r?.end && setBorrador(r)} />
          </div>
        </div>
        <div className="dtp-hoja-pie">
          <BotonListo onClick={() => onListo(borrador)} />
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── Ranking de eventos (tabla) ──────────────────────────────────────────────
const ORDEN_TXT = { inscritos: "por inscritos", asistencia: "por asistencia", visitas: "por visitas", ocupacion: "por ocupación" };
const FILAS_RANKING = 8;

/** Tus eventos en tabla de ranking: miniatura, nombre y fecha, inscritos y %
 *  de asistencia (en ordenador, además visitas y ocupación). Tocar una
 *  cabecera ordena por esa columna; tocar un evento lo elige arriba. */
function RankingEventos({ eventos, hoy, escritorio, onElegir }) {
  const [orden, setOrden] = useState("inscritos");
  const [todos, setTodos] = useState(false);
  const filas = useMemo(() => {
    const lista = eventos.map((ev) => {
      const n = (ev.registrations || []).length;
      const cap = getCapacityMax(ev.capacity, ev);
      return { ev, n, cap, asis: asistenciaDe(ev, hoy), visitas: ev.viewsSince ? ev.views || 0 : null, ocup: cap ? pct(n, cap) : null };
    });
    const val = (x) => (orden === "inscritos" ? x.n : orden === "asistencia" ? x.asis : orden === "visitas" ? x.visitas : x.ocup);
    // Sin dato ("—") al final; empates, por inscritos.
    return lista.sort((a, b) => {
      const va = val(a), vb = val(b);
      if (va == null || vb == null) return (va == null) - (vb == null) || b.n - a.n;
      return vb - va || b.n - a.n;
    });
  }, [eventos, hoy, orden]);

  const visibles = todos ? filas : filas.slice(0, FILAS_RANKING);
  const elegir = (id) => { onElegir?.(id); window.scrollTo(0, 0); };
  const cabecera = (k, texto) => (
    <th scope="col" className="dash-rank-num" aria-sort={orden === k ? "descending" : "none"}>
      <button type="button" className={orden === k ? "activa" : ""} onClick={() => setOrden(k)}>
        {texto}
        {orden === k && <svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>}
      </button>
    </th>
  );

  return (
    <Seccion titulo="Tus eventos" accion={<span style={{ fontSize: 12.5, color: MUTED, whiteSpace: "nowrap" }}>{ORDEN_TXT[orden]}</span>}>
      <div className="dash-tabla">
        <table className="dash-rank" aria-label="Ranking de tus eventos">
          <colgroup>
            <col style={{ width: 22 }} />
            <col />
            {escritorio && <col style={{ width: 82 }} />}
            <col style={{ width: escritorio ? 86 : 66 }} />
            {escritorio && <col style={{ width: 94 }} />}
            <col style={{ width: escritorio ? 98 : 58 }} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="dash-rank-pos">#</th>
              <th scope="col">Evento</th>
              {escritorio && cabecera("visitas", "Visitas")}
              {cabecera("inscritos", "Inscritos")}
              {escritorio && cabecera("ocupacion", "Ocupación")}
              {cabecera("asistencia", escritorio ? "Asistencia" : "Asist.")}
            </tr>
          </thead>
          <tbody>
            {visibles.map((x, i) => (
              <tr key={x.ev.id} className="dash-rank-fila" onClick={() => elegir(x.ev.id)}>
                <td className="dash-rank-pos">{i + 1}</td>
                <td>
                  <button type="button" className="dash-rank-ev" onClick={(e) => { e.stopPropagation(); elegir(x.ev.id); }}>
                    <Miniatura key={x.ev.headerImage || x.ev.id} ev={x.ev} tam={escritorio ? 44 : 40} />
                    <span className="dash-celda-ev">
                      {x.ev.title ? <span className="dash-celda-tit" translate="no">{x.ev.title}</span> : <span className="dash-celda-tit">Sin título</span>}
                      <span className="dash-celda-sub">
                        <span>{fechaCorta(fechaDe(x.ev))}</span>
                        {/* Visitas: en el móvil van aquí; en ordenador tienen columna. */}
                        {!escritorio && x.visitas != null && <> · <span>{x.visitas === 1 ? "1 visita" : `${x.visitas} visitas`}</span></>}
                      </span>
                    </span>
                  </button>
                </td>
                {escritorio && (
                  <td className="dash-rank-num">
                    {x.visitas != null ? <span className="dash-rank-valor">{x.visitas}</span> : <span className="dash-rank-vacio">—</span>}
                  </td>
                )}
                <td className="dash-rank-num">
                  <span className="dash-rank-valor">{x.n}</span>
                  {x.cap ? <span className="dash-rank-de">{`de ${x.cap}`}</span> : null}
                </td>
                {escritorio && (
                  <td className="dash-rank-num">
                    {x.ocup != null ? <span className="dash-rank-valor">{`${x.ocup}%`}</span> : <span className="dash-rank-vacio">—</span>}
                  </td>
                )}
                <td className="dash-rank-num">
                  {x.asis != null ? <span className="dash-rank-valor">{`${x.asis}%`}</span> : <span className="dash-rank-vacio" title="Aún no empieza">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filas.length > FILAS_RANKING && (
        <button type="button" className="soft-btn soft-btn-ghost dash-rank-mas" onClick={() => setTodos((v) => !v)}>
          {todos ? "Ver menos" : `Ver todos (${filas.length})`}
        </button>
      )}
    </Seccion>
  );
}

// ── Vista ───────────────────────────────────────────────────────────────────
// El evento elegido (eventoId, "" = todos) lo guarda HostApp en el historial:
// así "atrás" vuelve a todos los eventos y no a la pantalla anterior.
export default function DashboardView({ events = [], eventoId = "", onElegir, onNew, onOpen, onValidate, onShare }) {
  const [periodo, setPeriodo] = useState("todos");     // proximos | pasados | todos
  const [rango, setRango] = useState(30);               // días del gráfico
  const [cifrasP, setCifrasP] = useState(leerPeriodo);  // periodo de las 4 cifras
  const [hojaFechas, setHojaFechas] = useState(false);
  const escritorio = useIsDesktop();
  const hoy = hoyISO();

  useEffect(() => {
    try { sessionStorage.setItem(CLAVE_PERIODO, JSON.stringify(cifrasP)); } catch { /* sin almacenamiento */ }
  }, [cifrasP]);
  const elegirTipo = (tipo) => {
    // Tocar el periodo ya elegido vuelve al actual (esta semana, este mes…).
    if (tipo === cifrasP.tipo) { if (tipo === "fechas") setHojaFechas(true); else setCifrasP((p) => ({ ...p, salto: 0 })); return; }
    if (tipo === "fechas") {
      const fin = new Date(); const ini = new Date(fin.getFullYear(), fin.getMonth(), fin.getDate() - 29);
      setCifrasP((p) => ({ tipo, salto: 0, fechas: p.fechas || { start: isoLocal(ini), end: isoLocal(fin) } }));
      setHojaFechas(true);
      return;
    }
    setCifrasP((p) => ({ ...p, tipo, salto: 0 }));
  };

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
  const cambiarPeriodo = (k) => {
    setPeriodo(k);
    if (elegido && k !== "todos" && (k === "proximos") !== esProximo(elegido, hoy)) onElegir?.("");
  };

  const m = useMemo(() => {
    const regs = alcance.flatMap((e) => e.registrations || []);
    const semana = Date.now() - 7 * DIA;
    const pendientes = alcance
      .map((e) => ({ ev: e, n: (e.registrations || []).filter((r) => r.approved === false).length }))
      .filter((x) => x.n > 0);
    return {
      regs,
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

  // Las cuatro cifras: con un evento elegido, las de ese evento (sin periodo).
  const ventana = useMemo(
    // Con `hoy` (cambia a medianoche) "esta semana" se recalcula sola.
    () => (elegido ? null : ventanaDe(cifrasP.tipo, cifrasP.salto, cifrasP.fechas, desdeIso(hoy))),
    [elegido, cifrasP, hoy]
  );
  const cifras = useMemo(() => cifrasDashboard(alcance, ventana, hoy, getCapacityMax), [alcance, ventana, hoy]);

  const genero = useMemo(() => generoDeEventos(alcance), [alcance]);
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

  const total = cifras.inscritos;
  const ocupacion = cifras.aforo ? pct(cifras.regsConAforo, cifras.aforo) : null;
  // Asistencia solo de eventos que ya empezaron: uno futuro no la baja a 0 %.
  const asistencia = pct(cifras.checkins, cifras.regsRealizados);
  const notaIns = ventana
    ? notaInscritos(cifras.inscritos, cifras.inscritosPrevios, ventana.tipo)
    : m.nuevasSemana > 0 ? { txt: `+${m.nuevasSemana} esta semana`, color: "#6ee7b7" } : { txt: "sin nuevas esta semana", color: null };
  const diasProx = proximo ? diasHasta(fechaDe(proximo)) : null;

  const bloqueGrafico = (<>
      {/* ── 3. Evolución ── */}
      <Seccion titulo="Inscripciones"
        accion={
          <div style={{ display: "inline-flex", gap: 2, padding: 3, borderRadius: 999, background: "rgba(255,255,255,0.08)" }}>
            {[7, 30, 90].map((d) => (
              <button key={d} type="button" onClick={() => setRango(d)} aria-pressed={rango === d}
                style={{ height: 28, padding: "0 11px", borderRadius: 999, border: "none", cursor: "pointer", fontSize: 12.5, fontWeight: 600,
                  background: rango === d ? "#ffffff" : "transparent", color: rango === d ? "#000" : SUB }}>
                {d} d
              </button>
            ))}
          </div>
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
              <Miniatura key={proximo.headerImage || proximo.id} ev={proximo} tam={52} radio={14} />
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
  const bloquePublico = (<>
      {/* Reparto por género: solo si algún formulario lo pregunta */}
      {genero.total > 0 && (
        <Seccion titulo="Público">
          <div style={{ display: "flex", height: 10, borderRadius: 999, overflow: "hidden", background: "rgba(255,255,255,0.1)" }}>
            {[[genero.h, "var(--tf-accent)"], [genero.m, MUJER], [genero.o, "rgba(255,255,255,0.35)"]].map(([n, c], i) => n > 0 && (
              <div key={i} style={{ width: `${(n / genero.total) * 100}%`, background: c }} />
            ))}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 10, fontSize: 13, color: SUB }}>
            {[["Hombres", genero.h, "var(--tf-accent)"], ["Mujeres", genero.m, MUJER], ["Otro / sin responder", genero.o, "rgba(255,255,255,0.35)"]]
              .filter(([, n], i) => n > 0 || i < 2)
              .map(([l, n, c]) => (
                <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 9, height: 9, borderRadius: "50%", background: c }} />
                  {l} <b style={{ color: TEXT, fontWeight: 600 }}>{pct(n, genero.total)}%</b>
                </span>
              ))}
          </div>
        </Seccion>
      )}

  </>);
  // Público que vuelve: con varios eventos con inscritos y sin uno elegido.
  const bloqueVuelven = !elegido && vuelven.filas.length > 0 ? <Vuelven datos={vuelven} /> : null;
  // Ranking: solo con varios eventos en el filtro.
  const bloqueRanking = !elegido && enPeriodo.length > 1
    ? <RankingEventos eventos={enPeriodo} hoy={hoy} escritorio={escritorio} onElegir={onElegir} />
    : null;

  return (
    <div className="dash">
      <div className="dash-head">
      <div>
        <h1 style={{ fontSize: 34, fontWeight: 600, letterSpacing: "-0.03em", margin: "8px 0 6px" }}>Dashboard</h1>
        <p style={{ fontSize: 15, color: SUB, margin: "0 0 18px" }}>Lo importante de tus eventos, de un vistazo.</p>
      </div>

      {/* ── Filtros: gobiernan todo lo de abajo ── */}
      <div className="dash-filtros">
      <div style={{ display: "flex", gap: 8, overflowX: "auto", marginBottom: 10, paddingBottom: 2 }}>
        {[["todos", "Todos"], ["proximos", "Próximos"], ["pasados", "Pasados"]].map(([k, l]) => (
          <Pildora key={k} activa={periodo === k} onClick={() => cambiarPeriodo(k)}>{l}</Pildora>
        ))}
      </div>
      <label className="dash-select" style={{ position: "relative", display: "block", marginBottom: 18 }}>
        <span className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Evento</span>
        <select value={elegido ? elegido.id : ""} onChange={(e) => onElegir?.(e.target.value)}
          style={{
            width: "100%", height: 48, padding: "0 44px 0 16px", borderRadius: 14, border: "none",
            background: "var(--tf-field)", color: TEXT, fontSize: 16, fontWeight: 500,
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

      {/* ── 2. Cifras clave, con su periodo (sin evento elegido) ── */}
      {!elegido && (
        <SelectorPeriodo tipo={cifrasP.tipo} ventana={ventana}
          onTipo={elegirTipo}
          onSalto={(d) => setCifrasP((p) => ({ ...p, salto: p.salto + d }))}
          onHoy={() => setCifrasP((p) => ({ ...p, salto: 0 }))}
          onFechas={() => setHojaFechas(true)} />
      )}
      <div className="dash-kpis">
        {/* Con un evento elegido, "Inscritos" abre su lista con los datos de
            cada persona (la misma vista de Inscritos de Mis eventos). */}
        <Kpi valor={total} etiqueta="Inscritos" nota={notaIns.txt} notaColor={notaIns.color}
          onClick={elegido ? () => onOpen?.(elegido.id) : undefined}
          accion={elegido ? "Ver datos" : null}
          ariaLabel={elegido ? "Ver los inscritos de este evento" : undefined} />
        <Kpi valor={asistencia != null ? `${asistencia}%` : "—"} etiqueta="Asistencia"
          nota={cifras.realizados ? `${cifras.checkins} de ${cifras.regsRealizados} entraron` : elegido ? "aún no empieza" : "sin eventos realizados"} />
        <Kpi valor={ocupacion != null ? `${ocupacion}%` : "—"} etiqueta="Ocupación"
          nota={cifras.aforo ? `${cifras.regsConAforo} de ${cifras.aforo} cupos` : ventana && !cifras.eventos ? "sin eventos en el periodo" : "sin aforo definido"} />
        <Kpi valor={elegido ? (esProximo(elegido, hoy) ? enDias(diasHasta(fechaDe(elegido))) : "Pasado") : cifras.eventos}
          etiqueta={elegido ? "Estado" : "Eventos"}
          nota={elegido ? fechaCorta(fechaDe(elegido)) : ventana ? notaEventos(cifras) : `${m.proximos} ${m.proximos === 1 ? "próximo" : "próximos"}`} />
      </div>
      {hojaFechas && (
        <HojaFechas valor={cifrasP.fechas}
          onCerrar={() => setHojaFechas(false)}
          onListo={(r) => { setCifrasP((p) => ({ ...p, tipo: "fechas", salto: 0, fechas: r || p.fechas })); setHojaFechas(false); }} />
      )}

      {/* Móvil: una columna (gráfico, próximo, público, ranking).
          Ordenador: dos columnas — lo que se analiza a la izquierda y lo que
          se hace (próximo evento, público) a la derecha. */}
      {escritorio ? (
        <div className="dash-cols">
          <div>{bloqueGrafico}{bloqueRanking}{bloqueVuelven}</div>
          <div>{bloqueProximo}{bloquePublico}</div>
        </div>
      ) : (
        <>{bloqueGrafico}{bloqueProximo}{bloquePublico}{bloqueRanking}{bloqueVuelven}</>
      )}

      {elegido && (
        <button type="button" className="soft-btn soft-btn-ghost" style={{ width: "100%", marginTop: 4 }} onClick={() => { window.scrollTo(0, 0); onElegir?.(""); }}>
          Ver todos los eventos
        </button>
      )}
    </div>
  );
}
