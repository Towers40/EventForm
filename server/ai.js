// Sugerencias de evento con IA a partir de la portada.
//
// El organizador sube la imagen y Claude (visión) deduce qué evento es y
// propone título, descripción con puntos fuertes, categoría, hora y precio.
//
// "Aprender" aquí NO es reentrenar un modelo: es darle a Claude, en cada
// petición, lo que la app ya sabe de ese organizador. Así cada evento nuevo
// mejora las sugerencias siguientes, sin esperar a juntar miles de ejemplos:
//   1. Sus eventos publicados (precio, horario, categoría) y cuántos inscritos
//      tuvo cada uno: lo que le funciona.
//   2. Cómo corrigió las sugerencias anteriores (tabla ai_suggestions: qué se
//      sugirió y qué se publicó al final). Es la señal más fuerte de su estilo.
//   3. Precios y horarios típicos por categoría en toda la plataforma, solo
//      agregados (nunca títulos ni datos de otros organizadores). Sirven de
//      punto de partida a quien aún no tiene historial.
//
// Requiere ANTHROPIC_API_KEY en Vercel (Settings → Environment Variables, y
// Redeploy). Sin ella el endpoint responde 503 y el resto de la app sigue igual.

import Anthropic from "@anthropic-ai/sdk";
import { customAlphabet } from "nanoid";

// Mismas categorías que DISCOVER_CATEGORIES (src/lib/categories.js). Copiadas
// aquí porque la función de Vercel solo empaqueta server/ y shared/.
const DISCOVER_CATEGORIES = [
  { slug: "tech", label: "Tech" },
  { slug: "social", label: "Social" },
  { slug: "comida", label: "Comida & Bebida" },
  { slug: "deporte", label: "Deporte" },
  { slug: "bienestar", label: "Bienestar" },
  { slug: "arte", label: "Arte & Cultura" },
  { slug: "otro", label: "Otro" },
];

export const AI_MODEL = process.env.AI_MODEL || "claude-opus-5-5";
export const aiEnabled = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
// Tope diario por organizador: cada sugerencia cuesta unos centavos de dólar.
export const AI_DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT) || 25;

const nano = customAlphabet("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", 12);
const CATEGORY_SLUGS = DISCOVER_CATEGORIES.map((c) => c.slug);
const CATEGORY_LABEL = Object.fromEntries(DISCOVER_CATEGORIES.map((c) => [c.slug, c.label]));
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export class AiError extends Error {
  constructor(code, message, status = 502) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

let client = null;
function getClient() {
  // Un solo reintento y tope de 40 s: la función de Vercel tiene 60 s y quien
  // espera está mirando un "Analizando tu portada…".
  if (!client) client = new Anthropic({ maxRetries: 1, timeout: 40_000 });
  return client;
}

// ─── Esquema de la respuesta (salida estructurada) ─────────────────────────
// Todo obligatorio y sin nulos: lo que no se sabe va como "" (más simple de
// validar que mezclar tipos).
const SUGGESTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "eventType", "category", "confidence", "title", "altTitles", "description", "keyPoints",
    "date", "weekday", "startTime", "endTime", "timeReason", "isPaid", "price", "priceReason",
  ],
  properties: {
    eventType: { type: "string", description: "Tipo de evento en pocas palabras" },
    category: { type: "string", enum: CATEGORY_SLUGS },
    confidence: { type: "string", enum: ["alta", "media", "baja"] },
    title: { type: "string" },
    altTitles: { type: "array", items: { type: "string" } },
    description: { type: "string" },
    keyPoints: { type: "array", items: { type: "string" } },
    date: { type: "string", description: "AAAA-MM-DD si la imagen trae la fecha; si no, cadena vacía" },
    weekday: { type: "integer", enum: [0, 1, 2, 3, 4, 5, 6], description: "0 = domingo … 6 = sábado" },
    startTime: { type: "string", description: "HH:MM, 24 h" },
    endTime: { type: "string", description: "HH:MM, 24 h" },
    timeReason: { type: "string" },
    isPaid: { type: "boolean" },
    price: { type: "integer", description: "Pesos colombianos (COP); 0 si es gratis" },
    priceReason: { type: "string" },
  },
};

