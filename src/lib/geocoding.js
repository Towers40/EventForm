import { getCityZone, matchColombiaCity } from "./colombia.js";
import { api, apiEnabled } from "./api.js";

const PHOTON = "https://photon.komoot.io/api/";

// Lo que ve la persona cuando no se llega a ningún buscador. Antes se mostraba
// el error del navegador tal cual ("Load failed" en Safari).
const ERR_RED = "No hay conexión con el buscador de mapas. Revisa tu internet e inténtalo de nuevo.";

async function photonDirecto({ q, bbox, zona, signal }) {
  const params = new URLSearchParams({ q, limit: "15", bbox });
  if (zona) {
    params.set("lat", String(zona.lat)); params.set("lon", String(zona.lon));
    params.set("location_bias_scale", "0.1"); params.set("zoom", "14");
  }
  const res = await fetch(`${PHOTON}?${params}`, { signal });
  if (!res.ok) throw new Error(ERR_RED);
  const data = await res.json().catch(() => { throw new Error(ERR_RED); });
  return (Array.isArray(data?.features) ? data.features : [])
    .filter((f) => !f.properties?.countrycode || f.properties.countrycode === "CO");
}

/**
 * Pide lugares al servidor (/api/places: Photon y, si cae, Nominatim al pulsar
 * "Buscar"; ver server/places.js). Si no se llega al servidor, prueba Photon
 * directo desde el navegador. → { features, live }
 * `live: false`: no hay autocompletado ahora; con `submit` sí se busca.
 */
async function consultarLugares({ q, bbox, zona, submit = false, signal }) {
  if (apiEnabled) {
    const params = { q, bbox };
    if (zona) { params.lat = zona.lat.toFixed(4); params.lon = zona.lon.toFixed(4); }
    if (submit) params.submit = "1";
    try {
      const r = await api.places(params, signal);
      return { features: Array.isArray(r?.features) ? r.features : [], live: r?.live !== false };
    } catch (e) {
      if (signal?.aborted) throw e;
      // Respuesta clara del servidor (demasiadas búsquedas, buscador caído).
      if (e.status === 429 || (e.status === 503 && e.data?.message)) throw e;
      // Sin respuesta útil del servidor: se intenta directo.
    }
  }
  try {
    return { features: await photonDirecto({ q, bbox, zona, signal }), live: true };
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new Error(ERR_RED);
  }
}

function mapPhotonFeature(f, cityLabel) {
  const p = f.properties || {};
  const name = p.name || p.street || p.city || "";
  const locality = p.city || p.locality || p.district || cityLabel;
  const detail = [p.street, p.housenumber, p.district, p.state]
    .filter(Boolean)
    .join(", ");
  const label = [name, detail, locality, "Colombia"].filter(Boolean).join(", ");
  const [lng, lat] = f.geometry?.coordinates || [];

  return {
    id: `${p.osm_type || "osm"}-${p.osm_id || label}`,
    label,
    shortLabel: name || label.split(",")[0],
    subtitle: detail || locality,
    lat: parseFloat(lat),
    lng: parseFloat(lng),
    address: label,
    source: "photon",
  };
}

