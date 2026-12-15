// ─── Búsqueda de lugares (selector de ubicación) ────────────────────────────
//
// El navegador ya no habla con Photon directamente: pasa por aquí. Motivos:
//   · El servidor público de Photon (komoot) no garantiza disponibilidad. En
//     dic 2026 empezó a rechazar conexiones y Safari solo decía "Load failed":
//     no se encontraba nada en ninguna ciudad.
//   · Así el proveedor no ve la IP de cada usuario y se puede cambiar de
//     proveedor sin tocar la app.
//
// Proveedores, en orden:
//   · Photon: autocompletado mientras se escribe. Si falla (caído, 5xx, 429,
//     tiempo agotado) se da por caído 3 min y no se le espera en cada tecla.
//   · Nominatim (OpenStreetMap): SOLO cuando la persona pide buscar ("Buscar"
//     o Enter, `submit=1`). Su política prohíbe el autocompletado y permite una
//     consulta por segundo: se ponen en fila y se cachean.
// Los dos responden en el mismo formato (GeoJSON como Photon) para que el
// cliente ordene, filtre por ciudad y lea direcciones igual (geocoding.js).

const PHOTON = "https://photon.komoot.io/api/";
const NOMINATIM = "https://nominatim.openstreetmap.org/search";
// Nominatim exige identificar la aplicación.
const UA = "ScanIn/1.0 (+https://event-form-navy.vercel.app)";

// ── Caché ────────────────────────────────────────────────────────────────────
const CACHE_MAX = 500;
const CACHE_MS = 24 * 60 * 60 * 1000;
const cache = new Map();
function deCache(k) {
  const v = cache.get(k);
  if (!v) return null;
  if (Date.now() - v.t > CACHE_MS) { cache.delete(k); return null; }
  return v.data;
}
function aCache(k, data) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(k, { t: Date.now(), data });
}

// ── Límite por IP (blando, por instancia): que nadie use esto de geocoder ────
const VENTANA_MS = 60 * 1000;
const MAX_POR_VENTANA = 90;
const usos = new Map();
function excede(ip) {
  const ahora = Date.now();
  const u = usos.get(ip);
  if (!u || ahora - u.desde > VENTANA_MS) {
    if (usos.size > 5000) usos.clear();
    usos.set(ip, { desde: ahora, n: 1 });
    return false;
  }
  u.n += 1;
  return u.n > MAX_POR_VENTANA;
}

// ── Photon ───────────────────────────────────────────────────────────────────
let photonCaidoHasta = 0;
const esCO = (f) => !f?.properties?.countrycode || f.properties.countrycode === "CO";

