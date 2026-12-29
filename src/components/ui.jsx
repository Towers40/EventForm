// Piezas de interfaz compartidas, para que el mismo elemento se vea igual en
// todas las pantallas. Antes cada página resolvía a su manera los botones de
// acción y el marco de las imágenes, y el resultado era desigual.


import { COVER_RADIUS, COVER_PAD } from "../lib/ui-tokens.js";
import { coverImgStyle } from "../lib/images.js";
import { useFondoBorroso } from "../lib/fondoBorroso.js";

// ── Botón de solo icono ─────────────────────────────────────────────────────
// Los botones de navegación (volver, inicio, nuevo, compartir) van sin texto en
// toda la app. El significado se transmite con `title` y `aria-label`, que es
// lo que además leen los lectores de pantalla.
export function IconButton({
  onClick, href, title, children,
  size = 40, tone = "glass", style, ...rest
}) {
  const tonos = {
    glass:  { background: "rgba(0,0,0,0.5)",            border: "1px solid rgba(255,255,255,0.2)",  color: "#fff" },
    soft:   { background: "rgba(255,255,255,0.12)",     border: "1px solid rgba(255,255,255,0.14)", color: "#a7f3d0" },
    accent: { background: "rgba(52,211,153,0.22)",     border: "1px solid rgba(52,211,153,0.45)", color: "#ffffff" },
    green:  { background: "rgba(52,211,153,0.16)",       border: "1px solid rgba(52,211,153,0.4)",    color: "#6ee7b7" },
  };
  const base = {
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    width: size, height: size, flexShrink: 0, padding: 0,
    borderRadius: "50%", cursor: "pointer", textDecoration: "none",
    backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
    ...tonos[tone], ...style,
  };
  const Comp = href ? "a" : "button";
  return (
    <Comp
      {...(href ? { href } : { type: "button", onClick })}
      title={title} aria-label={title}
      className="ef-hover-fill" style={base} {...rest}
    >
      {children}
    </Comp>
  );
}

