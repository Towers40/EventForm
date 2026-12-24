/** Principales ciudades de Colombia para acotar búsqueda de direcciones. */
export const COLOMBIA_CITIES = [
  "Bogotá D.C.",
  "Medellín",
  "Cali",
  "Barranquilla",
  "Cartagena",
  "Bucaramanga",
  "Pereira",
  "Manizales",
  "Santa Marta",
  "Ibagué",
  "Pasto",
  "Cúcuta",
  "Villavicencio",
  "Armenia",
  "Montería",
  "Neiva",
  "Sincelejo",
  "Popayán",
  "Valledupar",
  "Tunja",
  "Riohacha",
  "Florencia",
  "Yopal",
  "Quibdó",
  "San Andrés",
];

/**
 * Metadatos por ciudad: nombre para APIs, bbox (minLon,minLat,maxLon,maxLat).
 */
export const CITY_GEO = {
  "Bogotá D.C.": { search: "Bogota", bbox: "-74.25,4.45,-73.95,4.85" },
  Medellín: { search: "Medellin", bbox: "-75.72,6.05,-75.48,6.35" },
  Cali: { search: "Cali", bbox: "-76.58,3.35,-76.42,3.48" },
  Barranquilla: { search: "Barranquilla", bbox: "-74.85,10.95,-74.74,11.05" },
  Cartagena: { search: "Cartagena", bbox: "-75.58,10.35,-75.48,10.48" },
  Bucaramanga: { search: "Bucaramanga", bbox: "-73.15,7.08,-73.08,7.15" },
  Pereira: { search: "Pereira", bbox: "-75.72,4.78,-75.64,4.84" },
  Manizales: { search: "Manizales", bbox: "-75.55,5.04,-75.48,5.10" },
  "Santa Marta": { search: "Santa Marta", bbox: "-74.25,11.20,-74.18,11.28" },
  Ibagué: { search: "Ibague", bbox: "-75.25,4.40,-75.18,4.46" },
  Pasto: { search: "Pasto", bbox: "-77.32,1.18,-77.24,1.25" },
  Cúcuta: { search: "Cucuta", bbox: "-72.55,7.85,-72.45,7.95" },
  Villavicencio: { search: "Villavicencio", bbox: "-73.68,4.12,-73.60,4.18" },
  Armenia: { search: "Armenia", bbox: "-75.72,4.52,-75.65,4.56" },
  Montería: { search: "Monteria", bbox: "-75.92,8.72,-75.85,8.78" },
  Neiva: { search: "Neiva", bbox: "-75.32,2.90,-75.25,2.96" },
  Sincelejo: { search: "Sincelejo", bbox: "-75.42,9.28,-75.35,9.34" },
  Popayán: { search: "Popayan", bbox: "-76.65,2.42,-76.58,2.48" },
  Valledupar: { search: "Valledupar", bbox: "-73.28,10.45,-73.22,10.50" },
  Tunja: { search: "Tunja", bbox: "-73.40,5.52,-73.34,5.56" },
  Riohacha: { search: "Riohacha", bbox: "-72.95,11.52,-72.88,11.57" },
  Florencia: { search: "Florencia", bbox: "-75.65,1.59,-75.58,1.64" },
  Yopal: { search: "Yopal", bbox: "-72.42,5.33,-72.35,5.37" },
  Quibdó: { search: "Quibdo", bbox: "-76.68,5.68,-76.62,5.72" },
  "San Andrés": { search: "San Andres", bbox: "-81.75,12.55,-81.68,12.62" },
};

/**
 * Lugares de referencia por ciudad: atajos en el buscador de ubicación. Al
 * tocar uno queda puesto directamente, sin buscar ni preguntar nada más, así
 * que llevan su punto: [nombre, lat, lng], comprobado contra OpenStreetMap (dic
 * 2026). Sin coordenadas = OSM no tiene ese sitio: se guarda sin punto en el
 * mapa y "Cómo llegar" lo busca por texto (no inventar uno aproximado).
 */