// Estable entre peticiones: lo variable (historial, fecha, imagen) va en el
// mensaje del usuario.
const SYSTEM_PROMPT = `Eres el asistente de creación de eventos de Scan In, una app colombiana para crear eventos, vender entradas y hacer check-in con QR. Un organizador acaba de subir la portada de un evento nuevo. Deduce qué evento es y propón los datos para publicarlo, de modo que el organizador solo tenga que revisarlos.

Cómo leer la imagen
- Si es un flyer o póster con texto, ese texto manda: usa el nombre, la fecha, la hora, el precio y el lugar que aparezcan (corrige solo la ortografía evidente).
- Si es una foto sin texto, deduce el tipo de evento por lo que se ve: el lugar, la gente, los objetos, la luz, el ambiente.
- No inventes datos concretos que no se vean ni se puedan deducir: nombres de artistas, marcas, patrocinadores, direcciones o premios. Si algo no se sabe, escribe de forma que no haga falta.

Cómo usar el historial
Recibirás los eventos que este organizador ya publicó (con sus inscritos), cómo corrigió tus sugerencias anteriores y precios y horarios típicos de la plataforma por categoría.
- El historial propio pesa más que los promedios de la plataforma, sobre todo si sus eventos son del mismo tipo que este.
- Si corrigió sugerencias anteriores (título, precio u hora), aprende de esa corrección y aplícala aquí: imita su estilo de títulos, su nivel de precios y sus horarios.
- Los eventos con más inscritos muestran lo que le funciona: inclínate hacia esos horarios y precios.
- Sin historial, usa tu conocimiento del mercado de eventos en Colombia.
- Si el organizador ya escribió algún dato, respétalo y mejóralo en vez de contradecirlo.

Qué escribir (todo en español de Colombia, tuteando, sin emojis ni hashtags)
- title: nombre corto y con gancho, de 50 caracteres como mucho. Sin comillas, sin la fecha y sin MAYÚSCULAS sostenidas. Si el flyer trae nombre, úsalo.
- altTitles: dos alternativas con otro enfoque.
- description: dos párrafos cortos (entre 40 y 90 palabras en total) separados por una línea en blanco: qué va a pasar, para quién es y por qué vale la pena ir.
- keyPoints: de 3 a 5 puntos fuertes, de 3 a 8 palabras cada uno, concretos (qué incluye, qué se vive, qué se lleva la gente). Nada genérico como "Gran ambiente". Sin viñetas ni punto final.
- eventType: el tipo de evento en pocas palabras (p. ej. "Concierto de jazz en vivo", "Taller de cerámica", "Carrera 10K").
- category: la que mejor encaje. tech = charlas, meetups, cursos y hackatones de tecnología; social = fiestas, networking, encuentros y celebraciones; comida = gastronomía, catas, brunch, mercados; deporte = carreras, torneos, entrenamientos; bienestar = yoga, meditación, salud, retiros; arte = conciertos, teatro, exposiciones, cine, ferias culturales; otro = lo que no encaje.
- date: la fecha AAAA-MM-DD solo si aparece en la imagen y es futura respecto a hoy; si no, "".
- weekday: el mejor día de la semana para este evento (0 = domingo … 6 = sábado). Si la imagen trae fecha, el día de esa fecha.
- startTime / endTime: HH:MM en 24 h. Si la imagen trae hora, úsala; si no, la que mejor funcione para este tipo de evento y este organizador. endTime puede pasar de medianoche (22:00 → 02:00).
- isPaid / price: precio de la entrada general en pesos colombianos, redondeado a miles (25000, 40000, 80000). price 0 e isPaid false si el flyer dice entrada libre o el evento parece gratuito (comunitario, institucional, lanzamiento abierto).
- timeReason / priceReason: una frase de 20 palabras como mucho que explique la sugerencia; cita el historial cuando lo uses (p. ej. "Tus 3 últimos talleres fueron a $40.000 y llenaron cupo").
- confidence: "alta" si la imagen deja claro el evento (flyer con texto), "media" si se deduce bien, "baja" si es ambigua.`;

// ─── Imagen ────────────────────────────────────────────────────────────────
const MEDIA_TYPES = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // límite de la API por imagen

