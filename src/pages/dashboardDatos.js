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