function dedupePlaces(list) {
  const seen = new Set();
  return list.filter((p) => {
    const key = `${p.lat.toFixed(5)}-${p.lng.toFixed(5)}-${p.shortLabel}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Autocompletado del onboarding (crear evento sin cuenta): nombre de lugar o
 * dirección en la ciudad. Si no hay buscador disponible devuelve [] en
 * silencio: allí lo escrito ya vale como dirección.
 */
export async function searchPlacesInColombia(city, query) {
  const q = String(query ?? "").trim();
  const c = String(city ?? "").trim();
  if (!c || q.length < 2) return [];
  const zona = getCityZone(c);
  try {
    const { features } = await consultarLugares({ q: normalizeAddressText(q), bbox: zona.bbox, zona });
    return dedupePlaces(
      features.map((f) => mapPhotonFeature(f, c)).filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng))
    ).slice(0, 12);
  } catch {
    return [];
  }
}

/**
 * Ubica un solo lugar por nombre (sin dirección completa).
 */
export async function geocodePlaceInColombia(city, query) {
  const results = await searchPlacesInColombia(city, query);
  if (!results.length) return null;

  const qLower = query.trim().toLowerCase();
  const exact = results.find(
    (r) =>
      r.shortLabel?.toLowerCase() === qLower ||
      r.shortLabel?.toLowerCase().includes(qLower)
  );
  return exact || results[0];
}

// ─── Buscador de lugares para crear un evento ───────────────────────────────
//
// Busca primero DENTRO de la ciudad elegida (su zona, con el área
// metropolitana) y solo si ahí casi no hay nada, y lo escrito no es una calle,
// hace una segunda consulta en toda Colombia (sitios de pueblos cercanos).
// Nunca más de dos consultas por búsqueda y casi siempre una. Antes era una
// sola consulta a todo el país con un sesgo débil: "Calle 18" o "Cra 7 #
// 72-41" devolvían calles de otras ciudades. Las consultas van al servidor
// (/api/places), que usa Photon y, si está caído, Nominatim al pulsar Buscar.
//
// Direcciones colombianas ("Cra 7 # 72-41", "Cl 85 No. 12-30 Sur"): Photon no
// entiende las abreviaturas ni el "#", y en Colombia OSM casi no tiene placas.
// La dirección se lee (vía, cruce y placa) y se ofrece la primera, tal cual;
// solo lleva punto en el mapa si OSM tiene algo en ESA cuadra (misma vía y
// mismo cruce, a menos de una cuadra). Si no, se guarda sin mapa y "Cómo
// llegar" la busca por texto: un punto inventado a 1 km es peor que ninguno.

// Colombia entera, con San Andrés y Providencia (lon −81,7; antes quedaban fuera).
const COLOMBIA_BBOX = "-82.0,-4.3,-66.8,13.6";

const TIPOS = {
  park: "Parque", theatre: "Teatro", stadium: "Estadio", events_venue: "Lugar de eventos",
  conference_centre: "Centro de convenciones", exhibition_centre: "Centro de convenciones",
  arts_centre: "Centro cultural", museum: "Museo", mall: "Centro comercial", restaurant: "Restaurante",
  cafe: "Café", bar: "Bar", pub: "Bar", biergarten: "Bar", nightclub: "Discoteca", university: "Universidad",
  college: "Universidad", school: "Colegio", hotel: "Hotel", hostel: "Hostal", square: "Plaza",
  place_of_worship: "Iglesia", cinema: "Cine", library: "Biblioteca", sports_centre: "Centro deportivo",
  fast_food: "Comida rápida", zoo: "Zoológico", garden: "Jardín", neighbourhood: "Barrio",
  suburb: "Barrio", quarter: "Barrio", community_centre: "Centro comunitario", attraction: "Atracción",
  viewpoint: "Mirador", castle: "Sitio histórico", historic: "Sitio histórico", marina: "Marina",
  beach: "Playa", coworking_space: "Coworking", gym: "Gimnasio", fitness_centre: "Gimnasio",
  pitch: "Cancha", recreation_ground: "Parque", nature_reserve: "Reserva natural",
  // "residential" solo llega aquí como zona (landuse): las calles residenciales
  // salen antes como "Calle" en placeTypeLabel.
  residential: "Residencial", apartments: "Edificio", commercial: "Comercial", office: "Oficinas",
  ice_cream: "Heladería", bakery: "Panadería", event_venue: "Lugar de eventos", hall: "Salón",
};
const TRANSPORTE = new Set(["bus_stop", "bus_station", "platform", "station", "stop_position", "halt"]);

const cache = new Map();

/** Etiqueta en español del tipo de lugar (o "" si no aporta). */
export function placeTypeLabel(p) {
  if (p?.osm_key === "highway") return "Calle";
  return TIPOS[p?.osm_value] || "";
}

// ── Direcciones colombianas ─────────────────────────────────────────────────

const sinTildes = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const SENTIDOS = "sur|norte|este|oeste";
const TIPO_VIA = "Avenida Carrera|Avenida Calle|Carrera|Calle|Diagonal|Transversal|Circular|Autopista|Avenida";
// Número de vía o de cruce: 85, 85A, 85 Bis, 85A Bis B.
const NUM = String.raw`\d{1,3}(?:\s?[a-h])?(?:\s?bis)?(?:\s?[a-h])?`;
const RE_VIA = new RegExp(`^(${TIPO_VIA})\\s+(.+)$`, "i");
const RE_ES_VIA = new RegExp(`^(?:${TIPO_VIA})\\s+\\S`, "i");
const RE_NOMBRE_VIA = new RegExp(`^(${NUM})(?:\\s+(${SENTIDOS}))?$`, "i");
// "12-30", "12A - 30", "50D Sur - 10" (el sentido a veces va antes del guion).
const RE_PLACA = new RegExp(`(${NUM})\\s*(?:(?:${SENTIDOS})\\s*)?-\\s*\\d{1,3}\\b`, "i");
const RE_NUMERO = new RegExp(`^\\s*(${NUM})\\s*(?:(${SENTIDOS})\\s*)?-\\s*(\\d{1,3})\\b\\s*(?:(${SENTIDOS})\\b)?\\s*(.*)$`, "i");

// Abreviaturas de vía, solo delante de un número ("Cra 7", "Kr7", "AK 68").
const ABREVIATURAS = [
  [/\b(?:av(?:enida|da)?\.?\s*(?:carrera|carr|cra|kra|kr|cr)|ak)\.?\s*(?=\d)/gi, "Avenida Carrera "],
  [/\b(?:av(?:enida|da)?\.?\s*(?:calle|clle|cll|cl)|ac)\.?\s*(?=\d)/gi, "Avenida Calle "],
  [/\b(?:carrera|carr|cra|kra|crr|kr|cr)\.?\s*(?=\d)/gi, "Carrera "],
  [/\b(?:calle|clle|cll|cl)\.?\s*(?=\d)/gi, "Calle "],
  [/\b(?:diagonal|diag|dg)\.?\s*(?=\d)/gi, "Diagonal "],
  [/\b(?:transversal|transv|trans|tv|tr)\.?\s*(?=\d)/gi, "Transversal "],
  [/\b(?:circular|circ|cq)\.?\s*(?=\d)/gi, "Circular "],
  [/\b(?:avenida|avda|av)\.?\s+/gi, "Avenida "],
  [/^\s*k\.?\s*(?=\d)/i, "Carrera "],
  [/^\s*c\.?\s*(?=\d)/i, "Calle "],
];

/**
 * Pone lo escrito en la forma que entiende Photon: "cra 7 no. 72-41" →
 * "Carrera 7 # 72-41"; "Av 6N" → "Avenida 6 Norte". Lo que no es dirección
 * queda igual.
 */
export function normalizeAddressText(texto) {
  let t = String(texto || "").replace(/\s+/g, " ").trim();
  for (const [re, rep] of ABREVIATURAS) t = t.replace(re, rep);
  return t
    .replace(/\s*(?:#|\bn[°ºo]\.?|\bnro\.?|\bn[uú]m\.?)\s*(?=\d)/gi, " # ")
    // Cali: "Calle 23N", "Avenida 6N" = Norte.
    .replace(new RegExp(`\\b((?:${TIPO_VIA})\\s+\\d{1,3}(?:\\s?[a-h])?)\\s*n\\b`, "gi"), "$1 Norte")
    .replace(/\s+/g, " ")
    .trim();
}

const mayus = (s) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : "");
// "85 a bis" → "85A Bis"
const fmtNum = (s) => s.replace(/\s+/g, "").toUpperCase().replace("BIS", " Bis ").replace(/\s+/g, " ").trim();
const claveNum = (s) => sinTildes(s).replace(/\s+/g, "");

/** "Avenida Calle 85 Sur" → { base: "calle85", sentido: "sur" } (para comparar vías). */
function claveVia(nombre) {
  let s = sinTildes(nombre)
    .replace(/^avenida\s+(?=(?:calle|carrera)\b)/, "")
    .replace(/(\d[a-h]?)\s*n$/, "$1 norte");
  let sentido = "";
  const m = s.match(new RegExp(`\\s+(${SENTIDOS})$`));
  if (m) { sentido = m[1]; s = s.slice(0, m.index); }
  return { base: s.replace(/\s+/g, ""), sentido };
}

/**
 * Lee una dirección colombiana. Devuelve null si no lo es (o aún está a
 * medias, p. ej. "Calle 85 # 12").
 * { via: "Calle 85", cruce: "12", placa: "30", sentido, texto: "Calle 85 # 12-30" }
 */
export function parseColombianAddress(texto) {
  const t = normalizeAddressText(texto);
  const mv = RE_VIA.exec(t);
  if (!mv) return null;
  const tipo = mv[1].split(" ").map(mayus).join(" ");
  const resto = mv[2];
  let nombre, numero;
  const i = resto.indexOf("#");
  if (i >= 0) { nombre = resto.slice(0, i); numero = resto.slice(i + 1); }
  else {
    const mp = RE_PLACA.exec(resto);
    if (!mp) return null;
    nombre = resto.slice(0, mp.index); numero = resto.slice(mp.index);
  }
  nombre = nombre.trim();
  let viaNum, sentidoVia = "";
  const mn = RE_NOMBRE_VIA.exec(nombre);
  if (mn) { viaNum = fmtNum(mn[1]); sentidoVia = mayus(mn[2] || ""); }
  else if (/^(Avenida|Autopista)$/.test(tipo) && /^[a-zà-ÿ][a-zà-ÿ0-9 .]{1,40}$/i.test(nombre)) viaNum = nombre;
  else return null;
  const mc = RE_NUMERO.exec(numero);
  if (!mc) return null;
  const cruce = fmtNum(mc[1]);
  const placa = mc[3];
  const sentidoCruce = mayus(mc[2] || mc[4] || "");
  // Lo que va detrás ("Local 2", "Torre B, apto 301"); el nombre de una
  // ciudad de la lista se quita, que ya va aparte.
  let extra = mc[5].replace(/^[\s,.;-]+|[\s,.;]+$/g, "");
  if (extra && matchColombiaCity(extra)) extra = "";
  const via = [tipo, viaNum, sentidoVia].filter(Boolean).join(" ");
  const sentido = sinTildes(sentidoVia || sentidoCruce);
  return {
    via, cruce, placa, sentido,
    texto: `${via} # ${cruce}-${placa}${sentidoCruce && !sentidoVia ? ` ${sentidoCruce}` : ""}${extra ? `, ${extra}` : ""}`,
  };
}

// "12-66", "50D Sur - 10", "# 6 - 40" (placas de OSM).
const RE_PLACA_OSM = new RegExp(`^(?:#|no\\.?)?\\s*(${NUM})\\s*(?:(${SENTIDOS})\\s*)?-\\s*(\\d{1,3})\\b\\s*(${SENTIDOS})?`, "i");

/**
 * Busca entre los resultados algo de OSM en la MISMA cuadra (misma vía, mismo
 * cruce, mismo sentido) y devuelve su punto, el de la placa más cercana.
 */
function ubicarEnCuadra(dir, features) {
  const via = claveVia(dir.via);
  const cruce = claveNum(dir.cruce);
  let mejor = null;
  for (const f of features) {
    const p = f.properties || {};
    if (!p.street || !p.housenumber) continue;
    const v = claveVia(p.street);
    const m = RE_PLACA_OSM.exec(sinTildes(p.housenumber));
    if (!m || v.base !== via.base || claveNum(m[1]) !== cruce) continue;
    if ((v.sentido || m[2] || m[4] || "") !== (via.sentido || dir.sentido)) continue;
    const [lng, lat] = f.geometry?.coordinates || [];
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const dif = Math.abs(Number(m[3]) - Number(dir.placa));
    if (!mejor || dif < mejor.dif) mejor = { dif, lat, lng };
  }
  return mejor;
}

// ── Consulta ────────────────────────────────────────────────────────────────

/**
 * Busca lugares y direcciones en `city` (y, si ahí no hay casi nada, en el
 * resto de Colombia). Devuelve { results, needsSubmit }:
 *   · results: [{ id, kind, name, subtitle, type, label, address, city, lat,
 *     lng }]; si lo escrito es una dirección, la primera es esa dirección
 *     (kind "address", con lat/lng null si no se pudo ubicar).
 *   · needsSubmit: el autocompletado no está disponible (Photon caído) y hay
 *     que pedir la búsqueda: se repite con { submit: true } (Nominatim).
 */
export async function searchEventPlaces(query, city, { signal, submit = false } = {}) {
  const texto = String(query || "").trim();
  if (texto.length < 2) return { results: [], needsSubmit: false };
  const clave = `${city}|${submit ? 1 : 0}|${texto.toLowerCase()}`;
  if (cache.has(clave)) return cache.get(clave);

  const zona = getCityZone(city);
  const ciudadCorta = String(city || "").replace(" D.C.", "");
  const dir = parseColombianAddress(texto);
  const q = dir ? `${dir.via} ${dir.cruce}-${dir.placa}` : normalizeAddressText(texto);
  const esVia = Boolean(dir) || RE_ES_VIA.test(q);

  let features = [];
  let live = true;
  let fallo = null;
  try {
    const r = await consultarLugares({ q, bbox: zona.bbox, zona, submit, signal });
    features = r.features; live = r.live;
    // Pocos resultados en la ciudad y no es una calle: se amplía a Colombia
    // (una "Calle 18" de otra ciudad no le sirve a nadie).
    if (!esVia && features.length < 3 && (live || submit)) {
      const r2 = await consultarLugares({ q, bbox: COLOMBIA_BBOX, zona, submit, signal });
      features = features.concat(r2.features);
    }
  } catch (e) {
    if (signal?.aborted || !dir) throw e;
    // Sin buscador, la dirección escrita se puede usar igual (sin mapa).
    fallo = e;
  }

  const pareceDireccion = esVia || /\d/.test(q);
  // Con una dirección, solo lo que está sobre esa vía (los negocios de la
  // cuadra); lo demás que devuelve Photon por los números es ruido.
  const viaDir = dir ? claveVia(dir.via).base : null;
  // (Solo negocios o edificios CON esa vía en su dirección: un tramo suelto de
  // la calle pondría el pin en cualquier punto de ella, a veces a kilómetros.)
  const sobreLaVia = (p) => p.osm_key !== "highway" && Boolean(p.street) && claveVia(p.street).base === viaDir;
  const vistos = new Set();
  const lista = features.filter((f) => !dir || sobreLaVia(f.properties || {})).map((f) => {
    const p = f.properties || {};
    const [lng, lat] = f.geometry?.coordinates || [];
    const cerca = Number.isFinite(lat) && zona.contiene(lat, lng);
    const nombre = p.name || [p.street, p.housenumber].filter(Boolean).join(" ") || "";
    const zonaTxt = [p.district || p.locality, cerca ? ciudadCorta : (p.city || p.county)].filter(Boolean);
    const tipo = placeTypeLabel(p);
    // Una placa sin su vía ("145-20" a secas) no dice nada.
    const calle = p.street ? [p.street, p.housenumber].filter(Boolean).join(" ") : "";
    const partes = [nombre, calle && calle !== nombre ? calle : null, ...zonaTxt].filter(Boolean);
    return {
      id: `${p.osm_type || "n"}${p.osm_id || nombre}`,
      kind: "place",
      name: nombre,
      type: tipo,
      subtitle: [tipo, calle && calle !== nombre ? calle : null, ...zonaTxt].filter(Boolean).join(" · "),
      label: partes.join(", "),
      address: partes.join(", "),
      // Lo que cae en la zona es de la ciudad elegida (Soledad → Barranquilla).
      city: cerca ? city : (matchColombiaCity(p.city) || matchColombiaCity(p.county) || p.city || ""),
      lat, lng,
      _cerca: cerca,
      _puntos: (cerca ? 4 : 0)
        + (TRANSPORTE.has(p.osm_value) ? -3 : 0)
        + (p.osm_key === "highway" ? (pareceDireccion ? 1 : -2) : 1)
        + (tipo && p.osm_key !== "highway" ? 1 : 0),
    };
  }).filter((x) => {
    if (!x.name || !Number.isFinite(x.lat) || !Number.isFinite(x.lng)) return false;
    if (esVia && !x._cerca) return false;
    const k = `${x.name.toLowerCase()}|${x.lat.toFixed(3)}|${x.lng.toFixed(3)}`;
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });

  // Orden estable: más puntos primero; a igualdad, el orden de Photon.
  const ordenados = lista
    .map((x, i) => ({ x, i }))
    .sort((a, b) => b.x._puntos - a.x._puntos || a.i - b.i)
    .map(({ x }) => { delete x._puntos; delete x._cerca; return x; })
    .slice(0, 10);

  if (dir) {
    const punto = ubicarEnCuadra(dir, features.filter((f) => {
      const [lng, lat] = f.geometry?.coordinates || [];
      return zona.contiene(lat, lng);
    }));
    ordenados.unshift({
      id: `dir|${dir.texto}`,
      kind: "address",
      name: dir.texto,
      type: "Dirección",
      subtitle: "",
      label: `${dir.texto}, ${ciudadCorta}`,
      address: `${dir.texto}, ${ciudadCorta}`,
      city,
      lat: punto ? punto.lat : null,
      lng: punto ? punto.lng : null,
    });
  }
  const out = { results: ordenados, needsSubmit: !live && !submit };
  if (!fallo && !out.needsSubmit) cache.set(clave, out);
  return out;
}