/** Pide a Cloudinary la versión de 1024 px en JPEG: menos tokens, mismo análisis. */
function cloudinaryResized(url) {
  return url.replace(/(res\.cloudinary\.com\/[^/]+\/image\/upload\/)/, "$1w_1024,h_1024,c_limit,f_jpg,q_auto/");
}

async function descargar(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, redirect: "follow" });
    if (!res.ok) return null;
    const mediaType = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!MEDIA_TYPES.has(mediaType)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length || buf.length > MAX_IMAGE_BYTES) return null;
    return { type: "base64", media_type: mediaType, data: buf.toString("base64") };
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/**
 * Convierte la portada en un bloque de imagen para Claude. Acepta un data URL
 * (respaldo cuando Cloudinary falla) o una URL de Cloudinary. El servidor solo
 * descarga de Cloudinary: descargar cualquier URL que mande el cliente
 * permitiría usar la función para pedir direcciones internas.
 */
export async function imageSourceFrom(image) {
  if (typeof image !== "string" || !image) return null;
  const m = image.match(/^data:(image\/[a-z+.-]+);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (m) {
    const mediaType = m[1].toLowerCase();
    const data = m[2].replace(/\s+/g, "");
    if (!MEDIA_TYPES.has(mediaType) || data.length * 0.75 > MAX_IMAGE_BYTES) return null;
    return { type: "base64", media_type: mediaType, data };
  }
  let u;
  try { u = new URL(image); } catch { return null; }
  if (u.protocol !== "https:" || u.hostname !== "res.cloudinary.com") return null;
  return (await descargar(cloudinaryResized(image))) || (await descargar(image));
}

// ─── Contexto de aprendizaje ───────────────────────────────────────────────
const median = (arr) => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
};
const mode = (arr) => {
  const c = new Map();
  for (const v of arr) c.set(v, (c.get(v) || 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1]).map(([v]) => v);
};
const weekdayOf = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || "") ? new Date(`${d}T12:00:00`).getDay() : null);
const cop = (n) => `$${Math.round(Number(n) || 0).toLocaleString("es-CO")}`;
const corta = (s, n) => {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};
const precioDe = (isPaid, price) => (isPaid && Number(price) > 0 ? cop(price) : "gratis");

/**
 * Reúne lo que la app sabe para esta sugerencia. Cada consulta es
 * independiente y va en paralelo (Turso es HTTP: cada una es un viaje de red).
 * Si una falla (p. ej. la tabla aún no existe en el primer arranque), se sigue
 * sin esa parte: el historial mejora la sugerencia, pero no es imprescindible.
 */