async function photon({ q, bbox, lat, lon }) {
  if (Date.now() < photonCaidoHasta) throw new Error("photon_caido");
  const params = new URLSearchParams({ q, limit: "15", location_bias_scale: "0.1", zoom: "14" });
  if (bbox) params.set("bbox", bbox);
  if (lat != null && lon != null) { params.set("lat", String(lat)); params.set("lon", String(lon)); }
  let r;
  try {
    r = await fetch(`${PHOTON}?${params}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(4000) });
  } catch (e) {
    photonCaidoHasta = Date.now() + 3 * 60 * 1000;
    throw e;
  }
  if (r.status >= 500 || r.status === 429) photonCaidoHasta = Date.now() + 3 * 60 * 1000;
  if (!r.ok) throw new Error(`photon_${r.status}`);
  const d = await r.json();
  return (Array.isArray(d?.features) ? d.features : []).filter(esCO);
}

// ── Nominatim ────────────────────────────────────────────────────────────────
let filaNominatim = Promise.resolve();
let ultimaNominatim = 0;
function turnoNominatim() {
  const turno = filaNominatim.then(async () => {
    const espera = ultimaNominatim + 1100 - Date.now();
    if (espera > 0) await new Promise((r) => setTimeout(r, espera));
    ultimaNominatim = Date.now();
  });
  filaNominatim = turno.catch(() => {});
  return turno;
}

// "Perímetro Urbano Medellín" → "Medellín"; "Bogotá ciudad" → "Bogotá".
const limpiarCiudad = (s) => String(s || "").replace(/^Perímetro Urbano\s+/i, "").replace(/\s+ciudad$/i, "").trim();
const OSM_TIPO = { node: "N", way: "W", relation: "R" };

/** Resultado de Nominatim → Feature con las propiedades de Photon. */
function comoPhoton(x) {
  const a = x.address || {};
  const barrio = [a.neighbourhood, a.quarter, a.suburb].find((v) => v && !/^UPZ/i.test(v));
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [Number(x.lon), Number(x.lat)] },
    properties: {
      osm_type: OSM_TIPO[x.osm_type] || x.osm_type,
      osm_id: x.osm_id,
      osm_key: x.category,
      osm_value: x.type,
      name: x.name || undefined,
      street: a.road || a.pedestrian || a.footway || undefined,
      housenumber: a.house_number || undefined,
      district: barrio || undefined,
      city: limpiarCiudad(a.city || a.town || a.village || a.municipality) || undefined,
      county: limpiarCiudad(a.county) || undefined,
      state: a.state || undefined,
      countrycode: String(a.country_code || "").toUpperCase() || undefined,
    },
  };
}

async function nominatim({ q, bbox }) {
  await turnoNominatim();
  const params = new URLSearchParams({
    q, format: "jsonv2", addressdetails: "1", limit: "15", countrycodes: "co", "accept-language": "es",
  });
  if (bbox) {
    const [minLon, minLat, maxLon, maxLat] = bbox.split(",");
    params.set("viewbox", `${minLon},${maxLat},${maxLon},${minLat}`);
    params.set("bounded", "1");
  }
  const r = await fetch(`${NOMINATIM}?${params}`, {
    headers: { "User-Agent": UA, "Accept-Language": "es" },
    signal: AbortSignal.timeout(7000),
  });
  if (!r.ok) throw new Error(`nominatim_${r.status}`);
  const d = await r.json();
  return (Array.isArray(d) ? d : []).map(comoPhoton).filter(esCO);
}

// ── Ruta ─────────────────────────────────────────────────────────────────────
const num = (v) => (v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
function bboxValido(v) {
  const p = String(v || "").split(",").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isFinite(n))) return null;
  const [minLon, minLat, maxLon, maxLat] = p;
  if (minLon >= maxLon || minLat >= maxLat || Math.abs(minLon) > 180 || Math.abs(maxLat) > 90) return null;
  return p.map((n) => n.toFixed(3)).join(",");
}

/**
 * GET /api/places?q=&bbox=minLon,minLat,maxLon,maxLat&lat=&lon=&submit=1
 * → { features, source: "photon" | "nominatim" | "none", live }
 * `live: false` = el autocompletado no está disponible: el cliente ofrece
 * "Buscar" y repite con submit=1.
 */
export function registerPlacesRoutes(app) {
  app.get("/api/places", async (req, res) => {
    const q = String(req.query.q || "").replace(/\s+/g, " ").trim().slice(0, 120);
    const bbox = bboxValido(req.query.bbox);
    const lat = num(req.query.lat);
    const lon = num(req.query.lon);
    const submit = req.query.submit === "1";
    if (q.length < 2) return res.json({ features: [], source: "none", live: true });

    const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || req.ip || "").split(",")[0].trim();
    if (excede(ip)) {
      return res.status(429).json({ message: "Demasiadas búsquedas seguidas. Espera unos segundos." });
    }

    const clave = `${bbox}|${lat}|${lon}|${q.toLowerCase()}`;
    const enCache = deCache(`p|${clave}`) || (submit ? deCache(`n|${clave}`) : null);
    if (enCache) {
      res.set("Cache-Control", "public, max-age=600, s-maxage=86400");
      return res.json(enCache);
    }

    try {
      const out = { features: await photon({ q, bbox, lat, lon }), source: "photon", live: true };
      aCache(`p|${clave}`, out);
      res.set("Cache-Control", "public, max-age=600, s-maxage=86400");
      return res.json(out);
    } catch { /* Photon no está: sigue abajo */ }

    res.set("Cache-Control", "no-store");
    if (!submit) return res.json({ features: [], source: "none", live: false });
    try {
      const out = { features: await nominatim({ q, bbox }), source: "nominatim", live: false };
      aCache(`n|${clave}`, out);
      return res.json(out);
    } catch (e) {
      console.error("[places] nominatim:", e?.message || e);
      return res.status(503).json({
        message: "El buscador de mapas no responde ahora. Usa la dirección escrita o inténtalo en un momento.",
      });
    }
  });
}