// ── Iconos de navegación ────────────────────────────────────────────────────
const svg = (d, extra) => (
  <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">{d}{extra}</svg>
);
export const IcoBack   = () => svg(<path d="M19 12H5M12 19l-7-7 7-7" />);
export const IcoHome   = () => svg(<><path d="M3 9.5 12 3l9 6.5" /><path d="M5 10v10h14V10" /><path d="M9 20v-6h6v6" /></>);
export const IcoPlus   = () => svg(<><path d="M12 5v14" /><path d="M5 12h14" /></>);
// Compartir = flecha hacia arriba saliendo de una bandeja curva, en toda la
// app (antes era un avión de papel). Quien dibuje su propio <svg> usa
// SHARE_PATHS para que el gesto sea idéntico en todas partes.
// Bandeja ancha y baja con esquinas suaves; la flecha no llega a tocarla.
export const SHARE_PATHS = (
  <><path d="M12 3.5v10" /><path d="m7.5 8 4.5-4.5L16.5 8" /><path d="M4 14v3a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-3" /></>
);
export const IcoShare  = () => svg(SHARE_PATHS);
export const IcoMail   = () => svg(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>);
export const IcoRoute  = () => svg(<><path d="m3 11 19-8-8 19-2-9-9-2z" /></>);
// ── Iconos de estado ────────────────────────────────────────────────────────
// En la app NO hay emojis (cambian según el teléfono y se ven de juguete): todo
// símbolo es un dibujo de trazo, que hereda el color del texto (currentColor).
// `Glyph` los alinea con la línea de texto cuando van dentro de una frase.
const trazo = (d, { size = 18, stroke = 2, style } = {}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
       style={{ display: "inline-block", flexShrink: 0, ...style }}>{d}</svg>
);
export const IcoSearch    = (p) => trazo(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></>, p);
export const IcoAlert     = (p) => trazo(<><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4" /><path d="M12 17h.01" /></>, p);
export const IcoHourglass = (p) => trazo(<><path d="M5 22h14" /><path d="M5 2h14" /><path d="M17 22v-4.2a2 2 0 0 0-.6-1.4L12 12l-4.4 4.4a2 2 0 0 0-.6 1.4V22" /><path d="M7 2v4.2a2 2 0 0 0 .6 1.4L12 12l4.4-4.4a2 2 0 0 0 .6-1.4V2" /></>, p);
export const IcoCheck     = (p) => trazo(<path d="M20 6 9 17l-5-5" />, p);
export const IcoX         = (p) => trazo(<><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>, p);
export const IcoShield    = (p) => trazo(<><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3z" /><path d="m9 12 2.2 2.2L15.5 10" /></>, p);
export const IcoCheckCircle = (p) => trazo(<><circle cx="12" cy="12" r="10" /><path d="m8 12.5 2.8 2.8L16 9.8" /></>, p);
export const IcoMailbox   = (p) => trazo(<><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m3.5 7.5 8.5 6 8.5-6" /></>, p);
export const IcoMove      = (p) => trazo(<><path d="m5 9-3 3 3 3" /><path d="m9 5 3-3 3 3" /><path d="m15 19-3 3-3-3" /><path d="m19 9 3 3-3 3" /><path d="M2 12h20" /><path d="M12 2v20" /></>, p);
export const IcoParty     = (p) => trazo(<><path d="M5.8 11.3 2 22l10.7-3.8" /><path d="M4 3h.01" /><path d="M22 8h.01" /><path d="M15 2h.01" /><path d="M22 20h.01" /><path d="m22 2-2.2.8a2.9 2.9 0 0 0-2 3.1c.1.9-.6 1.6-1.4 1.6H16c-.9 0-1.6.6-1.8 1.4L14 10" /><path d="m22 13-.8-.3c-.9-.3-1.8.2-2 1.1-.1.7-.7 1.2-1.4 1.2H17" /><path d="m11 2 .3.8c.3.9-.2 1.8-1.1 2-.7.1-1.2.7-1.2 1.4V7" /><path d="M11 13c1.9 1.9 2.8 4.2 2 5-.8.8-3.1-.1-5-2-1.9-1.9-2.8-4.2-2-5 .8-.8 3.1.1 5 2z" /></>, p);

// ── Menú desplegable en la página ───────────────────────────────────────────
// Los menús se abren EN la página (empujan el contenido), sin ventana ni fondo.
// Una fila = icono en baldosa + título + línea opcional. `role` "option" para
// listas de elección (con `active`) y "menuitem" para menús de acciones.
// `tone="danger"` tiñe de rojo la acción destructiva.
export function MenuFila({ icon, label, desc, active, onClick, role = "option", tone }) {
  const peligro = tone === "danger";
  return (
    <button type="button" role={role} {...(role === "option" ? { "aria-selected": Boolean(active) } : {})} onClick={onClick} className="ef-hover-fill"
      style={{ width: "100%", display: "flex", alignItems: "center", gap: 14, textAlign: "left", padding: "10px 12px", border: "none", borderRadius: 14, background: active ? "rgba(255,255,255,0.1)" : "transparent", color: peligro ? "#fca5a5" : "#fff", cursor: "pointer" }}>
      <span style={{ width: 40, height: 40, borderRadius: 12, background: peligro ? "rgba(220,38,38,0.16)" : "var(--tf-surface-2)", display: "grid", placeItems: "center", flexShrink: 0 }}>{icon}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 15.5, fontWeight: 500, letterSpacing: "-0.01em" }}>{label}</span>
        {desc && <span style={{ display: "block", fontSize: 13, color: "var(--tf-muted)", marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{desc}</span>}
      </span>
      {active && <IcoCheck size={18} stroke={2.4} />}
    </button>
  );
}
export function Chevron({ open }) {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      style={{ flexShrink: 0, color: "var(--tf-muted)", transition: "transform .18s", transform: open ? "rotate(180deg)" : "none" }}><path d="m6 9 6 6 6-6" /></svg>
  );
}

/** Icono en línea con el texto (avisos, estados): mismo alto que la letra. */
export function Glyph({ icon: Icon, size = "1.05em", stroke = 2.2, gap = "0.4em", style }) {
  return <Icon size={size} stroke={stroke} style={{ verticalAlign: "-0.16em", marginRight: gap, ...style }} />;
}

export const IcoQr     = () => svg(<><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3M21 21v.01M21 14v.01M14 21v.01" /></>);
// ── Iconos de fila (fecha, lugar) ───────────────────────────────────────────
// Comparten tamaño y grosor de trazo para que las filas de datos se vean
// iguales en Descubrir, Mis eventos y el detalle del evento. Antes unas
// pantallas usaban SVG y otras emoji (📅 📍), que además cambian de aspecto
// según el sistema operativo.
export const ROW_ICON = 13;   // tamaño del dibujo
export const ROW_BOX  = 16;   // caja que lo contiene, para alinear el texto

export const IcoPin = ({ size = ROW_ICON }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
  </svg>
);

export const IcoCalendar = ({ size = ROW_ICON }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M8 3v4M16 3v4M3 10h18" />
  </svg>
);

export const IcoVideo = ({ size = ROW_ICON }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <path d="m22 8-6 4 6 4V8z" /><rect x="2" y="6" width="14" height="12" rx="2" />
  </svg>
);

/** Fila "icono + texto" con la caja y la alineación del sistema. */
export function DataRow({ icon, children, color = "rgba(229,238,255,0.64)", size = 12, style }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0, ...style }}>
      <span style={{ flexShrink: 0, width: ROW_BOX, height: ROW_BOX, display: "inline-flex", alignItems: "center", justifyContent: "center", color }}>
        {icon}
      </span>
      <span style={{ fontSize: size, lineHeight: 1.3, color, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {children}
      </span>
    </div>
  );
}

// ── Tinte del evento ────────────────────────────────────────────────────────
// Manchas muy abiertas del color que domina la portada, fijas sobre el fondo
// global de la app. La usan la página del evento, la inscripción y la entrada:
// las tres son el mismo evento y tienen que sentirse igual.
// Si el organizador eligió "Fondo borroso" (`ev.themeBlur`), en lugar de las
// manchas va su portada desenfocada; mientras carga, o si falla, el tinte.
export function EventTintLayer({ tinte, ev }) {
  const borroso = useFondoBorroso(ev?.themeBlur ? ev.headerImage : null);
  if (borroso) return (
    <div aria-hidden="true" className="ev-borroso" style={{
      backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.08), rgba(0,0,0,0.38)), url("${borroso}")`,
      backgroundPosition: `${ev.imagePos?.x ?? 50}% ${ev.imagePos?.y ?? 50}%`,
    }} />
  );
  if (!tinte) return null;
  return (
    <div aria-hidden="true" style={{
      position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none",
      background: tinte.glow,
    }} />
  );
}

// ── Quién va ────────────────────────────────────────────────────────────────
// Fila de caras superpuestas + "+N" con el resto. Responde de un vistazo a la
// única pregunta que decide si vas a un evento: ¿quién más va y cuántos son?
//
// `gente` es el TOTAL de inscritos y `personas` las pocas que llegan con
// nombre o foto; el círculo del final cubre la diferencia. Si no llega nadie
// pero el contador es mayor que cero (evento con inscritos sin cuenta), se
// pinta igualmente el círculo con el número: el dato importante es cuántos son.
export function AttendeeStack({
  personas = [], gente = 0, size = 22, max = 4, texto = true, style,
}) {
  const total    = Math.max(Number(gente) || 0, personas.length);
  if (total <= 0) return null;
  const visibles = personas.slice(0, max);
  const resto    = total - visibles.length;
  const fuente   = Math.max(8.5, size * 0.42);
  const circulo  = {
    // Ancho, alto y mínimos fijos + aspectRatio: siempre un círculo, nunca un
    // óvalo (un flex estrecho aplastaba las fotos y el "+N").
    width: size, height: size, minWidth: size, minHeight: size, aspectRatio: "1 / 1", padding: 0,
    borderRadius: "50%", flexShrink: 0, overflow: "hidden",
    // El borde del color del fondo es lo que separa una cara de la siguiente
    // cuando se solapan; sin él se ven como una mancha.
    border: "1.5px solid rgba(0,0,0,0.85)",
    marginLeft: -size * 0.3,
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: fuente, fontWeight: 700, lineHeight: 1, boxSizing: "border-box",
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0, ...style }}>
      <div style={{ display: "flex", alignItems: "center", paddingLeft: size * 0.3 }}>
        {visibles.map((p, i) => (
          p.avatar ? (
            <img
              key={i} src={p.avatar} alt="" title={p.name || undefined}
              loading="lazy" decoding="async" width={size} height={size}
              style={{ ...circulo, objectFit: "cover", background: "rgba(52,211,153,0.25)" }}
            />
          ) : (
            <span key={i} title={p.name || undefined}
              style={{ ...circulo, background: "rgba(52,211,153,0.3)", color: "#dbe9fa" }}>
              {(p.initial || p.name?.[0] || "?").toUpperCase()}
            </span>
          )
        ))}
        {resto > 0 && (
          // Del quinto en adelante: círculo neutro con "+N" dentro. La letra
          // encoge con las cifras para que el número completo quepa.
          <span title={`${resto} más`} style={{ ...circulo, background: "#3a3b40", color: "#ffffff", fontWeight: 600, letterSpacing: "-0.03em",
            fontSize: size * (String(resto).length >= 4 ? 0.26 : String(resto).length === 3 ? 0.3 : String(resto).length === 2 ? 0.36 : 0.42) }}>
            +{resto > 9999 ? "9999" : resto}
          </span>
        )}
      </div>
      {texto && (
        <span style={{ fontSize: 11.5, color: "rgba(229,238,255,0.5)", whiteSpace: "nowrap" }}>
          {total === 1 ? "1 registrado" : `${total} registrados`}
        </span>
      )}
    </div>
  );
}

// ── Marco estándar de imagen de evento ──────────────────────────────────────
// Cuadrada, esquinas suavizadas y con margen a los lados: nunca pegada al
// borde de la pantalla. Es el mismo marco en la página del evento, en la
// entrada y al crear, para que no haya tres tratamientos distintos.
export function EventCover({ src, alt, ratio = "1 / 1", radius = COVER_RADIUS, pad = COVER_PAD, children, style, pos, zoom }) {
  return (
    <div style={{ padding: `0 ${pad}px`, boxSizing: "border-box", ...style }}>
      <div style={{
        position: "relative", width: "100%", aspectRatio: ratio,
        borderRadius: radius, overflow: "hidden",
        background: "linear-gradient(135deg,#1b1d21,#101113)",
        boxShadow: "0 8px 28px rgba(0,0,0,0.35)",
      }}>
        {src
          // Con el encuadre (posición + zoom) que eligió el organizador.
          ? <img src={src} alt={alt || ""} style={coverImgStyle(pos, zoom)} />
          : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(229,238,255,0.5)" }}><IcoParty size={54} stroke={1.5} /></div>}
        {children}
      </div>
    </div>
  );
}

/** Avisito flotante de "enlace copiado". */
export function CopiedToast({ visible, texto = "Enlace copiado" }) {
  if (!visible) return null;
  return (
    <div style={{
      position: "fixed", bottom: "calc(96px + env(safe-area-inset-bottom, 0px))", left: "50%", transform: "translateX(-50%)",
      zIndex: 400, background: "var(--tf-sheet)", color: "#6ee7b7",
      border: "1px solid rgba(52,211,153,0.4)", borderRadius: 100,
      padding: "10px 18px", fontSize: 13.5, fontWeight: 700,
      boxShadow: "0 8px 28px rgba(0,0,0,0.5)", pointerEvents: "none",
    }}>
      ✓ {texto}
    </div>
  );
}

// ── Cómo llegar ─────────────────────────────────────────────────────────────
/**
 * Hoja para elegir app de navegación. Se ofrecen las que tienen sentido en la
 * plataforma: Waze y Google Maps en todas, Apple Maps solo en dispositivos
 * Apple, donde viene instalada de fábrica.
 * Sin coordenadas (dirección guardada sin punto en el mapa) se le pasa
 * `destino` con la dirección escrita y cada app la busca.
 */
export function DirectionsSheet({ lat, lng, destino, abierto, onCerrar }) {
  if (!abierto) return null;
  const conPunto = Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && lat != null && lng != null;
  const ll = conPunto ? `${lat},${lng}` : encodeURIComponent(destino || "");
  const esApple = typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || "");
  const apps = [
    { label: "Waze", href: conPunto ? `https://waze.com/ul?ll=${ll}&navigate=yes` : `https://waze.com/ul?q=${ll}&navigate=yes`, color: "#33ccff" },
    { label: "Google Maps", href: conPunto ? `https://maps.google.com/?daddr=${ll}` : `https://www.google.com/maps/dir/?api=1&destination=${ll}`, color: "#34a853" },
    ...(esApple ? [{ label: "Apple Maps", href: `https://maps.apple.com/?daddr=${ll}`, color: "#7d8590" }] : []),
  ];
  return (
    <div onClick={onCerrar}
      style={{ position: "fixed", inset: 0, zIndex: 350, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)", display: "flex", alignItems: "flex-end", justifyContent: "center", padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ width: "100%", maxWidth: 420, background: "var(--tf-sheet)", border: "1px solid rgba(255,255,255,0.13)", borderRadius: 22, overflow: "hidden", boxShadow: "0 24px 70px rgba(0,0,0,0.6)" }}>
        <p style={{ margin: 0, padding: "18px 20px 12px", fontSize: 15, fontWeight: 700, color: "#ffffff" }}>
          ¿Con qué app quieres ir?
        </p>
        {apps.map((a) => (
          <a key={a.label} href={a.href} target="_blank" rel="noopener noreferrer" onClick={onCerrar}
            style={{ display: "flex", alignItems: "center", gap: 12, padding: "15px 20px", textDecoration: "none", color: "#ffffff", fontSize: 15, fontWeight: 600, borderTop: "1px solid rgba(255,255,255,0.07)" }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: a.color, flexShrink: 0 }} />
            {a.label}
            <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="rgba(229,238,255,0.5)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: "auto" }}><path d="M7 17 17 7M7 7h10v10" /></svg>
          </a>
        ))}
        <button type="button" onClick={onCerrar}
          style={{ width: "100%", padding: "15px 20px", background: "rgba(255,255,255,0.09)", border: "none", borderTop: "1px solid rgba(255,255,255,0.07)", color: "rgba(229,238,255,0.6)", fontSize: 14.5, fontWeight: 700, cursor: "pointer" }}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