export async function buildLearningContext(db, hostId) {
  const seguro = (p) => p.then((r) => r.rows).catch((e) => {
    console.error("[ia] contexto:", e.message);
    return [];
  });
  const [own, corrections, platform] = await Promise.all([
    // Solo los campos necesarios (json_extract): el payload puede traer una
    // portada en base64 de cientos de KB.
    seguro(db.execute({
      sql: `SELECT id, category, is_paid, price,
              json_extract(payload,'$.title') AS title,
              json_extract(payload,'$.eventDescription') AS description,
              json_extract(payload,'$.startDate') AS start_date,
              json_extract(payload,'$.startTime') AS start_time,
              json_extract(payload,'$.endTime') AS end_time,
              json_extract(payload,'$.capacityNum') AS cap_num,
              json_extract(payload,'$.capacity') AS cap,
              json_extract(payload,'$.city') AS city,
              json_extract(payload,'$.isVirtual') AS is_virtual
            FROM events WHERE host_id = ? ORDER BY created_at DESC LIMIT 10`,
      args: [hostId],
    })),
    seguro(db.execute({
      sql: `SELECT suggestion, final FROM ai_suggestions
            WHERE host_id = ? AND final IS NOT NULL ORDER BY updated_at DESC LIMIT 5`,
      args: [hostId],
    })),
    seguro(db.execute({
      sql: `SELECT category, is_paid, price,
              json_extract(payload,'$.startDate') AS start_date,
              json_extract(payload,'$.startTime') AS start_time
            FROM events WHERE visibility = 'public' ORDER BY created_at DESC LIMIT 500`,
      args: [],
    })),
  ]);

  // Inscritos por evento propio, en UNA consulta agrupada.
  const regs = new Map();
  if (own.length) {
    const ids = own.map((r) => r.id);
    const rows = await seguro(db.execute({
      sql: `SELECT event_id, COUNT(*) AS n FROM registrations
            WHERE cancelled = 0 AND waitlist = 0 AND payment_status != 'pending'
              AND event_id IN (${ids.map(() => "?").join(",")}) GROUP BY event_id`,
      args: ids,
    }));
    for (const r of rows) regs.set(r.event_id, Number(r.n) || 0);
  }

  const ownEvents = own.map((r) => {
    const cap = Number(r.cap_num) || Number(r.cap) || null;
    return {
      title: r.title || "",
      category: r.category || "",
      description: r.description || "",
      weekday: weekdayOf(r.start_date),
      startTime: r.start_time || "",
      endTime: r.end_time || "",
      isPaid: Boolean(r.is_paid),
      price: r.price != null ? Number(r.price) : 0,
      capacity: cap,
      registrations: regs.get(r.id) || 0,
      city: r.city || "",
      isVirtual: Boolean(r.is_virtual),
    };
  });

  const correctionList = corrections.map((r) => {
    try { return { suggested: JSON.parse(r.suggestion), final: JSON.parse(r.final) }; } catch { return null; }
  }).filter(Boolean);

  // Agregados por categoría de toda la plataforma.
  const porCat = new Map();
  for (const r of platform) {
    const k = r.category || "otro";
    if (!porCat.has(k)) porCat.set(k, { n: 0, paid: 0, prices: [], hours: [], days: [] });
    const g = porCat.get(k);
    g.n++;
    if (r.is_paid && Number(r.price) > 0) { g.paid++; g.prices.push(Number(r.price)); }
    const h = /^(\d{2}):/.exec(r.start_time || "");
    if (h) g.hours.push(`${h[1]}:00`);
    const d = weekdayOf(r.start_date);
    if (d != null) g.days.push(d);
  }
  const platformStats = [...porCat.entries()]
    .filter(([, g]) => g.n >= 2)
    .sort((a, b) => b[1].n - a[1].n)
    .map(([cat, g]) => ({
      category: cat,
      events: g.n,
      paidShare: Math.round((g.paid / g.n) * 100),
      medianPrice: median(g.prices),
      topHours: mode(g.hours).slice(0, 2),
      topDays: mode(g.days).slice(0, 2),
    }));

  // Ciudad habitual del organizador.
  const city = mode(ownEvents.map((e) => e.city).filter(Boolean))[0] || "";

  return {
    ownEvents, corrections: correctionList, platformStats, city,
    counts: { hostEvents: ownEvents.length, corrections: correctionList.length, platformEvents: platform.length },
  };
}

function horario(e) {
  const dia = e.weekday != null ? `${DIAS_CORTOS[e.weekday]} ` : "";
  if (!e.startTime) return dia ? dia.trim() : "sin hora";
  return `${dia}${e.startTime}${e.endTime ? `–${e.endTime}` : ""}`;
}

