import { useState, useRef, useEffect } from "react";
import { flushSync } from "react-dom";
import { coverImgStyle } from "../lib/images.js";
import { faltaUbicacion } from "../../shared/ubicacion.js";
import { useFondoBorroso } from "../lib/fondoBorroso.js";
import LocationSearch from "./LocationSearch.jsx";
import GlassPopover from "./GlassPopover.jsx";
import InfoTip from "./InfoTip.jsx";
import EventDateSheet from "./EventDateSheet.jsx";
import { duracionEvento } from "../lib/datetime.js";
import { SOCIALS, socialUrl } from "../lib/socials.jsx";
import { uploadImage } from "../lib/upload.js";
import { dominantColorFromFile, dominantColorFromUrl, eventTint } from "../lib/dominantColor.js";
import { EVENT_FONTS, DEFAULT_FONT_ID, getEventFont, loadAllEventFonts, loadEventFont, eventFontProps } from "../lib/fonts.js";
import { IconButton, IcoBack, EventTintLayer, Glyph, IcoMove, Chevron } from "./ui.jsx";
import AiSuggestPanel from "./AiSuggestPanel.jsx";
import { useAiSuggestion } from "../lib/useAiSuggestion.js";
import { useAuth } from "../context/AuthContext.jsx";
import { IcoBoleta } from "../lib/brand.jsx";
import { getLocale, mes, dia } from "../lib/i18n.js";

// ── Tokens ──────────────────────────────────────────────────────────────────
// Superficies sólidas sin borde (sistema TapIn, ver src/lib/ds.jsx).
const CARD   = "var(--tf-surface)";
const BORDER = "none";
const RADIUS = 20;
const TEXT   = "#ffffff";
const SUB    = "rgba(229,238,255,0.5)";
const ACCENT = "#34d399";

// ── Spanish date formatting ──────────────────────────────────────────────────
const DAYS_ES   = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
const MONTHS_ES = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];

function fmtDate(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return `${dia(dt.getDay(), "short", DAYS_ES)}, ${d} ${mes(m - 1, "short", MONTHS_ES)}`;
}
function fmtDateTime(dateStr, timeStr) {
  const base = fmtDate(dateStr);
  return base ? (timeStr ? `${base} · ${timeStr}` : base) : null;
}

/** Color del selector propio: tono (0–359) e intensidad 0 claro · 1 medio · 2 profundo. */
function colorDeHsl(h, intensidad) {
  const [sat, lum] = [[70, 66], [65, 52], [60, 38]][intensidad] || [65, 52];
  const s = sat / 100, l = lum / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return "#" + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, "0")).join("");
}

// ── Toggle ───────────────────────────────────────────────────────────────────
function Toggle({ value, onChange, label, disabled = false }) {
  return (
    <button type="button" role="switch" aria-checked={value} aria-label={label} disabled={disabled} onClick={() => onChange(!value)}
      style={{ width: 51, height: 30, borderRadius: 15, flexShrink: 0, padding: 0, border: "none", background: value ? "#34d399" : "rgba(255,255,255,0.18)", position: "relative", cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.45 : 1, transition: "background 0.22s" }}>
      <span style={{ position: "absolute", top: 3, left: value ? 24 : 3, width: 24, height: 24, borderRadius: 14, background: "#fff", transition: "left 0.22s", boxShadow: "0 2px 6px rgba(0,0,0,0.35)" }} />
    </button>
  );
}

// Paleta para elegir el color a mano. Son tonos medios y saturados a
// propósito: sobre el navy oscuro de la app, un pastel no se ve y un color
// apagado ensucia. El difuminado los baja de intensidad por sí solo.
const COLORES = [
  "#e0574a", "#e08a2e", "#d4b02f", "#5aad4f",
  "#2fa89c", "#3d8ad9", "#6a5ae0", "#a557d6", "#db5a94",
];

// ── Icons ────────────────────────────────────────────────────────────────────
const I = {
  MapPin:    () => <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  Text:      () => <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><line x1="21" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="15" y1="14" x2="3" y2="14"/><line x1="15" y1="18" x2="3" y2="18"/></svg>,
  Lock:      () => <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  Globe:     () => <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  Capacity:  () => <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  Check:     () => <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  ChevronDown: () => <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>,
  ChevronRight: () => <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>,
  ChevronsUD: () => <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><polyline points="7 15 12 20 17 15"/><polyline points="7 9 12 4 17 9"/></svg>,
  Image:     () => <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>,
  Plus:      () => <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  X:         () => <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Video:     () => <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>,
  Home:      () => <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M3 9.5 12 3l9 6.5"/><path d="M5 10v10h14V10"/><path d="M9 20v-6h6v6"/></svg>,
};

// ── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function CreateEventForm({ draft, setDraft, onDone, onCancel, user, avatarUrl, isEditing, onHome, inApp = false }) {
  // Hoja de fecha y hora: null (cerrada) o la mitad que se edita.
  const [parteFecha, setParteFecha] = useState(null); // "inicio" | "fin"
  // Adelanta la descarga del calendario (Astryx va en su propio trozo) para
  // que al abrir la fecha ya esté listo.
  useEffect(() => { import("./AstryxPiezas.jsx"); }, []);
  const [showLocModal,setShowLocModal]= useState(false);
  const [showDesc,    setShowDesc]    = useState(false);
  // Interruptor de "de pago" recién activado, aún sin valor escrito (sin
  // precio, `isPaid` sigue en falso para no publicar un evento de pago a $0).
  const [pagoSinValor, setPagoSinValor] = useState(false);
  const [showCap,     setShowCap]     = useState(false);
  const [orgAbierto,  setOrgAbierto]  = useState(false);
  const [orgCampo,    setOrgCampo]    = useState(null); // fila que se está escribiendo
  const orgRef = useRef(null);
  const orgCardRef = useRef(null);
  const [fontMenu,    setFontMenu]    = useState(false);
  const [showColor,   setShowColor]   = useState(false);
  const fondo = useFondoBorroso(showColor || draft.themeBlur ? draft.headerImage : null);
  // Color que da la portada actual. Se guarda aparte del elegido para poder
  // volver a él después de haber tocado otro a mano.
  const [colorPortada, setColorPortada] = useState(null);
  const [imgBusy,     setImgBusy]     = useState(false);
  const [isDragging,  setIsDragging]  = useState(false);
  const [ajustando, setAjustando] = useState(false);   // modo encuadre (táctil)
  const tactil = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
  // Selector de color propio (el "+").
  const [colorLibre, setColorLibre] = useState(false);
  const [tonoLibre, setTonoLibre] = useState(210);
  const [intensidadLibre, setIntensidadLibre] = useState(1);
  const [err,         setErr]         = useState("");

  const imgRef   = useRef(null);
  const capRef   = useRef(null);
  const priceRef = useRef(null);
  const capBtnRef = useRef(null);
  const descRef = useRef(null);
  const colorBtnRef = useRef(null);
  const ultimoPrecio = useRef("");
  const capNueva = useRef(true); // la próxima cifra del teclado propio empieza de cero

  const up = (k, v) => setDraft(p => ({ ...p, [k]: v }));

  // Sugerencias con IA a partir de la portada (solo con sesión: el servidor
  // aprende del historial de cada organizador). Ver AiSuggestPanel.jsx.
  const token = useAuth()?.token;
  const ai = useAiSuggestion(token, setDraft);

  const startLabel = fmtDateTime(draft.startDate, draft.startTime);
  const endLabel   = draft.endDate
    ? (draft.endDate === draft.startDate
        ? (draft.endTime || null)
        : fmtDateTime(draft.endDate, draft.endTime))
    : null;

  const duracion  = duracionEvento(draft);

  const locLabel  = draft.location && draft.address && !draft.address.startsWith(draft.location) ? `${draft.location} · ${draft.address}` : (draft.address || draft.location || "");
  const capVal    = draft.capacityNum;
  const conCupo   = Number(capVal) > 0; // la lista de espera solo existe con un tope
  const conEspera = conCupo && Boolean(draft.waitlistEnabled);
  // Menú "Organizador": un dato por fila; la elegida se vuelve campo.
  const orgNombre    = draft.organizerName?.trim() || user?.name || "";
  const redesPuestas = SOCIALS.filter(r => socialUrl(r.key, draft.socials?.[r.key]));
  const camposOrg = [
    { key: "nombre", label: "Nombre", icon: <I.Capacity />, valor: draft.organizerName || "",
      pista: user?.name || "Nombre del organizador", poner: v => up("organizerName", v) },
    ...SOCIALS.map(r => ({ key: r.key, red: r.key, label: r.label, icon: r.icon(20), valor: draft.socials?.[r.key] || "", pista: r.placeholder,
      poner: v => setDraft(p => ({ ...p, socials: { ...(p.socials || {}), [r.key]: v } })) })),
  ];
  const capLabel  = (capVal && Number(capVal) > 0) ? `${Number(capVal).toLocaleString(getLocale())} personas` : "Ilimitada";
  // El servidor y el paso siguiente (Builder) leen `isPaid`; este formulario
  // usaba solo `priceType`, y un precio puesto aquí se publicaba como gratis.
  // Se mantienen los dos en sincronía.
  const priceVal  = (draft.priceType === "paid" || draft.isPaid) && Number(draft.price) > 0 ? Number(draft.price) : 0;
  const dePago    = Boolean(draft.isPaid) || priceVal > 0 || (pagoSinValor && draft.priceType === "paid");
  const esPublico = (draft.visibility || "public") === "public";
  // "Solo enlace" se elige en Publicación; aquí se respeta y se muestra.
  const visLabel  = esPublico ? "Público" : draft.visibility === "unlisted" ? "Solo enlace" : "Privado";
  const fuente    = getEventFont(draft.fontId || DEFAULT_FONT_ID);
  const tinte     = eventTint(draft.themeColor);
  // "Fondo borroso": la portada desenfocada en vez de un color.
  const conBorroso = Boolean(draft.themeBlur && draft.headerImage);
  const initials  = (user?.name || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  // Al abrir un evento ya creado no se conoce el color de su portada (se
  // calculó el día que se subió). Se recalcula una vez, en segundo plano, para
  // poder ofrecer "el de la portada" en el selector de color.
  useEffect(() => {
    if (colorPortada || !draft.headerImage) return;
    let vivo = true;
    dominantColorFromUrl(draft.headerImage).then(c => { if (vivo && c) setColorPortada(c); });
    return () => { vivo = false; };
  }, [draft.headerImage, colorPortada]);

  // Solo se descarga la letra puesta; las otras cinco esperan a que se abra el
  // menú (ahí sí hay que enseñarlas escritas con su propia letra, o las seis
  // saldrían en Inter, que es justo lo que no sirve para elegir).
  useEffect(() => { loadEventFont(draft.fontId || DEFAULT_FONT_ID); }, [draft.fontId]);

  // Descripción: igual, se abre sin mover la página (con autoFocus el teclado
  // la desplazaba al pulsar "Agregar descripción").
  useEffect(() => { if (showDesc && !tactil) descRef.current?.focus({ preventScroll: true }); }, [showDesc, tactil]);
  // Capacidad: con ratón se escribe directo. En táctil la ventana trae su
  // propio teclado de números, porque el del sistema desplazaba la página.
  // En táctil no se enfoca solo: el teclado desplazaría la página.
  useEffect(() => { if (orgCampo && !tactil) orgRef.current?.focus({ preventScroll: true }); }, [orgCampo, tactil]);
  // Tocar fuera de "Organizador" lo repliega. Se pliega ANTES de que el toque
  // llegue a su destino y se compensa el desplazamiento, para que lo que se
  // tocó siga bajo el dedo (al plegarse, lo de abajo subiría unos 280 px).
  useEffect(() => {
    if (!orgAbierto) return;
    const fuera = (e) => {
      if (orgCardRef.current?.contains(e.target)) return;
      const antes = e.target.getBoundingClientRect().top;
      flushSync(() => { setOrgAbierto(false); setOrgCampo(null); });
      const salto = e.target.getBoundingClientRect().top - antes;
      if (Math.abs(salto) > 1) window.scrollBy({ top: salto, behavior: "instant" });
    };
    document.addEventListener("click", fuera, true);
    // iOS no emite "click" al tocar zonas sin acción si nada las hace pulsables.
    const cursor = document.body.style.cursor;
    if (tactil) document.body.style.cursor = "pointer";
    return () => { document.removeEventListener("click", fuera, true); document.body.style.cursor = cursor; };
  }, [orgAbierto, tactil]);
  useEffect(() => { if (showCap && !tactil) capRef.current?.focus({ preventScroll: true }); }, [showCap, tactil]);

  // Precio: el interruptor pasa de gratis a de pago y el valor se escribe en la
  // misma fila. Al apagarlo se recuerda el valor por si se vuelve a encender.
  function cambiarPago(on) {
    if (!on) {
      ultimoPrecio.current = priceVal > 0 ? String(priceVal) : "";
      setPagoSinValor(false);
      setDraft(p => ({ ...p, priceType: "free", price: "", isPaid: false }));
      return;
    }
    flushSync(() => {
      setPagoSinValor(true);
      setDraft(p => ({ ...p, priceType: "paid", price: ultimoPrecio.current, isPaid: Number(ultimoPrecio.current) > 0 }));
    });
    // En táctil no se enfoca: abrir el teclado al encender desplazaba la página.
    if (!tactil) priceRef.current?.focus({ preventScroll: true });
  }
  function teclaCap(k) {
    const antes = String(draft.capacityNum || "");
    const v = k === "borrar" ? antes.slice(0, -1) : ((capNueva.current ? "" : antes) + k).replace(/^0+/, "");
    if (Number(v) > 1000) return; // mismo tope que el campo
    capNueva.current = false;
    up("capacityNum", v);
  }
  function escribirPrecio(e) {
    const el = e.target;
    const cifrasDespues = el.value.slice(el.selectionStart).replace(/\D/g, "").length;
    const v = el.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 9);
    flushSync(() => {
      setPagoSinValor(true);
      setDraft(p => ({ ...p, price: v, priceType: "paid", isPaid: Number(v) > 0 }));
    });
    // Al poner los puntos de miles, el cursor se queda junto a la misma cifra.
    let i = el.value.length;
    for (let n = 0; i > 0 && n < cifrasDespues; i--) if (/\d/.test(el.value[i - 1])) n++;
    el.setSelectionRange(i, i);
  }

  // ── Gestos de la portada ──────────────────────────────────────────────────
  const coverBoxRef = useRef(null);
  const punterosRef = useRef(new Map());
  const gestoRef = useRef(null);
  const [natSize, setNatSize] = useState(null);
  const coverZoom = Math.max(1, Number(draft.imageZoom) || 1);
  // Tope de zoom según la resolución de la foto: el lado corto, dividido entre
  // los píxeles FÍSICOS del recuadro, con un 25 % de tolerancia. Más allá de
  // eso la foto se vería borrosa.
  // Ancho del recuadro en estado (no leído del ref durante el render).
  const [boxW, setBoxW] = useState(340);
  useEffect(() => {
    const el = coverBoxRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => setBoxW(Math.round(entry.contentRect.width) || 340));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const maxZoom = (() => {
    if (!natSize) return 1;
    const box = boxW;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const k = (Math.min(natSize.w, natSize.h) * 1.25) / (box * dpr);
    return Math.max(1, Math.min(4, Math.round(k * 100) / 100));
  })();
  const zoomEfectivo = Math.min(coverZoom, maxZoom);

  /** Cuánto % se mueve el encuadre por cada px arrastrado, en cada eje. */
  function pasoPorPx(z) {
    const B = coverBoxRef.current?.offsetWidth || 1;
    if (!natSize) return { x: 0, y: 0 };
    const s0 = B / Math.min(natSize.w, natSize.h);          // escala de "cover" en un recuadro cuadrado
    const sobraX = natSize.w * s0 * z - B;                   // lo que sobresale de la foto en cada eje
    const sobraY = natSize.h * s0 * z - B;
    return { x: sobraX > 0.5 ? 100 / sobraX : 0, y: sobraY > 0.5 ? 100 / sobraY : 0 };
  }
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

  function iniciarArrastre(px, py) {
    gestoRef.current = { modo: "mover", x: px, y: py, pos: { x: draft.imagePos?.x ?? 50, y: draft.imagePos?.y ?? 50 } };
  }
  function iniciarPellizco() {
    const [a, b] = [...punterosRef.current.values()];
    gestoRef.current = { modo: "zoom", dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom: zoomEfectivo };
  }
  // Con el dedo, la foto solo se mueve en "modo encuadre" (se entra tocándola).
  // Fuera de ese modo un dedo sobre la foto desplaza la página, como en
  // cualquier otra parte: antes la foto atrapaba el gesto y, al bajar rápido
  // por la pantalla, se movía la foto en vez de la página. Con ratón no hay
  // ambigüedad (la rueda desplaza, el arrastre mueve), así que va directo.
  const tactilRef = useRef(false);
  useEffect(() => {
    if (!ajustando) return;
    const fuera = (ev) => {
      if (coverBoxRef.current?.contains(ev.target) || ev.target.closest?.(".ce-zoom")) return;
      setAjustando(false);
    };
    document.addEventListener("pointerdown", fuera, true);
    return () => document.removeEventListener("pointerdown", fuera, true);
  }, [ajustando]);

  function coverClick(e) {
    if (!draft.headerImage || !tactilRef.current || ajustando) return;
    if (e.target.closest("button, label, input")) return;
    setAjustando(true); // un toque (no un arrastre) entra en modo encuadre
  }
  function coverPointerDown(e) {
    tactilRef.current = e.pointerType === "touch";
    if (!draft.headerImage || e.target.closest("button, label, input")) return;
    if (tactilRef.current && !ajustando) return; // el dedo desplaza la página
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* noop */ }
    punterosRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punterosRef.current.size >= 2) iniciarPellizco(); else iniciarArrastre(e.clientX, e.clientY);
    setIsDragging(true);
  }
  function coverPointerMove(e) {
    if (!punterosRef.current.has(e.pointerId) || !gestoRef.current) return;
    punterosRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gestoRef.current;
    if (g.modo === "zoom" && punterosRef.current.size >= 2) {
      const [a, b] = [...punterosRef.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      up("imageZoom", Math.round(limitar(g.zoom * (d / g.dist), 1, maxZoom) * 1000) / 1000);
      return;
    }
    const paso = pasoPorPx(zoomEfectivo);
    up("imagePos", {
      x: limitar(g.pos.x - (e.clientX - g.x) * paso.x, 0, 100),
      y: limitar(g.pos.y - (e.clientY - g.y) * paso.y, 0, 100),
    });
  }
  function coverPointerUp(e) {
    punterosRef.current.delete(e.pointerId);
    // Al soltar un dedo del pellizco se sigue moviendo con el otro, sin salto.
    if (punterosRef.current.size === 1) {
      const [p] = [...punterosRef.current.values()];
      iniciarArrastre(p.x, p.y);
    } else if (punterosRef.current.size === 0) {
      gestoRef.current = null;
      setIsDragging(false);
    }
  }
  // Rueda / pellizco de trackpad en escritorio. Va como listener nativo (no
  // pasivo) para poder evitar que la página haga zoom o se desplace.
  useEffect(() => {
    const el = coverBoxRef.current;
    if (!el || !draft.headerImage) return;
    const onWheel = (ev) => {
      if (!ev.ctrlKey && Math.abs(ev.deltaY) < Math.abs(ev.deltaX)) return;
      if (!ev.ctrlKey && !ev.altKey) return; // sin modificador, deja desplazar la página
      ev.preventDefault();
      setDraft(p => ({ ...p, imageZoom: Math.round(limitar((Number(p.imageZoom) || 1) * Math.exp(-ev.deltaY * 0.01), 1, maxZoom) * 1000) / 1000 }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [draft.headerImage, maxZoom, setDraft]);

  async function handleImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgBusy(true);
    try {
      // El color que más ocupa la portada pasa a ser el color del evento y
      // tiñe su página. Se calcula del archivo ORIGINAL, aquí mismo: una vez
      // subido a Cloudinary habría que volver a descargarlo para analizarlo.
      // Va en paralelo con la subida porque no depende de ella.
      const [url, color] = await Promise.all([
        uploadImage(file),
        dominantColorFromFile(file),
      ]);
      setColorPortada(color || null);
      // Si ya se eligió un color a mano, cambiar de portada NO lo pisa: sería
      // deshacer una decisión sin avisar. Se vuelve al de la portada desde el
      // propio selector de color.
      setNatSize(null);
      setDraft(p => ({
        ...p,
        headerImage: url,
        imagePos: { x: 50, y: 50 },
        imageZoom: 1,
        themeColor: p.themeColorManual ? p.themeColor : (color || null),
      }));
      // Evento nuevo: la IA analiza la portada en cuanto está lista. Al editar
      // no se lanza sola (el evento ya tiene sus datos); se ofrece el botón.
      if (!isEditing) ai.run(url, draft);
    }
    catch (ex) { alert(ex.message); }
    finally { setImgBusy(false); e.target.value = ""; }
  }

  function handleSubmit() {
    if (!draft.title?.trim()) { setErr("Ingresa el nombre del evento."); return; }
    if (!draft.startDate)     { setErr("Selecciona la fecha de inicio."); return; }
    if (!draft.startTime)     { setErr("Selecciona la hora de inicio."); return; }
    const sinLugar = faltaUbicacion(draft);
    if (sinLugar) { setErr(sinLugar); return; }
    // De pago pero sin valor: se publicaría como gratis sin avisar.
    if (dePago && !priceVal) { setErr("Escribe el precio de la entrada o desactívalo si es gratis."); return; }
    // La fecha/hora de fin no puede ser anterior ni igual a la de inicio.
    if (draft.endDate) {
      if (draft.endDate < draft.startDate) { setErr("La fecha de fin no puede ser anterior a la de inicio."); return; }
      if (draft.endDate === draft.startDate && draft.endTime && draft.startTime && draft.endTime <= draft.startTime) {
        setErr("La hora de fin debe ser posterior a la hora de inicio."); return;
      }
    }
    setErr("");
    // Sin día de fin, el evento termina el mismo día y sin hora de cierre.
    const fin = draft.endDate ? {} : { endDate: draft.startDate, endTime: "" };
    onDone({ ...draft, ...fin, capacity: draft.capacityNum ? String(draft.capacityNum) : "", waitlistEnabled: conEspera });
  }

  const cardStyle = { background: CARD, border: BORDER, borderRadius: RADIUS, overflow: "hidden", marginBottom: 12 };
  const rowDivider = { borderBottom: "1px solid rgba(255,255,255,0.07)" };

  return (
    <>
      <style>{`
        .ce-hue { flex: 1; -webkit-appearance: none; appearance: none; height: 14px; border-radius: 999px; outline: none;
          background: linear-gradient(90deg,#f00,#ff0 17%,#0f0 33%,#0ff 50%,#00f 67%,#f0f 83%,#f00); }
        .ce-hue::-webkit-slider-thumb { -webkit-appearance: none; width: 26px; height: 26px; border-radius: 50%; background: #fff; border: 3px solid rgba(0,0,0,0.25); box-shadow: 0 1px 6px rgba(0,0,0,0.4); cursor: pointer; }
        .ce-hue::-moz-range-thumb { width: 26px; height: 26px; border-radius: 50%; background: #fff; border: 3px solid rgba(0,0,0,0.25); cursor: pointer; }
        .ce-zoom { flex: 1; -webkit-appearance: none; appearance: none; height: 4px; border-radius: 4px; background: rgba(255,255,255,0.2); outline: none; }
        .ce-zoom::-webkit-slider-thumb { -webkit-appearance: none; width: 22px; height: 22px; border-radius: 50%; background: #fff; box-shadow: 0 1px 6px rgba(0,0,0,0.4); cursor: pointer; }
        .ce-zoom::-moz-range-thumb { width: 22px; height: 22px; border: none; border-radius: 50%; background: #fff; cursor: pointer; }
        /* Sin fondo propio: hereda el degradado global de la página (antes pintaba
           su propio degradado sobre la columna y se veía como un recuadro). */
        .ce-bg { min-height: 100dvh; }
        .ce-scroll { max-width: 540px; margin: 0 auto; padding: 0 16px 100px; position: relative; z-index: 1; }
        .ce-header-inner { max-width: 540px; margin: 0 auto; }
        /* Ordenador: dos columnas. La portada se queda a la vista (sticky)
           mientras se rellena el formulario de la derecha. */
        @media (min-width: 1024px) {
          .ce-scroll { max-width: 1080px; padding: 0 32px 60px; }
          .ce-grid { display: grid; grid-template-columns: minmax(0, 440px) minmax(0, 1fr); gap: 40px; align-items: start; }
          .ce-col-media { position: sticky; top: 84px; }
          .ce-col-media > div:first-child { margin-top: 20px; }
          .ce-col-form { padding-top: 20px; }
        }
        @media (min-width: 768px) { .ce-scroll { padding-bottom: 60px; } }
      `}</style>

      <div className="ce-bg">
        {/* En cuanto hay portada, la pantalla de creación se tiñe con su color:
            es la única forma de ver mientras se crea cómo va a quedar el
            evento. Es la MISMA capa que usa la página pública, así que lo que
            se ve aquí es literalmente lo que verá quien lo abra. */}
        <EventTintLayer tinte={tinte} ev={draft} />
        <div className="ce-scroll">
          {/* Título. La flecha de volver vive en el encabezado de la app; solo
              se pinta aquí cuando el formulario se usa fuera de él (bienvenida,
              sin sesión), donde no hay encabezado. */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 18 }}>
            {!inApp && <IconButton title="Volver" tone="soft" onClick={onCancel}><IcoBack /></IconButton>}
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 600, letterSpacing: "-0.03em", color: TEXT }}>{isEditing ? "Editar evento" : "Crear evento"}</h1>
          </div>
          {/* Ordenador: portada fija a la izquierda, formulario a la derecha.
              Móvil: todo en una columna, como siempre (ver .ce-grid). */}
          <div className="ce-grid">
          <div className="ce-col-media">
          {/* ── Portada ──
              Con foto: se arrastra en cualquier dirección y se acerca con dos
              dedos (o rueda/trackpad, o el deslizador de abajo). El tope del
              zoom sale de la resolución REAL de la foto, para no acercar más
              allá de lo que se ve nítido. Ver coverImgStyle (lib/images.js). */}
          <div
            ref={coverBoxRef}
            style={{ position: "relative", margin: "20px 0 12px", borderRadius: 22, overflow: "hidden", aspectRatio: "1 / 1", background: draft.headerImage ? "#000" : "var(--tf-surface)", border: BORDER, cursor: draft.headerImage ? (isDragging ? "grabbing" : "grab") : "default", touchAction: draft.headerImage && ajustando ? "none" : "auto", userSelect: "none", WebkitTouchCallout: "none", boxShadow: ajustando ? "0 0 0 2px #fff" : "none", transition: "box-shadow .15s" }}
            onClick={coverClick}
            onPointerDown={coverPointerDown}
            onPointerMove={coverPointerMove}
            onPointerUp={coverPointerUp}
            onPointerCancel={coverPointerUp}
          >
            {draft.headerImage
              ? <>
                  <img
                    src={draft.headerImage} alt="portada" draggable={false}
                    onLoad={e => setNatSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                    style={{ ...coverImgStyle(draft.imagePos, zoomEfectivo), pointerEvents: "none" }}
                  />
                  {!isDragging && (
                    <div style={{ position: "absolute", bottom: 58, left: "50%", transform: "translateX(-50%)", background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)", borderRadius: 22, padding: "6px 13px", fontSize: 12, color: "rgba(255,255,255,0.85)", pointerEvents: "none", whiteSpace: "nowrap" }}>
                      {tactil && !ajustando
                        ? "Toca la foto para encuadrarla"
                        : <><Glyph icon={IcoMove} gap="0.35em" />Arrastra para mover{maxZoom > 1.05 ? " · pellizca para acercar" : ""}</>}
                    </div>
                  )}
                  {ajustando && (
                    <button type="button" onClick={(e) => { e.stopPropagation(); setAjustando(false); }}
                      style={{ position: "absolute", top: 10, left: 10, height: 34, padding: "0 16px", borderRadius: 999, border: "none", background: "#fff", color: "#000", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                      Listo
                    </button>
                  )}
                </>
              : <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, color: SUB }}>
                  <I.Image /><span style={{ fontSize: 13 }}>Portada del evento</span>
                  {ai.enabled && !isEditing && (
                    <span style={{ fontSize: 12, color: "var(--tf-faint)", textAlign: "center", padding: "0 24px", lineHeight: 1.4 }}>
                      Súbela y la IA te sugiere nombre, descripción, hora y precio
                    </span>
                  )}
                </div>
            }
            <label style={{ position: "absolute", bottom: 12, right: 12, width: 42, height: 42, borderRadius: "50%", background: "rgba(255,255,255,0.9)", display: "flex", alignItems: "center", justifyContent: "center", cursor: imgBusy ? "wait" : "pointer", boxShadow: "0 2px 12px rgba(0,0,0,0.4)", color: "#17181b" }}>
              {imgBusy ? <span style={{ fontSize: 11 }}>…</span> : <I.Image />}
              <span style={{ position: "absolute", bottom: 6, right: 6, background: "#17181b", borderRadius: "50%", width: 16, height: 16, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}><I.Plus /></span>
              <input type="file" accept="image/*" hidden onChange={handleImage} ref={imgRef} />
            </label>
            {draft.headerImage && (
              <button type="button" className="ef-hover-fill" onClick={() => { setAjustando(false); setColorPortada(null); setNatSize(null); ai.close(); setDraft(p => ({ ...p, headerImage: "", themeBlur: false, imagePos: { x: 50, y: 50 }, imageZoom: 1, ...(p.themeColorManual ? {} : { themeColor: null }) })); }} style={{ position: "absolute", top: 10, right: 10, background: "rgba(0,0,0,0.55)", border: "none", borderRadius: 22, padding: "5px 11px", color: "#fff", fontSize: 12, cursor: "pointer" }}>Quitar</button>
            )}
          </div>

          {/* Zoom: alternativa visible al pellizco (y la única en escritorio sin trackpad). */}
          {draft.headerImage && maxZoom > 1.05 && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "-2px 6px 14px" }}>
              <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={SUB} strokeWidth={2} strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3M8 11h6" /></svg>
              <input type="range" className="ce-zoom" min={1} max={maxZoom} step={0.01} value={zoomEfectivo}
                aria-label="Acercar portada"
                onChange={e => up("imageZoom", Number(e.target.value))} />
              <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={SUB} strokeWidth={2} strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3M8 11h6M11 8v6" /></svg>
            </div>
          )}

          </div>
          <div className="ce-col-form">
          {/* Sugerencias con IA: arriba del todo, junto a la portada de la que salen. */}
          <AiSuggestPanel
            key={ai.id || "ai"}
            ai={ai} draft={draft} setDraft={setDraft}
            hasImage={Boolean(draft.headerImage)}
            onRun={() => ai.run(draft.headerImage, draft)}
          />
          {/* ── Nombre del evento ──
              La tipografía se elige AQUÍ, en el propio campo del nombre: es
              una decisión sobre el nombre, no un ajuste más del final. El
              control es un recuadro pequeño al lado del título, y su menú se
              abre FLOTANDO por encima de la pantalla —no empujando el resto
              hacia abajo—, para que el campo no se mueva de sitio mientras se
              prueba una letra y otra. */}
          <div className="ef-fila" style={{ ...cardStyle, overflow: "visible", position: "relative", display: "flex", alignItems: "center", gap: 8, padding: "6px 8px 6px 16px" }}>
            <div {...eventFontProps(draft.fontId, { extraStyle: { flex: 1, minWidth: 0 } })}>
              {/* Sin autorrelleno: Safari tomaba "Nombre del evento" por el
                  nombre de la persona y escribía el suyo (en amarillo). */}
              <input
                type="text" placeholder="Nombre del evento"
                name="ef-titulo-evento" autoComplete="off" data-1p-ignore data-lpignore="true"
                enterKeyHint="next"
                value={draft.title || ""}
                onChange={e => up("title", e.target.value)}
                style={{ width: "100%", boxSizing: "border-box", background: "transparent", border: "none", padding: "12px 0", fontSize: 20 * fuente.headingScale, fontWeight: fuente.headingWeight, color: TEXT, outline: "none", caretColor: ACCENT, letterSpacing: fuente.headingSpacing }}
              />
            </div>

            {/* El recuadro: la letra puesta, escrita con ella misma. */}
            <button
              type="button" className="ef-hover-fill"
              onClick={() => { if (!fontMenu) loadAllEventFonts(); setFontMenu(v => !v); }}
              aria-expanded={fontMenu}
              aria-label={`Tipografía: ${fuente.name}`}
              title={`Tipografía: ${fuente.name}`}
              style={{
                flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 3,
                height: 38, padding: "0 8px", borderRadius: 12, cursor: "pointer",
                background: fontMenu ? "rgba(52,211,153,0.2)" : "rgba(255,255,255,0.06)",
                border: fontMenu ? "1px solid rgba(52,211,153,0.45)" : BORDER,
                color: fontMenu ? TEXT : "rgba(229,238,255,0.8)",
              }}
            >
              <span style={{
                fontFamily: fuente.family, fontWeight: fuente.headingWeight,
                letterSpacing: fuente.headingSpacing,
                fontSize: 16 * fuente.headingScale, lineHeight: 1,
              }}>
                Aa
              </span>
              <span style={{ display: "flex", color: SUB, transform: fontMenu ? "rotate(180deg)" : "none", transition: "transform 0.18s" }}>
                <I.ChevronDown />
              </span>
            </button>

            {/* Ventana flotante. La capa de debajo cierra al tocar fuera: sin
                ella habría que acertarle otra vez al recuadro. */}
            {fontMenu && (
              <>
                <div
                  onClick={() => setFontMenu(false)}
                  style={{ position: "fixed", inset: 0, zIndex: 40 }}
                />
                <div
                  role="listbox"
                  style={{
                    position: "absolute", top: "calc(100% + 6px)", right: 0, zIndex: 41,
                    width: 232, maxWidth: "calc(100vw - 40px)",
                    background: "rgba(22,24,27,0.98)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
                    border: "1px solid rgba(255,255,255,0.14)", borderRadius: 18,
                    boxShadow: "0 18px 50px rgba(0,0,0,0.55)", padding: 6, overflow: "hidden",
                  }}
                >
                  {EVENT_FONTS.map(f => {
                    const activa = (draft.fontId || DEFAULT_FONT_ID) === f.id;
                    return (
                      <button
                        key={f.id} type="button" className="ef-hover-fill"
                        role="option" aria-selected={activa}
                        onClick={() => { up("fontId", f.id); setFontMenu(false); }}
                        title={f.note}
                        style={{
                          width: "100%", display: "flex", alignItems: "center", gap: 10,
                          padding: "8px 10px", borderRadius: 12, cursor: "pointer", textAlign: "left",
                          background: activa ? "rgba(52,211,153,0.18)" : "transparent",
                          border: "none",
                        }}
                      >
                        <span style={{
                          flexShrink: 0, width: 30, textAlign: "center",
                          fontFamily: f.family, fontWeight: f.headingWeight,
                          letterSpacing: f.headingSpacing,
                          fontSize: 18 * f.headingScale, lineHeight: 1.1,
                          color: activa ? TEXT : "rgba(229,238,255,0.85)",
                        }}>
                          Aa
                        </span>
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ display: "block", fontSize: 13.5, fontWeight: 600, color: activa ? TEXT : "rgba(229,238,255,0.9)", lineHeight: 1.25 }}>
                            {f.name}
                          </span>
                          <span style={{ display: "block", fontSize: 10.5, color: SUB, lineHeight: 1.25 }}>
                            {f.tagline}
                          </span>
                        </span>
                        {activa && <span style={{ color: ACCENT, display: "flex", flexShrink: 0 }}><I.Check /></span>}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* ── Date card ── La duración va sobre la línea que separa Inicio y
              Fin: se ve sin ocupar una fila más. */}
          <div style={{ ...cardStyle, position: "relative" }}>
            {duracion && (
              <span className="ce-duracion" title="Duración del evento">
                <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                <span translate="no">{duracion}</span>
              </span>
            )}
            {/* Inicio */}
            <button type="button" className="ef-hover-fill" onClick={() => setParteFecha("inicio")}
              style={{ width: "100%", background: "none", border: "none", padding: 0, cursor: "pointer", display: "block", ...rowDivider, textAlign: "left" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "15px 18px" }}>
                <div style={{ width: 18, flexShrink: 0, display: "flex", justifyContent: "center" }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: startLabel ? TEXT : SUB }} />
                </div>
                <span data-i18n="evento" style={{ flex: 1, fontSize: 14, color: SUB }}>Inicio</span>
                <span style={{ fontSize: 15, color: startLabel ? TEXT : SUB, fontWeight: startLabel ? 600 : 400 }}>{startLabel || "Seleccionar fecha"}</span>
              </div>
            </button>
            {/* Fin */}
            <button type="button" className="ef-hover-fill" onClick={() => setParteFecha(draft.startDate && draft.startTime ? "fin" : "inicio")}
              style={{ width: "100%", background: "none", border: "none", padding: 0, cursor: "pointer", display: "block", textAlign: "left" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "15px 18px" }}>
                <div style={{ width: 18, flexShrink: 0, display: "flex", justifyContent: "center" }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", border: `2px solid ${endLabel ? TEXT : SUB}`, background: "transparent" }} />
                </div>
                <span data-i18n="evento" style={{ flex: 1, fontSize: 14, color: SUB }}>Fin</span>
                <span style={{ fontSize: 15, color: endLabel ? TEXT : SUB, fontWeight: endLabel ? 600 : 400 }}>{endLabel || "Seleccionar fecha"}</span>
              </div>
            </button>
          </div>

          {/* ── Fecha y hora: hoja que sube desde abajo (centrada en ordenador) ──
              En un portal a <body>: dentro del formulario quedaba por debajo
              del encabezado (que tapaba el título) y no cabía en el iPhone. */}
          {parteFecha && (
            <EventDateSheet draft={draft} setDraft={setDraft} parte={parteFecha} setParte={setParteFecha} onClose={() => setParteFecha(null)} />
          )}

          {/* ── Location ── */}
          <div style={cardStyle}>
            {/* Physical location picker */}
            <button type="button" className="ef-hover-fill" onClick={() => setShowLocModal(true)}
              style={{ width: "100%", background: "none", border: "none", padding: 0, cursor: "pointer", display: "block", ...rowDivider, textAlign: "left" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "15px 18px" }}>
                <span style={{ color: SUB }}><I.MapPin /></span>
                <span style={{ flex: 1, fontSize: 15, color: locLabel ? TEXT : SUB, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {locLabel || "Elegir ubicación"}
                </span>
                {locLabel
                  ? <span onClick={e => { e.stopPropagation(); setDraft(p => ({ ...p, address: "", location: "", lat: null, lng: null })); }} style={{ color: SUB, cursor: "pointer", flexShrink: 0 }}><I.X /></span>
                  : <span style={{ color: SUB, flexShrink: 0 }}><I.ChevronRight /></span>
                }
              </div>
            </button>

            {/* Virtual event toggle */}
            <div className="ef-fila" style={{ display: "flex", alignItems: "center", gap: 14, padding: "15px 18px", ...(draft.isVirtual ? rowDivider : {}) }}>
              <span style={{ color: SUB }}><I.Video /></span>
              <span style={{ flex: 1, fontSize: 15, color: TEXT }}>Evento virtual</span>
              <Toggle value={Boolean(draft.isVirtual)} onChange={v => up("isVirtual", v)} />
            </div>

            {/* Virtual URL input */}
            {draft.isVirtual && (
              <div style={{ padding: "4px 18px 14px" }}>
                <input
                  type="url"
                  inputMode="url"
                  placeholder="Enlace del evento"
                  value={draft.virtualUrl || ""}
                  onChange={e => up("virtualUrl", e.target.value)}
                  style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.10)", border: BORDER, borderRadius: 14, padding: "13px 16px", fontSize: 16, color: TEXT, outline: "none", caretColor: ACCENT, fontFamily: "inherit" }}
                />
              </div>
            )}
          </div>

          {/* ── Description ── */}
          <div style={cardStyle}>
            <button type="button" className="ef-hover-fill" onClick={() => setShowDesc(v => !v)}
              style={{ width: "100%", background: "none", border: "none", padding: 0, cursor: "pointer", display: "block", ...(showDesc ? rowDivider : {}), textAlign: "left" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "15px 18px" }}>
                <span style={{ color: SUB }}><I.Text /></span>
                {/* El resumen es texto del evento: se lee con su letra. */}
                <span {...eventFontProps(draft.fontId, {
                  extraStyle: { flex: 1, fontSize: 15, color: draft.eventDescription ? TEXT : SUB, textAlign: "left" },
                })}>
                  {!showDesc && draft.eventDescription
                    ? draft.eventDescription.slice(0, 55) + (draft.eventDescription.length > 55 ? "…" : "")
                    : "Agregar descripción"}
                </span>
                <span style={{ color: SUB }}><I.ChevronRight /></span>
              </div>
            </button>
            {showDesc && (
              <div {...eventFontProps(draft.fontId, { extraStyle: { padding: "12px 16px 16px" } })}>
                <textarea
                  value={draft.eventDescription || ""}
                  onChange={e => up("eventDescription", e.target.value)}
                  placeholder="Describe tu evento: qué pasará, para quién es, qué traer…"
                  rows={5} ref={descRef}
                  style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.10)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 14, padding: "14px 16px", fontSize: 16, color: TEXT, resize: "vertical", outline: "none", caretColor: ACCENT, lineHeight: 1.5, fontFamily: "inherit" }}
                />
              </div>
            )}
          </div>

          {/* ── Entradas ── */}
          {/* ── Organizador: menú desplegable. Se abre en la página, se toca un
              dato (nombre o una red) y esa fila pasa a ser el campo. ── */}
          <div style={cardStyle} ref={orgCardRef}>
            <button type="button" className="ef-hover-fill" aria-expanded={orgAbierto} onClick={() => { setOrgAbierto(v => !v); setOrgCampo(null); }}
              style={{ width: "100%", minHeight: 60, display: "flex", alignItems: "center", gap: 14, padding: "8px 18px", background: "none", border: "none", cursor: "pointer", textAlign: "left", color: TEXT, fontFamily: "inherit" }}>
              <span style={{ color: SUB, display: "flex" }}><I.Capacity /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 15 }}>Organizador</span>
                <span translate={orgNombre ? "no" : undefined} style={{ display: "block", fontSize: 12, color: SUB, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{orgNombre || "Nombre y redes sociales"}</span>
              </span>
              {redesPuestas.map(red => <span key={red.key} title={red.label} style={{ display: "flex", color: TEXT }}>{red.icon(17)}</span>)}
              <Chevron open={orgAbierto} />
            </button>
            {orgAbierto && (
              <div className="ef-menu-in" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                {camposOrg.map((c, i) => {
                  const invalido = Boolean(c.red && c.valor.trim() && !socialUrl(c.red, c.valor));
                  const editando = orgCampo === c.key;
                  const fila = { width: "100%", boxSizing: "border-box", height: 56, display: "flex", alignItems: "center", gap: 14, padding: "0 18px", ...(i < camposOrg.length - 1 ? rowDivider : {}) };
                  const icono = <span style={{ color: c.valor && !invalido ? TEXT : SUB, display: "flex" }}>{c.icon}</span>;
                  // Con algo escrito, la "x" lo borra (y la fila vuelve a "Agregar").
                  const quitar = c.valor.trim() ? (
                    <button type="button" className="ef-hover-fill" aria-label="Eliminar campo" onClick={() => { c.poner(""); setOrgCampo(null); }}
                      style={{ width: 40, height: 40, margin: "0 -12px 0 -6px", flexShrink: 0, display: "grid", placeItems: "center", background: "none", border: "none", borderRadius: 12, cursor: "pointer", color: SUB }}>
                      <I.X />
                    </button>
                  ) : null;
                  return editando ? (
                    <label key={c.key} className="ef-fila" style={fila}>
                      {icono}
                      <input ref={orgRef} type="text" value={c.valor} maxLength={c.red ? 200 : 60}
                        {...(c.red ? { inputMode: "url", autoCapitalize: "none", autoCorrect: "off", spellCheck: false } : {})}
                        onChange={e => c.poner(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); setOrgCampo(null); } }}
                        placeholder={c.pista} aria-label={c.label} aria-invalid={invalido || undefined}
                        style={{ flex: 1, minWidth: 0, height: 44, background: "none", border: "none", outline: "none", color: invalido ? "#fca5a5" : TEXT, fontSize: 16, fontFamily: "inherit", caretColor: ACCENT }} />
                      {invalido && <span style={{ fontSize: 12, color: "#fca5a5", flexShrink: 0 }}>Enlace no válido</span>}
                      {quitar}
                    </label>
                  ) : (
                    <div key={c.key} className="ef-fila" style={fila}>
                    <button type="button" onClick={() => setOrgCampo(c.key)}
                      style={{ flex: 1, minWidth: 0, height: "100%", display: "flex", alignItems: "center", gap: 14, padding: 0, background: "none", border: "none", cursor: "pointer", textAlign: "left", color: TEXT, fontFamily: "inherit", fontSize: 15 }}>
                      {icono}
                      <span style={{ flexShrink: 0 }}>{c.label}</span>
                      <span translate={c.valor && !invalido ? "no" : undefined} style={{ flex: 1, minWidth: 0, textAlign: "right", color: invalido ? "#fca5a5" : SUB, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {invalido ? "Enlace no válido" : c.valor || "Agregar"}
                      </span>
                    </button>
                    {quitar}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <p style={{ fontSize: 13, fontWeight: 600, color: SUB, marginBottom: 8, paddingLeft: 4 }}>Entradas</p>
          <div style={cardStyle}>
            {/* Require approval */}
            <div className="ef-fila" style={{ display: "flex", alignItems: "center", gap: 14, padding: "15px 18px", ...rowDivider }}>
              <span style={{ color: SUB }}><I.Lock /></span>
              <span style={{ flex: 1, fontSize: 15, color: TEXT }}>Requerir aprobación</span>
              <Toggle value={Boolean(draft.requireApproval)} onChange={v => up("requireApproval", v)} />
            </div>

            {/* Entradas por persona */}
            <div className="ef-fila" style={{ display: "flex", alignItems: "center", gap: 14, padding: "15px 18px", ...rowDivider }}>
              <span style={{ color: SUB, display: "flex" }}>
                <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11h-6"/></svg>
              </span>
              <span style={{ flex: 1, minWidth: 0, fontSize: 15, color: TEXT }}>
                <span>Entradas por persona</span>
                <InfoTip label="Información sobre entradas por persona">
                  {(Number(draft.maxPerUser) || 1) > 1
                    ? <>Cada persona podrá reservar hasta {draft.maxPerUser} entradas y recibirá un código QR por cada una.</>
                    : "Cada persona podrá reservar una sola entrada."}
                </InfoTip>
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
                <button type="button" className="ef-hover-fill" aria-label="Menos entradas"
                  onClick={() => up("maxPerUser", Math.max(1, (Number(draft.maxPerUser) || 1) - 1))}
                  disabled={(Number(draft.maxPerUser) || 1) <= 1}
                  style={{ width: 30, height: 30, borderRadius: 9, background: "rgba(255,255,255,0.11)", border: BORDER, color: (Number(draft.maxPerUser) || 1) <= 1 ? "rgba(255,255,255,0.2)" : TEXT, fontSize: 17, fontWeight: 700, cursor: (Number(draft.maxPerUser) || 1) <= 1 ? "default" : "pointer", lineHeight: 1 }}>
                  −
                </button>
                <span style={{ minWidth: 22, textAlign: "center", fontSize: 15, fontWeight: 700, color: (Number(draft.maxPerUser) || 1) > 1 ? ACCENT : TEXT }}>
                  {Number(draft.maxPerUser) || 1}
                </span>
                <button type="button" className="ef-hover-fill" aria-label="Más entradas"
                  onClick={() => up("maxPerUser", Math.min(20, (Number(draft.maxPerUser) || 1) + 1))}
                  disabled={(Number(draft.maxPerUser) || 1) >= 20}
                  style={{ width: 30, height: 30, borderRadius: 9, background: "rgba(255,255,255,0.11)", border: BORDER, color: (Number(draft.maxPerUser) || 1) >= 20 ? "rgba(255,255,255,0.2)" : TEXT, fontSize: 17, fontWeight: 700, cursor: (Number(draft.maxPerUser) || 1) >= 20 ? "default" : "pointer", lineHeight: 1 }}>
                  +
                </button>
              </div>
            </div>

            {/* Sold out — solo al editar */}
            {isEditing && (
              <div className="ef-fila" style={{ display: "flex", alignItems: "center", gap: 14, padding: "15px 18px", ...rowDivider }}>
                <span style={{ color: SUB, display: "flex" }}>
                  <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/></svg>
                </span>
                <span style={{ flex: 1, fontSize: 15, color: TEXT }}>Marcar como agotado</span>
                <Toggle value={Boolean(draft.manualSoldOut)} onChange={v => up("manualSoldOut", v)} />
              </div>
            )}

            {/* Precio: gratis / de pago con el interruptor, valor en la misma
                fila. Alto fijo para que nada se mueva al cambiar. */}
            <div className="ef-fila" style={{ display: "flex", alignItems: "center", gap: 12, height: 60, boxSizing: "border-box", padding: "0 18px" }}>
              <span className={dePago ? "ce-precio-ico" : undefined} style={{ color: SUB, display: "flex", marginRight: 2 }}><IcoBoleta size={18} /></span>
              {/* Sin "Gratis" al lado del interruptor: parecía que encenderlo
                  volvía gratis la entrada. */}
              <span style={{ flex: 1, minWidth: "min-content", fontSize: 15, lineHeight: 1.25, color: TEXT }}>
                Precio entrada
                {dePago && <span className="ce-precio-cop" style={{ fontSize: 12, color: SUB, marginTop: 2 }}>En COP</span>}
              </span>
              {dePago && (
                <label className="ce-precio">
                  <span aria-hidden="true">$</span>
                  <input ref={priceRef} type="text" inputMode="numeric" enterKeyHint="done" autoComplete="off"
                    placeholder="0 COP" aria-label="Precio de entrada"
                    value={draft.price ? Number(draft.price).toLocaleString(getLocale()) : ""}
                    onChange={escribirPrecio}
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} />
                </label>
              )}
              <Toggle label="Precio entrada" value={dePago} onChange={cambiarPago} />
            </div>
          </div>

          {/* ── Opciones ── */}
          <p style={{ fontSize: 13, fontWeight: 600, color: SUB, marginBottom: 8, paddingLeft: 4 }}>Opciones</p>
          <div style={cardStyle}>
            {/* Visibilidad: encendido = público */}
            <div className="ef-fila" style={{ display: "flex", alignItems: "center", gap: 12, height: 60, boxSizing: "border-box", padding: "0 18px", ...rowDivider }}>
              <span style={{ color: SUB, display: "flex", marginRight: 2 }}>{esPublico ? <I.Globe /> : <I.Lock />}</span>
              <span style={{ flex: 1, fontSize: 15, color: TEXT }}>Visibilidad</span>
              <span style={{ fontSize: 15, color: SUB }}>{visLabel}</span>
              <Toggle label="Evento público" value={esPublico} onChange={v => up("visibility", v ? "public" : "private")} />
            </div>

            {/* Capacity */}
            <button type="button" className="ef-hover-fill" ref={capBtnRef} aria-expanded={showCap} onClick={() => { capNueva.current = true; setShowCap(true); }}
              style={{ width: "100%", background: "none", border: "none", padding: 0, cursor: "pointer", display: "block", ...rowDivider, textAlign: "left" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "15px 18px" }}>
                <span style={{ color: SUB }}><I.Capacity /></span>
                <span style={{ flex: 1, fontSize: 15, color: TEXT, textAlign: "left" }}>
                  Capacidad
                  {conEspera && <span style={{ display: "block", fontSize: 12, color: SUB, marginTop: 2 }}>Con lista de espera</span>}
                </span>
                <span style={{ fontSize: 15, color: (capVal && Number(capVal) > 0) ? ACCENT : SUB, fontWeight: (capVal && Number(capVal) > 0) ? 600 : 400, display: "flex", alignItems: "center", gap: 4 }}>
                  {capLabel} <I.ChevronsUD />
                </span>
              </div>
            </button>

            {/* Color del evento. Lo pone la portada solo, pero se puede
                cambiar: hay portadas cuyo color dominante no es el que el
                organizador quiere para su evento. */}
            <button type="button" className="ef-hover-fill" ref={colorBtnRef} aria-expanded={showColor} onClick={() => setShowColor(true)}
              style={{ width: "100%", background: "none", border: "none", padding: 0, cursor: "pointer", display: "block", textAlign: "left" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "15px 18px" }}>
                <span style={{ color: SUB, display: "flex" }}>
                  <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" />
                  </svg>
                </span>
                <span style={{ flex: 1, fontSize: 15, color: TEXT }}>
                  Color del evento
                  <span style={{ display: "block", fontSize: 12, color: SUB, marginTop: 2 }}>
                    {conBorroso ? "Fondo borroso de tu portada" : !draft.themeColor
                      ? "Sin color"
                      : draft.themeColorManual ? "Elegido a mano" : "Tomado de tu portada"}
                  </span>
                </span>
                <span aria-label={conBorroso ? "Fondo borroso" : draft.themeColor ? `Color ${draft.themeColor}` : "Sin color"} style={{
                  width: 26, height: 26, borderRadius: "50%", flexShrink: 0,
                  background: conBorroso && fondo ? `center / cover url("${fondo}")` : tinte ? tinte.hex : "rgba(255,255,255,0.08)",
                  border: `1px ${tinte || conBorroso ? "solid" : "dashed"} rgba(255,255,255,0.35)`,
                  boxShadow: tinte && !conBorroso ? `0 0 0 4px ${tinte.soft}` : "none",
                }} />
                <span style={{ color: SUB, flexShrink: 0, display: "flex" }}><I.ChevronsUD /></span>
              </div>
            </button>
          </div>

          {/* Error */}
          {err && (
            <div style={{ background: "rgba(220,38,38,0.15)", border: "1px solid rgba(220,38,38,0.35)", borderRadius: 14, padding: "12px 16px", marginTop: 4 }}>
              <p style={{ margin: 0, color: "#fca5a5", fontSize: 14 }}>{err}</p>
            </div>
          )}

          {/* Bottom CTA */}
          <button type="button" className="soft-btn soft-btn-primary" onClick={handleSubmit} style={{ width: "100%", marginTop: 20 }}>
            Continuar
          </button>
          </div>
          </div>
        </div>
      </div>

      {/* ── Capacidad: ventana flotante junto a su fila ── */}
      {showCap && (
        <GlassPopover anchorRef={capBtnRef} titulo="Capacidad del evento" listo={Number(capVal) > 0} onClose={() => setShowCap(false)}>
          <input
            ref={capRef} className="glass-pop-campo"
            type="number" min="0" max="1000" placeholder="Ilimitada"
            inputMode={tactil ? "none" : "numeric"} readOnly={tactil} tabIndex={tactil ? -1 : undefined}
            aria-label="Número máximo de asistentes"
            value={draft.capacityNum || ""}
            onChange={e => {
              const v = e.target.value;
              if (v === "" || (Number(v) >= 0 && Number(v) <= 1000)) up("capacityNum", v);
            }}
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); setShowCap(false); } }}
          />
          <div className="glass-pop-ops">
            {[50, 100, 200, 500].map(n => (
              <button key={n} type="button" aria-pressed={Number(capVal) === n} onClick={() => { capNueva.current = true; up("capacityNum", String(n)); }}>{n}</button>
            ))}
            <button type="button" style={{ flexGrow: 2.2 }} aria-pressed={!(Number(capVal) > 0)} onClick={() => { up("capacityNum", ""); setShowCap(false); }}>Ilimitada</button>
          </div>
          {tactil && (
            <div className="glass-pop-teclas">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map(k => (
                <button key={k} type="button" onClick={() => teclaCap(k)}>{k}</button>
              ))}
              <button type="button" aria-label="Borrar" onClick={() => teclaCap("borrar")}>
                <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5h11a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H9l-6.5-7Z" /><path d="m12 9.5 5 5M17 9.5l-5 5" /></svg>
              </button>
            </div>
          )}
          <div className="glass-pop-fila">
            <span>
              Lista de espera
              <small>{conCupo ? "Si se llena, pueden apuntarse" : "Elige primero un número"}</small>
            </span>
            <Toggle label="Lista de espera" value={conEspera} disabled={!conCupo} onChange={v => up("waitlistEnabled", v)} />
          </div>
        </GlassPopover>
      )}

      {/* ── Color del evento ── */}
      {showColor && (
        <GlassPopover anchorRef={colorBtnRef} titulo="Color del evento" onClose={() => setShowColor(false)}>
            {/* El de la portada, primero: es el que la app propone sola. */}
            {colorPortada && (
              <button type="button" className="ef-hover-fill"
                onClick={() => setDraft(p => ({ ...p, themeColor: colorPortada, themeColorManual: false, themeBlur: false }))}
                style={{
                  width: "100%", display: "flex", alignItems: "center", gap: 12,
                  padding: "8px 12px", marginBottom: 12, borderRadius: 14, cursor: "pointer", textAlign: "left",
                  background: !conBorroso && !draft.themeColorManual && draft.themeColor ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.08)",
                  border: "none",
                }}>
                <span style={{ width: 30, height: 30, borderRadius: "50%", flexShrink: 0, background: colorPortada, border: "1px solid rgba(255,255,255,0.25)" }} />
                <span style={{ flex: 1, fontSize: 14.5, color: TEXT, fontWeight: 600 }}>
                  El de tu portada
                </span>
                {!conBorroso && !draft.themeColorManual && draft.themeColor && <span style={{ color: TEXT, display: "flex" }}><I.Check /></span>}
              </button>
            )}
            {/* La propia foto, desenfocada, como fondo del evento. */}
            {draft.headerImage && (
              <button type="button" className="ef-hover-fill" aria-pressed={conBorroso}
                onClick={() => setDraft(p => ({ ...p, themeBlur: true, themeColor: colorPortada || p.themeColor || null, themeColorManual: false }))}
                style={{
                  width: "100%", display: "flex", alignItems: "center", gap: 12,
                  padding: "8px 12px", margin: "-4px 0 12px", borderRadius: 14, cursor: "pointer", textAlign: "left",
                  background: conBorroso ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.08)", border: "none",
                }}>
                <span style={{ width: 30, height: 30, borderRadius: "50%", flexShrink: 0, background: fondo ? `center / cover url("${fondo}")` : "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.25)" }} />
                <span style={{ flex: 1, fontSize: 14.5, color: TEXT, fontWeight: 600 }}>
                  Fondo borroso
                  <span style={{ display: "block", fontSize: 12, fontWeight: 400, color: "rgba(229,238,255,0.64)", marginTop: 1 }}>Tu foto, difuminada</span>
                </span>
                {conBorroso && <span style={{ color: TEXT, display: "flex" }}><I.Check /></span>}
              </button>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 40px)", justifyContent: "space-between", rowGap: 12 }}>
              {COLORES.map(c => {
                const activo = !conBorroso && draft.themeColorManual && draft.themeColor?.toLowerCase() === c;
                return (
                  <button key={c} type="button" aria-label={`Color ${c}`} title={c}
                    onClick={() => setDraft(p => ({ ...p, themeColor: c, themeColorManual: true, themeBlur: false }))}
                    style={{
                      width: 40, height: 40, borderRadius: "50%", cursor: "pointer", flexShrink: 0,
                      background: c, padding: 0,
                      border: activo ? "2px solid #ffffff" : "1px solid rgba(255,255,255,0.2)",
                      boxShadow: activo ? `0 0 0 4px ${c}55` : "none",
                      display: "flex", alignItems: "center", justifyContent: "center", color: "#fff",
                    }}>
                    {activo && <I.Check />}
                  </button>
                );
              })}
              {/* Cualquier otro color. Antes abría el selector del sistema con un
                  <input type="color" hidden>, y Safari de iOS no abre el de un
                  campo oculto: el "+" no hacía nada. Ahora es un selector
                  propio (tono + intensidad) que funciona igual en todas partes. */}
              {(() => {
                const propio = !conBorroso && draft.themeColorManual && draft.themeColor && !COLORES.includes(draft.themeColor.toLowerCase());
                return (
                  <button type="button" title="Otro color" aria-label="Elegir otro color" aria-expanded={colorLibre}
                    onClick={() => setColorLibre(v => !v)}
                    style={{
                      width: 40, height: 40, borderRadius: "50%", cursor: "pointer", flexShrink: 0, padding: 0,
                      border: propio || colorLibre ? "2px solid #ffffff" : "1px solid rgba(255,255,255,0.2)",
                      background: propio ? draft.themeColor : "conic-gradient(#e0574a,#d4b02f,#5aad4f,#2fa89c,#3d8ad9,#6a5ae0,#db5a94,#e0574a)",
                      display: "flex", alignItems: "center", justifyContent: "center", color: "#fff",
                    }}>
                    {propio ? <I.Check /> : <span style={{ width: 18, height: 18, borderRadius: "50%", background: "rgba(18,20,22,0.9)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 14, lineHeight: 1 }}>+</span>}
                  </button>
                );
              })()}
              <button type="button" title="Sin color" aria-label="Sin color" aria-pressed={!conBorroso && !draft.themeColor}
                onClick={() => setDraft(p => ({ ...p, themeColor: null, themeColorManual: true, themeBlur: false }))}
                style={{
                  width: 40, height: 40, borderRadius: "50%", cursor: "pointer", padding: 0, color: "rgba(229,238,255,0.8)",
                  background: "rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "center",
                  border: !conBorroso && !draft.themeColor ? "2px solid #ffffff" : "1px solid rgba(255,255,255,0.2)",
                }}>
                <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true"><path d="M5 19 19 5" /></svg>
              </button>
            </div>

            {colorLibre && (
              <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 14, padding: 12, marginTop: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <span style={{ width: 36, height: 36, borderRadius: "50%", background: colorDeHsl(tonoLibre, intensidadLibre), flexShrink: 0, border: "2px solid rgba(255,255,255,0.85)" }} />
                  <input type="range" className="ce-hue" min={0} max={359} value={tonoLibre} aria-label="Tono"
                    onChange={e => { const h = Number(e.target.value); setTonoLibre(h); setDraft(p => ({ ...p, themeColor: colorDeHsl(h, intensidadLibre), themeColorManual: true, themeBlur: false })); }} />
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  {[["Claro", 0], ["Medio", 1], ["Profundo", 2]].map(([etq, i]) => (
                    <button key={etq} type="button" className="ef-hover-fill" onClick={() => { setIntensidadLibre(i); setDraft(p => ({ ...p, themeColor: colorDeHsl(tonoLibre, i), themeColorManual: true, themeBlur: false })); }}
                      style={{
                        flex: 1, height: 36, borderRadius: 10, cursor: "pointer", fontSize: 13, fontWeight: 500,
                        border: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                        background: intensidadLibre === i ? "#ffffff" : "rgba(255,255,255,0.1)",
                        color: intensidadLibre === i ? "#000" : "#fff",
                      }}>
                      <span style={{ width: 12, height: 12, borderRadius: "50%", background: colorDeHsl(tonoLibre, i) }} />{etq}
                    </button>
                  ))}
                </div>
              </div>
            )}
        </GlassPopover>
      )}

      {/* ── Location modal (full-screen) ── */}
      {showLocModal && (
        <LocationSearch
          initialCity={draft.city}
          onSelect={item => {
            // Ahora también se guarda la CIUDAD (antes solo dirección y
            // coordenadas): sin ella el evento no salía al filtrar por ciudad
            // en Descubrir ni en su tarjeta.
            setDraft(p => ({ ...p, address: item.address, location: item.location, city: item.city || p.city, lat: item.lat, lng: item.lng }));
            setShowLocModal(false);
          }}
          onClose={() => setShowLocModal(false)}
        />
      )}
    </>
  );
}
