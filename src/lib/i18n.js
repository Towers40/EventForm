// ─── Idioma de la app según el lugar desde el que se abre ───────────────────
//
// Cómo se elige (de más a menos fuerte):
//   1. Lo que la persona eligió a mano en Mi cuenta → Idioma (`ef_lang`).
//      También `?lang=en|es|pt` en cualquier URL (útil para compartir o probar).
//   2. El PAÍS desde el que se abre: el servidor lo lee de la IP con la cabecera
//      `x-vercel-ip-country` (GET /api/geo). Sin pedir permiso de ubicación.
//      País hispanohablante → español; lusófono → portugués.
//   3. En el resto del mundo, el idioma del teléfono/navegador si lo tenemos;
//      si no, inglés. Sin país (desarrollo local) → idioma del navegador o español.
// El país se guarda una semana (`ef_geo`) para que la app abra ya en su idioma.
//
// Cómo se traduce: la app está escrita en español y ese texto es la clave. Un
// observador del DOM cambia cada texto (y placeholder/title/aria-label) por su
// traducción del diccionario (src/locales/<idioma>.js) en cuanto React lo
// pinta. Así cada pantalla queda traducida sin envolver cada cadena a mano.
// Para texto que NO pasa por el DOM (alert, confirm, compartir, PDF…) se usa
// `t("texto en español")`. Contenido del usuario (títulos, descripciones,
// nombres): marcar el contenedor con `translate="no"` para que no se toque.
// En español no se carga diccionario ni se observa nada: coste cero.

import { useSyncExternalStore } from "react";
import { api } from "./api.js";

export const LANGS = {
  es: { label: "Español",   locale: "es-CO" },
  en: { label: "English",   locale: "en-US" },
  pt: { label: "Português", locale: "pt-BR" },
};
const DEFAULT = "es";
const KEY_CHOICE = "ef_lang";
const KEY_GEO = "ef_geo";
const GEO_TTL = 7 * 24 * 3600 * 1000;

// Países por idioma (ISO 3166-1 alfa-2).
const ES = new Set(["AR", "BO", "CL", "CO", "CR", "CU", "DO", "EC", "ES", "GQ", "GT", "HN", "MX", "NI", "PA", "PE", "PR", "PY", "SV", "UY", "VE"]);
const PT = new Set(["BR", "PT", "AO", "MZ", "CV", "GW", "ST", "TL"]);

const LOADERS = {
  en: () => import("../locales/en.js"),
  pt: () => import("../locales/pt.js"),
};

let lang = DEFAULT;
let dict = null;          // Map español → traducción
let dictLower = null;     // misma tabla en minúsculas (para textos en MAYÚSCULAS)
let patterns = [];        // [RegExp, reemplazo] para textos con números o nombres
const listeners = new Set();

// ── Lectura del estado ──────────────────────────────────────────────────────
export const getLang = () => lang;
export const getLocale = () => LANGS[lang].locale;
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
/** Re-renderiza el componente cuando cambia el idioma. */
export function useLang() { return useSyncExternalStore(subscribe, getLang, getLang); }

const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* modo privado */ } };

/** "auto" o el código del idioma elegido a mano. */
export function getChoice() {
  const c = leer(KEY_CHOICE);
  return c && LANGS[c] ? c : "auto";
}

export function browserLang() {
  const prefs = (typeof navigator !== "undefined" && (navigator.languages?.length ? navigator.languages : [navigator.language])) || [];
  for (const l of prefs) {
    const base = String(l || "").slice(0, 2).toLowerCase();
    if (LANGS[base]) return base;
  }
  return null;
}

/** Idioma para un país; null si el país no decide (se mira el navegador). */
export function langForCountry(cc) {
  if (!cc) return null;
  if (ES.has(cc)) return "es";
  if (PT.has(cc)) return "pt";
  return "en";
}

function autoLang(country) {
  const porPais = langForCountry(country);
  if (porPais === "es" || porPais === "pt") return porPais;
  const nav = browserLang();
  if (porPais === "en") return nav || "en"; // fuera de Iberoamérica: su idioma si lo hablamos
  return nav || DEFAULT;                     // sin país (local): navegador o español
}

function geoCache() {
  try {
    const g = JSON.parse(leer(KEY_GEO) || "null");
    if (g && Date.now() - g.at < GEO_TTL) return g;
  } catch { /* cache corrupta */ }
  return null;
}

async function fetchCountry() {
  try {
    const { country } = await api.geo();
    guardar(KEY_GEO, JSON.stringify({ country: country || null, at: Date.now() }));
    return country || null;
  } catch { return undefined; } // sin red: no se cachea
}