function contextText(ctx, { today, draft }) {
  const fecha = `${DIAS[today.getDay()]} ${today.getDate()} de ${MESES[today.getMonth()]} de ${today.getFullYear()}`;
  const lines = [`Hoy es ${fecha}.`];
  const city = draft.city || ctx.city;
  if (city) lines.push(`Ciudad del evento: ${city}.`);
  if (draft.isVirtual) lines.push("El evento es virtual.");

  lines.push("", "## Eventos anteriores de este organizador (más recientes primero)");
  if (!ctx.ownEvents.length) lines.push("Ninguno todavía: es su primer evento en Scan In.");
  for (const e of ctx.ownEvents) {
    const cupo = e.capacity ? `${e.registrations}/${e.capacity} inscritos` : `${e.registrations} inscritos`;
    const cat = CATEGORY_LABEL[e.category] || "sin categoría";
    lines.push(`- "${corta(e.title, 70)}" · ${cat} · ${horario(e)} · ${precioDe(e.isPaid, e.price)} · ${cupo}${e.city ? ` · ${e.city}` : ""}${e.isVirtual ? " · virtual" : ""}`);
    if (e.description) lines.push(`  Descripción: ${corta(e.description, 160)}`);
  }

  if (ctx.corrections.length) {
    lines.push("", "## Cómo corrigió este organizador tus sugerencias anteriores");
    for (const { suggested: s, final: f } of ctx.corrections) {
      const antes = `"${corta(s.title, 60)}" · ${precioDe(s.isPaid, s.price)} · ${s.startTime || "?"}`;
      const despues = `"${corta(f.title, 60)}" · ${precioDe(f.isPaid, f.price)} · ${f.startTime || "?"}`;
      lines.push(`- Sugeriste ${antes} → publicó ${antes === despues ? "lo mismo, sin cambios" : despues}`);
    }
  }

  if (ctx.platformStats.length) {
    lines.push("", "## Referencia de la plataforma (eventos públicos de todos los organizadores)");
    for (const g of ctx.platformStats) {
      const precio = g.medianPrice ? ` · mediana de pago ${cop(g.medianPrice)}` : "";
      const horas = g.topHours.length ? ` · horas más comunes ${g.topHours.join(", ")}` : "";
      const dias = g.topDays.length ? ` · días ${g.topDays.map((d) => DIAS_CORTOS[d]).join(", ")}` : "";
      lines.push(`- ${CATEGORY_LABEL[g.category] || g.category}: ${g.events} eventos · ${g.paidShare} % de pago${precio}${horas}${dias}`);
    }
  }

  const ya = [];
  if (draft.title?.trim()) ya.push(`Título: ${corta(draft.title, 120)}`);
  if (draft.eventDescription?.trim()) ya.push(`Descripción: ${corta(draft.eventDescription, 600)}`);
  if (draft.location?.trim()) ya.push(`Lugar: ${corta(draft.location, 120)}`);
  if (ya.length) lines.push("", "## Lo que el organizador ya escribió", ...ya);

  return lines.join("\n");
}

// ─── Validación de lo que devuelve el modelo ───────────────────────────────
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const una = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

function localDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function sanitizeSuggestion(raw, today = new Date()) {
  const description = String(raw?.description ?? "")
    .replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, 1200);
  const keyPoints = (Array.isArray(raw?.keyPoints) ? raw.keyPoints : [])
    .map((k) => una(k, 90).replace(/^[•\-–*·\s]+/, "").replace(/\.$/, ""))
    .filter(Boolean).slice(0, 5);
  const title = una(raw?.title, 80);
  const altTitles = (Array.isArray(raw?.altTitles) ? raw.altTitles : [])
    .map((t) => una(t, 80)).filter((t) => t && t !== title).slice(0, 2);
  const startTime = HORA.test(raw?.startTime) ? raw.startTime : "";
  const endTime = HORA.test(raw?.endTime) && raw.endTime !== startTime ? raw.endTime : "";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw?.date || "") && raw.date > localDate(today) ? raw.date : "";
  const weekday = Number.isInteger(raw?.weekday) && raw.weekday >= 0 && raw.weekday <= 6
    ? raw.weekday : (date ? weekdayOf(date) : 5);
  const price = Math.max(0, Math.min(20_000_000, Math.round((Number(raw?.price) || 0) / 1000) * 1000));
  return {
    eventType: una(raw?.eventType, 60),
    category: CATEGORY_SLUGS.includes(raw?.category) ? raw.category : "otro",
    confidence: ["alta", "media", "baja"].includes(raw?.confidence) ? raw.confidence : "media",
    title,
    altTitles,
    description,
    keyPoints,
    date,
    weekday,
    startTime,
    endTime,
    timeReason: una(raw?.timeReason, 160),
    isPaid: Boolean(raw?.isPaid) && price > 0,
    price: Boolean(raw?.isPaid) && price > 0 ? price : 0,
    priceReason: una(raw?.priceReason, 160),
  };
}

