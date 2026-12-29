// Un evento no se publica sin decir dónde es: un lugar o dirección, o bien un
// evento virtual con su enlace. La ciudad sola no basta. Lo usan el formulario,
// Publicación y el servidor.
const hay = (v) => Boolean(String(v ?? "").trim());

/**
 * Enlace del evento virtual listo para abrir, o null si no hay o no es una
 * dirección web (nunca `javascript:` u otro esquema). SOLO para inscritos: no
 * lo mandes en ninguna respuesta pública del evento.
 */
export function enlaceVirtual(ev) {
  if (!ev?.isVirtual || !hay(ev.virtualUrl)) return null;
  const crudo = String(ev.virtualUrl).trim();
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(crudo) && !/^[^/]+\.[^/]+:\d/.test(crudo) ? crudo : `https://${crudo}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") && !/\s/.test(crudo) ? u.href : null;
  } catch { return null; }
}

export function tieneUbicacion(ev) {
  return hay(ev?.address) || hay(ev?.location) || Boolean(enlaceVirtual(ev));
}

/** Qué falta, en palabras (null si está completa). */
export function faltaUbicacion(ev) {
  if (ev?.isVirtual && hay(ev.virtualUrl) && !enlaceVirtual(ev)) return "Revisa el enlace del evento: debe ser una dirección web.";
  if (tieneUbicacion(ev)) return null;
  return ev?.isVirtual
    ? "Escribe el enlace del evento virtual o elige una ubicación."
    : "Agrega la ubicación del evento o activa Evento virtual.";
}