export const CITY_LANDMARKS = {
  "Bogotá D.C.": [
    ["Movistar Arena", 4.6493, -74.0773],
    ["Parque Simón Bolívar", 4.6587, -74.0941],
    ["Teatro Colón", 4.5967, -74.0744],
    ["Teatro Mayor Julio Mario Santo Domingo", 4.7569, -74.0631],
    ["Corferias", 4.6305, -74.0887],
    ["Parque de la 93", 4.6768, -74.0483],
    ["Zona T"],
    ["Usaquén", 4.6952, -74.0309],
    ["Plaza de Bolívar", 4.5982, -74.0760],
    ["Museo del Oro", 4.6018, -74.0719],
    ["Estadio El Campín", 4.6459, -74.0776],
    ["Parque El Virrey", 4.6743, -74.0568],
    ["Centro Comercial Andino", 4.6669, -74.0531],
    ["Ágora Bogotá", 4.6296, -74.0931],
    ["Universidad de los Andes", 4.6014, -74.0649],
  ],
  Medellín: [
    ["Estadio Atanasio Girardot", 6.2568, -75.5901],
    ["Parque Explora", 6.2706, -75.5656],
    ["Jardín Botánico de Medellín", 6.2705, -75.5635],
    ["Pueblito Paisa", 6.2362, -75.5803],
    ["Museo de Antioquia", 6.2524, -75.5691],
    ["Teatro Metropolitano", 6.2432, -75.5775],
    ["Centro Comercial Santafé", 6.1964, -75.5739],
    ["Parque de los Deseos", 6.2682, -75.5662],
    ["Plaza Botero", 6.2518, -75.5686],
    ["Universidad EAFIT", 6.2002, -75.5785],
  ],
  Cali: [
    ["Estadio Pascual Guerrero", 3.4299, -76.5411],
    ["Teatro Municipal", 3.4492, -76.5358],
    ["Parque del Perro", 3.4360, -76.5455],
    ["Cristo Rey", 3.4359, -76.5648],
    ["Zoológico de Cali", 3.4485, -76.5592],
    ["Centro Comercial Chipichape", 3.4765, -76.5282],
    ["Granada", 3.4593, -76.5336],
    ["Teatro Jorge Isaacs", 3.4532, -76.5322],
    ["Universidad Icesi", 3.3409, -76.5292],
  ],
  Barranquilla: [
    ["Estadio Metropolitano Roberto Meléndez", 10.9270, -74.8005],
    ["Gran Malecón", 11.0225, -74.7952],
    ["Museo del Caribe", 10.9863, -74.7784],
    ["Parque Washington", 11.0055, -74.8110],
    ["Teatro Amira de la Rosa", 10.9935, -74.7896],
    ["Universidad del Norte", 11.0191, -74.8508],
  ],
  Cartagena: [
    ["Centro de Convenciones Cartagena de Indias", 10.4206, -75.5492],
    ["Castillo de San Felipe de Barajas", 10.4227, -75.5394],
    ["Getsemaní", 10.4208, -75.5467],
    ["Bocagrande", 10.4041, -75.5534],
    ["Plaza de la Trinidad", 10.4206, -75.5454],
    ["Teatro Adolfo Mejía", 10.4267, -75.5510],
  ],
  Bucaramanga: [
    ["Parque San Pío", 7.1186, -73.1102],
    ["Cenfer", 7.0821, -73.1543],
    ["Parque de los Niños", 7.1252, -73.1191],
    ["Centro Comercial Cacique", 7.0993, -73.1073],
    ["Parque García Rovira", 7.1169, -73.1301],
  ],
  Pereira: [
    ["Expofuturo", 4.8060, -75.7562],
    ["Centro Comercial Unicentro", 4.8093, -75.7413],
    ["Estadio Hernán Ramírez Villegas", 4.8046, -75.7522],
  ],
  Manizales: [
    ["Catedral Basílica de Manizales", 5.0674, -75.5173],
    ["Teatro Los Fundadores", 5.0684, -75.5104],
    ["Expoferias", 5.0414, -75.4754],
    ["Recinto del Pensamiento", 5.0405, -75.4458],
    ["Estadio Palogrande", 5.0570, -75.4901],
  ],
  "Santa Marta": [
    ["Parque de los Novios", 11.2422, -74.2133],
    ["Marina Santa Marta", 11.2420, -74.2177],
    ["Quinta de San Pedro Alejandrino", 11.2281, -74.1777],
    ["Estadio Sierra Nevada", 11.1906, -74.1992],
  ],
};