// ─── Llamada a Claude ──────────────────────────────────────────────────────
export async function suggestEvent({ image, context, draft = {}, today = new Date() }) {
  const response = await getClient().beta.messages.create({
    model: AI_MODEL,
    max_tokens: 8000,
    // Esfuerzo bajo: la tarea es acotada y quien espera está mirando la
    // pantalla; con más esfuerzo tarda bastante más sin mejorar mucho.
    output_config: {
      effort: "low",
      format: { type: "json_schema", schema: SUGGESTION_SCHEMA },
    },
    // Si un filtro de seguridad rechaza la petición por error (falso
    // positivo), la API la repite sola con el modelo de respaldo recomendado.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM_PROMPT,
    messages: [{
      role: "user",
      content: [
        { type: "text", text: contextText(context, { today, draft }) },
        { type: "image", source: image },
        { type: "text", text: "Esta es la portada del evento nuevo. Propón sus datos." },
      ],
    }],
  });

  if (response.stop_reason === "refusal") {
    throw new AiError("refusal", "No pudimos analizar esta imagen. Prueba con otra portada.", 422);
  }
  if (response.stop_reason === "max_tokens") {
    throw new AiError("truncated", "La sugerencia quedó incompleta. Inténtalo de nuevo.");
  }
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  let raw;
  try { raw = JSON.parse(text); } catch {
    throw new AiError("bad_output", "La IA respondió algo que no entendimos. Inténtalo de nuevo.");
  }
  return {
    suggestion: sanitizeSuggestion(raw, today),
    model: response.model || AI_MODEL,
    usage: {
      input: response.usage?.input_tokens || 0,
      output: response.usage?.output_tokens || 0,
    },
  };
}

// ─── Registro (lo que alimenta el aprendizaje) ─────────────────────────────
export async function countRecentSuggestions(db, hostId) {
  const { rows } = await db.execute({
    sql: "SELECT COUNT(*) AS n FROM ai_suggestions WHERE host_id = ? AND created_at > ?",
    args: [hostId, Date.now() - 24 * 60 * 60 * 1000],
  });
  return Number(rows[0]?.n) || 0;
}

export async function saveSuggestion(db, { hostId, image, suggestion, model, usage }) {
  const id = "AI" + nano();
  const now = Date.now();
  await db.execute({
    sql: `INSERT INTO ai_suggestions (id, host_id, image_url, suggestion, model, input_tokens, output_tokens, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    // Una portada en base64 no se guarda: pesaría cientos de KB por fila.
    args: [id, hostId, typeof image === "string" && image.startsWith("https://") ? image : null,
      JSON.stringify(suggestion), model, usage.input, usage.output, now, now],
  });
  return id;
}

/** Lo que se compara con la sugerencia: lo que de verdad se publicó. */
function outcomeOf(ev) {
  return {
    title: String(ev.title || "").slice(0, 120),
    category: ev.category || "",
    isPaid: Boolean(ev.isPaid) && Number(ev.price) > 0,
    price: Boolean(ev.isPaid) && Number(ev.price) > 0 ? Number(ev.price) : 0,
    startDate: ev.startDate || "",
    startTime: ev.startTime || "",
    endTime: ev.endTime || "",
    description: String(ev.eventDescription || "").slice(0, 400),
  };
}

/**
 * Al publicar (o editar) un evento, guarda cómo quedó al lado de lo que se
 * sugirió. `suggestionId` solo llega en la primera publicación; en ediciones
 * posteriores se actualiza por event_id, así un precio cambiado días después
 * también enseña. Nunca hace fallar el guardado del evento.
 */
export async function recordOutcome(db, { suggestionId, hostId, eventId, event }) {
  try {
    const final = JSON.stringify(outcomeOf(event));
    const now = Date.now();
    if (suggestionId) {
      await db.execute({
        sql: `UPDATE ai_suggestions SET event_id = ?, final = ?, updated_at = ?
              WHERE id = ? AND host_id = ? AND (event_id IS NULL OR event_id = ?)`,
        args: [eventId, final, now, String(suggestionId), hostId, eventId],
      });
    }
    await db.execute({
      sql: "UPDATE ai_suggestions SET final = ?, updated_at = ? WHERE event_id = ?",
      args: [final, now, eventId],
    });
  } catch (e) {
    console.error("[ia] no se pudo registrar el resultado:", e.message);
  }
}
