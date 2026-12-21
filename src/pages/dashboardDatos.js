/**
 * Cálculos del Dashboard: "público que vuelve".
 *
 * Funciones puras sobre los eventos que el anfitrión ya tiene cargados: nada
 * sale del navegador y no se pide nada nuevo al servidor.
 */
import { profileKeyFor } from "../../shared/profileFields.js";

const fechaDe = (ev) => ev.startDate || ev.date || "";

/** Correo de un inscrito (identifica a la misma persona entre eventos). */
function correoDe(ev, r) {
  if (r.email) return String(r.email).trim().toLowerCase();
  const campo = (ev.fields || []).find((f) => profileKeyFor(f) === "email");
  const v = campo ? r.data?.[campo.id] : null;
  return typeof v === "string" && v.includes("@") ? v.trim().toLowerCase() : null;
}

/**
 * Público que vuelve: de quienes se inscribieron a cada evento, qué parte se
 * inscribió también a los siguientes (por orden de fecha). La misma persona se
 * reconoce por su correo. Solo los eventos de este organizador.
 */
export function calcularVuelven(eventos, { filas = 6, columnas = 4 } = {}) {
  const lista = eventos
    .filter((e) => fechaDe(e) && (e.registrations || []).length)
    .sort((a, b) => fechaDe(a).localeCompare(fechaDe(b)));
  const conjuntos = lista.map((ev) => {
    const s = new Set();
    for (const r of ev.registrations || []) { const c = correoDe(ev, r); if (c) s.add(c); }
    return s;
  });

  const veces = new Map();
  for (const s of conjuntos) for (const c of s) veces.set(c, (veces.get(c) || 0) + 1);
  const personas = veces.size;
  const repiten = [...veces.values()].filter((n) => n > 1).length;

  const todas = [];
  for (let i = 0; i < lista.length - 1; i++) {
    const base = conjuntos[i];
    if (!base.size) continue;
    const celdas = [];
    for (let k = 1; k <= columnas; k++) {
      const j = i + k;
      if (j >= lista.length) { celdas.push(null); continue; }
      let n = 0;
      for (const c of conjuntos[j]) if (base.has(c)) n++;
      celdas.push({ n, pct: Math.round((n / base.size) * 100), destino: lista[j] });
    }
    todas.push({ id: lista[i].id, ev: lista[i], tam: base.size, celdas });
  }
  return { filas: todas.slice(-filas), personas, repiten, eventos: lista.length };
}

// ── Periodo de las cifras (semana, mes, año o fechas) ───────────────────────
// Las fechas van como texto local YYYY-MM-DD (comparables con fechaDe) y los
// límites en milisegundos para las inscripciones (r.ts).

const DIA_MS = 86400000;
export const isoLocal = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function desdeIso(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
const sumarDias = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

function tramo(ini, fin) {
  return {
    desde: isoLocal(ini), hasta: isoLocal(fin),
    desdeMs: ini.getTime(),
    hastaMs: new Date(fin.getFullYear(), fin.getMonth(), fin.getDate() + 1).getTime() - 1,
    dias: Math.round((sumarDias(fin, 1) - ini) / DIA_MS),
  };
}

/** Días [inicio, fin] de un periodo. `salto` mueve hacia atrás (-1, -2…) o
 *  adelante. Semanas de lunes a domingo. */
function limites(tipo, salto, fechas, hoy) {
  const h = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  if (tipo === "semana") {
    const lunes = sumarDias(h, -((h.getDay() + 6) % 7) + 7 * salto);
    return [lunes, sumarDias(lunes, 6)];
  }
  if (tipo === "mes") return [new Date(h.getFullYear(), h.getMonth() + salto, 1), new Date(h.getFullYear(), h.getMonth() + salto + 1, 0)];
  if (tipo === "anio") return [new Date(h.getFullYear() + salto, 0, 1), new Date(h.getFullYear() + salto, 11, 31)];
  if (tipo === "fechas") {
    let a = desdeIso(fechas?.start), b = desdeIso(fechas?.end);
    if (!a || !b) return null;
    if (b < a) [a, b] = [b, a];
    return [a, b];
  }
  return null;
}

/**
 * Periodo elegido y el anterior de la misma duración (para comparar), o null
 * con "todo". Con fechas a medida, el anterior son los mismos días justo antes.
 */
export function ventanaDe(tipo, salto = 0, fechas = null, hoy = new Date()) {
  const lim = limites(tipo, salto, fechas, hoy);
  if (!lim) return null;
  const actual = tramo(lim[0], lim[1]);
  let previo;
  if (tipo === "fechas") previo = tramo(sumarDias(lim[0], -actual.dias), sumarDias(lim[0], -1));
  else { const p = limites(tipo, salto - 1, null, hoy); previo = tramo(p[0], p[1]); }
  return { tipo, salto, ...actual, previo };
}

/** El evento ya empezó (hoy cuenta): solo entonces tiene sentido su asistencia. */
export function yaEmpezo(ev, hoy) {
  const f = fechaDe(ev);
  return f ? f <= hoy : (ev.registrations || []).some((r) => r.used);
}

/** % de asistencia de un evento (check-ins / inscritos), o null si aún no
 *  ha empezado o no tiene inscritos. */
export function asistenciaDe(ev, hoy) {
  const regs = ev.registrations || [];
  if (!regs.length || !yaEmpezo(ev, hoy)) return null;
  return Math.round((regs.filter((r) => r.used).length / regs.length) * 100);
}

/** El evento cae (aunque sea en parte) dentro de [desde, hasta]. */
export function eventoEnTramo(ev, t) {
  const ini = fechaDe(ev);
  if (!ini) return false;
  const fin = ev.endDate && ev.endDate >= ini ? ev.endDate : ini;
  return ini <= t.hasta && fin >= t.desde;
}

/**
 * Las cuatro cifras del Dashboard.
 *  - Inscritos: inscripciones hechas dentro del periodo (fecha de inscripción),
 *    y las del periodo anterior para comparar.
 *  - Asistencia: de los eventos del periodo que ya empezaron, cuántos inscritos
 *    entraron. Un evento futuro no baja el porcentaje.
 *  - Ocupación y Eventos: eventos que se celebran dentro del periodo.
 * Sin periodo (ventana null) cuenta todo, como antes.
 */
export function cifrasDashboard(eventos, ventana, hoy, getCapacityMax) {
  const enVentana = ventana ? eventos.filter((e) => eventoEnTramo(e, ventana)) : eventos;
  const todas = eventos.flatMap((e) => e.registrations || []);
  const entre = (t) => todas.filter((r) => { const x = Number(r.ts) || 0; return x >= t.desdeMs && x <= t.hastaMs; }).length;

  let checkins = 0, regsRealizados = 0, realizados = 0, aforo = 0, regsConAforo = 0;
  for (const e of enVentana) {
    const regs = e.registrations || [];
    if (yaEmpezo(e, hoy)) {
      realizados++;
      regsRealizados += regs.length;
      checkins += regs.filter((r) => r.used).length;
    }
    const cap = getCapacityMax(e.capacity, e);
    if (cap) { aforo += cap; regsConAforo += regs.length; }
  }
  return {
    inscritos: ventana ? entre(ventana) : todas.length,
    inscritosPrevios: ventana ? entre(ventana.previo) : null,
    checkins, regsRealizados, realizados,
    proximos: enVentana.length - realizados,
    eventos: enVentana.length,
    aforo, regsConAforo,
  };
}