/** Centro aproximado de una ciudad (punto medio de su bbox). */
export function getCityCenter(city) {
  const [a, b, c, d] = getCityGeo(city || "Bogotá D.C.").bbox.split(",").map(Number);
  return { lat: (b + d) / 2, lon: (a + c) / 2 };
}

// Áreas metropolitanas grandes: la zona llega a los municipios pegados
// (Soacha/Chía, Bello/Envigado/Itagüí, Jamundí/Yumbo, Soledad/Puerto Colombia).
const RADIO_ZONA = { "Bogotá D.C.": 0.25, Medellín: 0.2, Cali: 0.25, Barranquilla: 0.2, Cartagena: 0.2 };

/**
 * Zona de búsqueda de una ciudad: su centro ± un radio en grados (~16 km;
 * ~28 km en las áreas metropolitanas). `bbox` va en el formato de Photon
 * (minLon,minLat,maxLon,maxLat).
 */
export function getCityZone(city) {
  const { lat, lon } = getCityCenter(city);
  const r = RADIO_ZONA[city] ?? 0.15;
  const minLat = lat - r, maxLat = lat + r, minLon = lon - r, maxLon = lon + r;
  return {
    lat, lon,
    bbox: [minLon, minLat, maxLon, maxLat].map((n) => n.toFixed(3)).join(","),
    contiene: (la, lo) => la >= minLat && la <= maxLat && lo >= minLon && lo <= maxLon,
  };
}

const sinTildes = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

// Nombres oficiales con los que OSM/Photon devuelven algunas ciudades.
const ALIAS_CIUDAD = {
  "santiago de cali": "Cali", "cartagena de indias": "Cartagena", "san jose de cucuta": "Cúcuta",
  "san juan de pasto": "Pasto", "san andres isla": "San Andrés", "distrito turistico de santa marta": "Santa Marta",
};

/**
 * Nombre de ciudad de un resultado ("Santiago de Cali", "Bogotá") → el de la
 * lista ("Cali", "Bogotá D.C."). Coincidencia exacta o alias: antes bastaba
 * con que lo contuviera, y "San Andrés de Cuerquia" (Antioquia) salía como
 * San Andrés.
 */
export function matchColombiaCity(name) {
  const n = sinTildes(name);
  if (!n) return null;
  if (n.startsWith("bogota")) return "Bogotá D.C.";
  if (ALIAS_CIUDAD[n]) return ALIAS_CIUDAD[n];
  return COLOMBIA_CITIES.find((c) => sinTildes(c.replace(/D\.C\./, "")) === n) || null;
}

export function getCityGeo(city) {
  return CITY_GEO[city] || { search: city.replace(/D\.C\./gi, "").trim(), bbox: "-81.8,-4.2,-66.9,13.5" };
}

export function formatEventType(event) {
  if (!event) return "";
  if (event.eventType === EVENT_TYPE_OTHER) {
    return event.eventTypeCustom?.trim() || "Otro";
  }
  return event.eventType || event.desc || "";
}

export const EVENT_TYPE_OTHER = "__OTRO__";

export const EVENT_TYPE_PRESETS = [
  "Corporativo / Workshop",
  "Social / Fiesta Privada",
  "Concierto / Evento Masivo",
  "Deporte",
  "Comida & Bebida",
  "Bienestar",
];