// ── Traducción ──────────────────────────────────────────────────────────────
const LETRA = /[A-Za-zÀ-ÿ]/;

function lookup(core, ctx) {
  // Palabras con dos sentidos ("Inicio" = Home / Start): el elemento lleva
  // data-i18n="contexto" y la clave es "Inicio@contexto".
  let v = ctx ? dict.get(`${core}@${ctx}`) : null;
  if (v != null) return v;
  v = dict.get(core);
  if (v != null) return v;
  // "SUJETO A APROBACIÓN" → busca "sujeto a aprobación" y devuelve en mayúsculas.
  if (core === core.toUpperCase() && core !== core.toLowerCase()) {
    v = dictLower.get(core.toLowerCase());
    if (v != null) return v.toUpperCase();
  }
  for (const [re, rep] of patterns) {
    const m = core.match(re);
    if (m) return typeof rep === "function" ? rep(m, translate) : core.replace(re, rep);
  }
  // Puntuación pegada que no está en la clave, delante o detrás:
  // "Evento" + ":", "Todos los eventos" + " (", ") — " + "no es producción".
  const p = core.match(/^([^A-Za-zÀ-ÿ0-9¿¡]*)([\s\S]*?)([^A-Za-zÀ-ÿ0-9]*)$/);
  if (p && (p[1] || p[3]) && p[2]) {
    const base = lookup(p[2], ctx);
    if (base != null) return p[1] + base + p[3];
  }
  return null;
}

/**
 * Traduce un texto en español al idioma actual (o lo deja igual).
 * `ctx`: contexto para palabras ambiguas (ver data-i18n).
 */
export function translate(text, ctx) {
  if (lang === DEFAULT || !dict || text == null) return text;
  const s = String(text);
  if (!LETRA.test(s)) return s;
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const core = m[2].replace(/\s+/g, " ");
  const out = lookup(core, ctx);
  return out == null ? s : m[1] + out + m[3];
}
const ctxDe = (el) => el?.closest?.("[data-i18n]")?.getAttribute("data-i18n") || undefined;
export const t = translate;

// ── Observador del DOM ──────────────────────────────────────────────────────
const ATTRS = ["placeholder", "title", "aria-label"];
const SALTAR = "script,style,noscript,textarea,code,pre,[translate='no'],[contenteditable='true']";
const textos = new WeakMap();     // Text → { src, out }
const atributos = new WeakMap();  // Element → { attr: { src, out } }
let observer = null;
let tituloOriginal = null;

const saltar = (el) => !el || el.closest(SALTAR);

function texto(node, forzar = false) {
  const v = node.nodeValue;
  const rec = textos.get(node);
  if (rec && v === rec.out && !forzar) return;
  if (saltar(node.parentElement)) return;
  const src = rec && v === rec.out ? rec.src : v;
  const out = translate(src, ctxDe(node.parentElement));
  textos.set(node, { src, out });
  if (out !== v) node.nodeValue = out;
}

function atributo(el, name, forzar = false) {
  const v = el.getAttribute(name);
  if (v == null) return;
  let recs = atributos.get(el);
  const rec = recs?.[name];
  if (rec && v === rec.out && !forzar) return;
  if (saltar(el)) return;
  const src = rec && v === rec.out ? rec.src : v;
  const out = translate(src, ctxDe(el));
  if (!recs) atributos.set(el, (recs = {}));
  recs[name] = { src, out };
  if (out !== v) el.setAttribute(name, out);
}

function recorrer(root, forzar = false) {
  if (root.nodeType === 3) return texto(root, forzar);
  if (root.nodeType !== 1 && root.nodeType !== 11) return;
  if (root.nodeType === 1) {
    if (saltar(root)) return;
    for (const a of ATTRS) if (root.hasAttribute(a)) atributo(root, a, forzar);
  }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n = w.nextNode();
  while (n) {
    if (n.nodeType === 3) texto(n, forzar);
    else for (const a of ATTRS) if (n.hasAttribute(a)) atributo(n, a, forzar);
    n = w.nextNode();
  }
}

function observar() {
  if (observer || typeof MutationObserver === "undefined") return;
  observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "characterData") texto(r.target);
      else if (r.type === "attributes") atributo(r.target, r.attributeName);
      else for (const n of r.addedNodes) recorrer(n);
    }
  });
  observer.observe(document.body, {
    subtree: true, childList: true, characterData: true,
    attributes: true, attributeFilter: ATTRS,
  });
}

