/**
 * Cálculos del Dashboard: embudo, público que vuelve, ciudades y edades.
 *
 * Funciones puras sobre los eventos que el anfitrión ya tiene cargados: nada
 * sale del navegador y no se pide nada nuevo al servidor (salvo el contador de
 * visitas, que llega con cada evento como `views` / `viewsSince`).
 */
import { profileKeyFor } from "../../shared/profileFields.js";

const fechaDe = (ev) => ev.startDate || ev.date || "";
const yaPaso = (ev, hoy) => Boolean(fechaDe(ev)) && fechaDe(ev) <= hoy;

/** Correo de un inscrito (identifica a la misma persona entre eventos). */
function correoDe(ev, r) {
  if (r.email) return String(r.email).trim().toLowerCase();
  const campo = (ev.fields || []).find((f) => profileKeyFor(f) === "email");
  const v = campo ? r.data?.[campo.id] : null;
  return typeof v === "string" && v.includes("@") ? v.trim().toLowerCase() : null;
}

function valorPerfil(ev, r, clave) {
  const campo = (ev.fields || []).find((f) => profileKeyFor(f) === clave);
  return campo ? r.data?.[campo.id] : null;
}

/**
 * Embudo Visitas → Inscritos → Entraron.
 *
 * Las visitas solo se cuentan desde que existe el contador (`viewsSince`), así
 * que para que las etapas sean el MISMO grupo de personas se comparan con los
 * inscritos de ese mismo periodo. Sin visitas aún, el embudo empieza en
 * Inscritos (todos). "Entraron" solo cuenta eventos que ya empezaron: en uno
 * futuro nadie ha podido entrar y saldría una caída falsa del 100 %.
 */
export function calcularEmbudo(eventos, hoy) {
  let visitas = 0, desde = null;
  const grupo = [];               // inscripciones que entran en el embudo
  for (const ev of eventos) {
    const regs = ev.registrations || [];
    if (ev.viewsSince) {
      visitas += Number(ev.views || 0);
      desde = desde == null ? ev.viewsSince : Math.min(desde, ev.viewsSince);
    }
    for (const r of regs) grupo.push({ ev, r });
  }
  const conVisitas = desde != null;
  // Con visitas: solo las inscripciones hechas desde que se cuentan visitas,
  // y solo de eventos que tienen contador.
  const enGrupo = conVisitas
    ? grupo.filter(({ ev, r }) => ev.viewsSince && Number(r.ts) >= ev.viewsSince)
    : grupo;
  const inscritos = enGrupo.length;
  const pasados = enGrupo.filter(({ ev }) => yaPaso(ev, hoy));
  const entraron = pasados.filter(({ r }) => r.used).length;

  const etapas = [];
  if (conVisitas) etapas.push({ clave: "visitas", etiqueta: "Visitas", n: visitas });
  etapas.push({ clave: "inscritos", etiqueta: "Inscritos", n: inscritos });
  if (pasados.length) etapas.push({ clave: "entraron", etiqueta: "Entraron", n: entraron });

  // Pasos: cada uno frente al anterior. El de asistencia usa como base solo
  // los inscritos de eventos que ya pasaron.
  const pasos = [];
  if (conVisitas) {
    pasos.push({ de: "Visitas", a: "Inscritos", base: visitas, n: inscritos });
  }
  if (pasados.length) {
    pasos.push({ de: "Inscritos", a: "Entraron", base: pasados.length, n: entraron });
  }
  for (const p of pasos) {
    p.pct = p.base > 0 ? Math.min(100, Math.round((p.n / p.base) * 1000) / 10) : null;
  }
  return { etapas, pasos, desde, conVisitas, hayPasados: pasados.length > 0 };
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

/** Ciudades más frecuentes (las demás en "Otras"). */
export function calcularCiudades(eventos, top = 4) {
  // "Medellín" y "medellín" son la misma ciudad: se agrupan sin distinguir
  // mayúsculas y se muestra la forma más escrita (a igualdad, la que empieza
  // en mayúscula).
  const cuenta = new Map();   // clave en minúsculas → { n, formas: Map(forma → n) }
  let total = 0;
  for (const ev of eventos) {
    for (const r of ev.registrations || []) {
      const v = valorPerfil(ev, r, "city");
      if (typeof v !== "string" || !v.trim()) continue;
      const forma = v.trim().replace(/\s+/g, " ");
      const clave = forma.toLocaleLowerCase("es");
      const x = cuenta.get(clave) || { n: 0, formas: new Map() };
      x.n++;
      x.formas.set(forma, (x.formas.get(forma) || 0) + 1);
      cuenta.set(clave, x);
      total++;
    }
  }
  const mayus = (t) => (t[0] !== t[0].toLocaleLowerCase("es") ? 1 : 0);
  const nombreDe = (formas) => [...formas.entries()]
    .sort((a, b) => b[1] - a[1] || mayus(b[0]) - mayus(a[0]))[0][0];
  const orden = [...cuenta.values()].sort((a, b) => b.n - a.n);
  const filas = orden.slice(0, top).map((x) => ({ etiqueta: nombreDe(x.formas), n: x.n, propio: true }));
  const resto = orden.slice(top).reduce((s, x) => s + x.n, 0);
  if (resto) filas.push({ etiqueta: "Otras", n: resto });
  return { filas, total };
}

const FRANJAS = [
  ["Menos de 18", 0, 17], ["18–24", 18, 24], ["25–34", 25, 34],
  ["35–44", 35, 44], ["45–54", 45, 54], ["55 o más", 55, 120],
];

/** Edades por franjas, en su orden natural. */
export function calcularEdades(eventos) {
  const n = FRANJAS.map(() => 0);
  let total = 0;
  for (const ev of eventos) {
    for (const r of ev.registrations || []) {
      const v = Number(valorPerfil(ev, r, "age"));
      if (!Number.isFinite(v) || v < 5 || v > 120) continue;
      const i = FRANJAS.findIndex(([, a, b]) => v >= a && v <= b);
      if (i >= 0) { n[i]++; total++; }
    }
  }
  // Se quitan las franjas vacías de los extremos (no las de en medio).
  let ini = 0, fin = FRANJAS.length - 1;
  while (ini < fin && !n[ini]) ini++;
  while (fin > ini && !n[fin]) fin--;
  const filas = FRANJAS.slice(ini, fin + 1).map(([etiqueta], k) => ({ etiqueta, n: n[ini + k] }));
  return { filas, total };
}
