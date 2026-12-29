// Estilo del mapa del evento: la paleta del modo oscuro de Mapas de Apple
// (tierra grafito, parques verde bosque, agua azul noche, vías principales
// doradas y sitios con un punto del color de su tipo) sobre las teselas
// vectoriales de OpenFreeMap (datos de OpenStreetMap, sin clave ni cuenta).
const C = {
  tierra: "#26282c", manzana: "#2b2d32", edificio: "#34373d", edificioBorde: "#3d4046",
  parque: "#23402f", bosque: "#20392b", cancha: "#2a4c38", arena: "#3a3730",
  salud: "#3b2c30", estudio: "#35322c", pista: "#383b42",
  agua: "#16405f", aguaTexto: "#7fb8dc",
  calle: "#43474f", calleBorde: "#1f2124", avenida: "#555a64", principal: "#7d6c42", autopista: "#a08643",
  sendero: "#4a4e56", tren: "#5a5e68",
  texto: "#c9ccd3", textoSuave: "#a3a7b0", halo: "#1d1f22", barrio: "#8f939c",
};

/** Punto de color de cada tipo de sitio (los mismos tonos que usa Apple). */
export const PUNTOS = {
  comida: "#ff9f38", compras: "#f2bd3c", verde: "#4cc266", hotel: "#a78bfa",
  salud: "#ff6b6b", estudio: "#b98a5e", viaje: "#4a9dff", ocio: "#ff6fb5",
};
// Sin paraderos de bus: en Bogotá hay uno por cuadra y tapaban lo demás.
const TIPOS = {
  comida: ["restaurant", "fast_food", "cafe", "bar", "beer", "ice_cream", "bakery"],
  compras: ["shop", "grocery", "clothing_store", "alcohol_shop"],
  verde: ["park", "garden", "zoo", "golf"],
  hotel: ["lodging"],
  salud: ["hospital", "pharmacy", "doctors", "dentist"],
  estudio: ["school", "college", "library"],
  viaje: ["railway", "airport", "ferry_terminal"],
  ocio: ["attraction", "museum", "theatre", "cinema", "stadium", "music", "art_gallery", "castle"],
};
const porTipo = (f) => ["match", ["get", "class"], ...Object.keys(TIPOS).flatMap((t) => [TIPOS[t], f(t)]), f(null)];

const nombre = ["coalesce", ["get", "name:latin"], ["get", "name"]];
const es = (...clases) => ["match", ["get", "class"], clases, true, false];
const ancho = (...paradas) => ["interpolate", ["exponential", 1.5], ["zoom"], ...paradas];
const relleno = (id, capa, color, filter, extra) => ({
  id, type: "fill", source: "m", "source-layer": capa, ...(filter ? { filter } : null), paint: { "fill-color": color, ...extra },
});
const via = (id, color, w, filter, extra) => ({
  id, type: "line", source: "m", "source-layer": "transportation", filter,
  layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": color, "line-width": w, ...extra },
});

const MENORES = es("minor", "service", "street", "street_limited");
const MEDIAS = es("secondary", "tertiary");
const GRANDES = es("primary", "trunk");
const AUTOPISTA = es("motorway");

export const ESTILO_MAPA = {
  version: 8,
  sources: { m: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  layers: [
    { id: "tierra", type: "background", paint: { "background-color": C.tierra } },
    relleno("manzana", "landuse", C.manzana, es("residential", "commercial", "retail", "industrial")),
    relleno("salud", "landuse", C.salud, es("hospital")),
    relleno("estudio", "landuse", C.estudio, es("school", "university", "college")),
    relleno("bosque", "landcover", C.bosque, es("wood")),
    relleno("hierba", "landcover", C.parque, es("grass", "wetland")),
    relleno("arena", "landcover", C.arena, es("sand")),
    relleno("parque", "park", C.parque),
    relleno("cancha", "landuse", C.cancha, es("pitch", "track", "stadium", "cemetery")),
    relleno("pista", "aeroway", C.pista, ["==", ["geometry-type"], "Polygon"]),
    { id: "rio", type: "line", source: "m", "source-layer": "waterway", paint: { "line-color": C.agua, "line-width": ancho(12, 1, 18, 6) } },
    relleno("agua", "water", C.agua),
    relleno("edificio", "building", C.edificio, null, { "fill-outline-color": C.edificioBorde }),

    via("sendero", C.sendero, ancho(14, 0.6, 18, 3), es("path", "pedestrian"), { "line-dasharray": [2, 1.5] }),
    via("tren", C.tren, ancho(12, 0.8, 18, 3), es("rail", "transit")),
    // Primero todos los bordes y luego los rellenos: los cruces quedan limpios.
    via("menor-b", C.calleBorde, ancho(13, 1.6, 15, 6, 18, 24), MENORES),
    via("media-b", C.calleBorde, ancho(11, 1.6, 15, 10, 18, 32), MEDIAS),
    via("grande-b", C.calleBorde, ancho(10, 2, 15, 12, 18, 38), GRANDES),
    via("autopista-b", C.calleBorde, ancho(9, 2.4, 15, 13, 18, 40), AUTOPISTA),
    via("menor", C.calle, ancho(13, 0.8, 15, 4.4, 18, 21), MENORES),
    via("media", C.avenida, ancho(11, 1, 15, 8, 18, 29), MEDIAS),
    via("grande", C.principal, ancho(10, 1.2, 15, 9.5, 18, 34), GRANDES),
    via("autopista", C.autopista, ancho(9, 1.6, 15, 10.5, 18, 36), AUTOPISTA),

    {
      id: "calles", type: "symbol", source: "m", "source-layer": "transportation_name", minzoom: 13,
      layout: {
        "symbol-placement": "line", "text-field": nombre, "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 13, 10, 17, 13], "symbol-spacing": 260,
      },
      paint: { "text-color": C.texto, "text-halo-color": C.halo, "text-halo-width": 1.3 },
    },
    {
      id: "agua-nombre", type: "symbol", source: "m", "source-layer": "water_name",
      layout: { "text-field": nombre, "text-font": ["Noto Sans Italic"], "text-size": 11.5, "text-max-width": 7 },
      paint: { "text-color": C.aguaTexto, "text-halo-color": C.agua, "text-halo-width": 1 },
    },
    {
      id: "sitios", type: "symbol", source: "m", "source-layer": "poi", minzoom: 14.5,
      filter: ["all", ["<=", ["get", "rank"], 25], es(...Object.values(TIPOS).flat())],
      layout: {
        "icon-image": porTipo((t) => `punto-${t || "ocio"}`), "icon-size": 1,
        "text-field": nombre, "text-font": ["Noto Sans Bold"], "text-size": 10.5, "text-max-width": 8,
        "text-anchor": "top", "text-offset": [0, 0.75], "text-optional": true, "icon-padding": 8,
        "symbol-sort-key": ["get", "rank"],
      },
      paint: { "text-color": porTipo((t) => PUNTOS[t] || C.textoSuave), "text-halo-color": C.halo, "text-halo-width": 1.3 },
    },
    {
      id: "barrios", type: "symbol", source: "m", "source-layer": "place",
      filter: es("suburb", "quarter", "neighbourhood", "town", "village", "city"),
      layout: {
        "text-field": nombre, "text-font": ["Noto Sans Bold"], "text-max-width": 8, "text-letter-spacing": 0.02,
        "text-size": ["match", ["get", "class"], ["city", "town"], 15, 12],
      },
      paint: { "text-color": C.barrio, "text-halo-color": C.halo, "text-halo-width": 1.4 },
    },
  ],
};