// alert/confirm/prompt no pasan por el DOM: se traduce su mensaje aquí, una
// vez, en lugar de envolver cada llamada repartida por la app.
let dialogos = null;
function parchearDialogos() {
  if (dialogos || typeof window === "undefined") return;
  dialogos = { alert: window.alert, confirm: window.confirm, prompt: window.prompt };
  window.alert = (m) => dialogos.alert.call(window, translate(m));
  window.confirm = (m) => dialogos.confirm.call(window, translate(m));
  window.prompt = (m, d) => dialogos.prompt.call(window, translate(m), d);
}

// ── Aplicar un idioma ───────────────────────────────────────────────────────
async function cargar(l) {
  if (l === DEFAULT) { dict = null; dictLower = null; patterns = []; return; }
  const mod = await LOADERS[l]();
  dict = new Map(Object.entries(mod.default));
  dictLower = new Map([...dict].map(([k, v]) => [k.toLowerCase(), v]));
  patterns = mod.patterns || [];
}

async function aplicar(l) {
  if (!LANGS[l]) l = DEFAULT;
  if (l === lang && (l === DEFAULT || dict)) return;
  try { await cargar(l); } catch { l = DEFAULT; await cargar(l); }
  lang = l;
  if (typeof document !== "undefined") {
    document.documentElement.lang = LANGS[l].locale.slice(0, 2);
    if (tituloOriginal == null) tituloOriginal = document.title;
    document.title = translate(tituloOriginal);
    if (document.body) {
      recorrer(document.body, true); // traduce (o devuelve al español) lo ya pintado
      if (l === DEFAULT) { observer?.disconnect(); observer = null; } else observar();
    }
  }
  listeners.forEach((fn) => fn(l));
}

/** Elegir idioma a mano ("auto" vuelve a decidir por ubicación). */
export async function setChoice(choice) {
  if (choice === "auto" || !LANGS[choice]) {
    guardar(KEY_CHOICE, null);
    const cached = geoCache();
    const country = cached ? cached.country : await fetchCountry();
    return aplicar(autoLang(country));
  }
  guardar(KEY_CHOICE, choice);
  return aplicar(choice);
}

/**
 * Arranque (main.jsx, antes de pintar). Devuelve una promesa que se resuelve
 * con el idioma ya listo, para que la primera pantalla no salga en español y
 * cambie un instante después.
 */
export async function initI18n() {
  parchearDialogos();
  const q =typeof location !== "undefined" ? new URLSearchParams(location.search).get("lang") : null;
  if (q && LANGS[q]) guardar(KEY_CHOICE, q);

  const elegido = getChoice();
  if (elegido !== "auto") return aplicar(elegido);

  const cached = geoCache();
  if (cached) return aplicar(autoLang(cached.country));

  // Primera visita: se pregunta el país, pero sin hacer esperar más de un
  // momento. Si tarda, se abre con el idioma del navegador y se corrige luego.
  const pais = fetchCountry();
  const rapido = await Promise.race([pais, new Promise((r) => setTimeout(() => r(undefined), 900))]);
  if (rapido !== undefined) return aplicar(autoLang(rapido));
  await aplicar(autoLang(null));
  pais.then((c) => { if (c !== undefined && getChoice() === "auto") aplicar(autoLang(c)); });
}

// ── Fechas y números en el idioma actual ────────────────────────────────────
/** Intl.DateTimeFormat con el locale actual. */
export function fmtDate(date, opts) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(getLocale(), opts).format(d);
}
/** Número con separadores del locale actual (los precios siguen en COP). */
export const fmtNumber = (n, opts) => Number(n).toLocaleString(getLocale(), opts);
/** Nombre del mes (0-11) o del día (0-6) en el idioma actual. */
export const monthName = (m, width = "long") => fmtDate(new Date(2026, m, 1), { month: width });
export const dayName = (d, width = "long") => fmtDate(new Date(2026, 1, 1 + d), { weekday: width }); // 1 feb 2026 = domingo

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const sinPunto = (s) => String(s).replace(/\.$/, "");
/**
 * Mes (0-11) o día de la semana (0-6) en el idioma actual. En español devuelve
 * el de la lista propia de la pantalla (`es`, con su estilo de siempre); en
 * otro idioma, el de Intl con mayúscula inicial.
 */
export const mes = (m0, width = "short", es) => (lang === DEFAULT && es ? es[m0] : cap(sinPunto(monthName(m0, width))));
export const dia = (d0, width = "short", es) => (lang === DEFAULT && es ? es[d0] : cap(sinPunto(dayName(d0, width))));
/** "Domingo, 20 de diciembre" / "Sunday, December 20" / "Domingo, 20 de dezembro". */
export const fechaLarga = (date) => cap(fmtDate(date, { weekday: "long", day: "numeric", month: "long" }));
