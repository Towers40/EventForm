// Un evento no se publica sin decir dónde es: un lugar o dirección, o bien un
// evento virtual con su enlace. La ciudad sola no basta. Lo usan el formulario,
// Publicación y el servidor.
export function tieneUbicacion(ev) {
  const hay = (v) => Boolean(String(v ?? "").trim());
  return hay(ev?.address) || hay(ev?.location) || (Boolean(ev?.isVirtual) && hay(ev?.virtualUrl));
}

/** Qué falta, en palabras (null si está completa). */
export function faltaUbicacion(ev) {
  if (tieneUbicacion(ev)) return null;
  return ev?.isVirtual
    ? "Escribe el enlace del evento virtual o elige una ubicación."
    : "Agrega la ubicación del evento o activa Evento virtual.";
}
