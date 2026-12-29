// Evento → calendario y lugar → navegación. Lo usan la app (entrada) y los
// correos, para que los dos agreguen exactamente lo mismo.

export const lugarDe = (ev) => [ev?.location, ev?.address && ev.address !== ev.location ? ev.address : null, ev?.city]
  .filter(Boolean).filter((v, i, a) => a.findIndex((x) => String(v).includes(x) || String(x).includes(v)) === i).join(", ");

// Las horas del evento son de Colombia (UTC−5, sin horario de verano): se
// pasan a UTC para que el calendario las coloque bien en cualquier zona.
function utc(fecha, hora, masHoras = 0) {
  const f = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha || "");
  if (!f) return null;
  const h = /^(\d{1,2}):(\d{2})/.exec(hora || "");
  const d = new Date(Date.UTC(+f[1], +f[2] - 1, +f[3], (h ? +h[1] : 9) + 5 + masHoras, h ? +h[2] : 0));
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** { inicio, fin } en UTC; null si el evento no tiene fecha. */
export function rangoCalendario(ev) {
  const inicio = utc(ev.startDate || ev.date, ev.startTime);
  if (!inicio) return null;
  const fin = (ev.endTime || ev.endDate) && utc(ev.endDate || ev.startDate || ev.date, ev.endTime || ev.startTime, ev.endTime ? 0 : 2);
  return { inicio, fin: fin && fin > inicio ? fin : utc(ev.startDate || ev.date, ev.startTime, 2) };
}

export function enlaceGoogleCalendar(ev, detalle) {
  const r = rangoCalendario(ev);
  if (!r) return null;
  const q = new URLSearchParams({ action: "TEMPLATE", text: ev.title || "Evento", dates: `${r.inicio}/${r.fin}`, details: detalle, location: lugarDe(ev) });
  return `https://calendar.google.com/calendar/render?${q}`;
}

const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/\r\n?|\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Contenido del archivo .ics, con aviso dos horas antes. */
export function archivoIcs(ev, { uid, detalle, url }) {
  const r = rangoCalendario(ev);
  if (!r) return null;
  const lugar = lugarDe(ev);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Scan In//Entradas//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:${uid}@tapin`, `DTSTAMP:${utc(new Date().toISOString().slice(0, 10), "00:00", -5)}`,
    `DTSTART:${r.inicio}`, `DTEND:${r.fin}`, `SUMMARY:${esc(ev.title || "Evento")}`,
    lugar ? `LOCATION:${esc(lugar)}` : null, `DESCRIPTION:${esc(detalle)}`, `URL:${url}`,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", `DESCRIPTION:${esc(ev.title || "Evento")}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
}

/** Enlaces para ir al lugar; null si no hay ni punto ni dirección. */
export function enlacesNavegacion(ev) {
  const conPunto = ev?.lat != null && ev?.lng != null && Number.isFinite(Number(ev.lat)) && Number.isFinite(Number(ev.lng));
  const texto = ev?.location || ev?.address ? lugarDe(ev) : "";
  if (!conPunto && !texto) return null;
  const d = conPunto ? `${Number(ev.lat)},${Number(ev.lng)}` : encodeURIComponent(texto);
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${d}`,
    waze: `https://waze.com/ul?${conPunto ? "ll" : "q"}=${d}&navigate=yes`,
    apple: `https://maps.apple.com/?daddr=${d}`,
  };
}
