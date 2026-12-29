import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { resolveLimit, hoursFor, minutesFor, clampToLimit, MINUTE_VALUES, MINUTE_STEP, duracionEvento } from "../lib/datetime.js";
import { CalendarioMes } from "../lib/astryx.jsx";
import { useScrollLock } from "../lib/useScrollLock.js";
import { mes, dia } from "../lib/i18n.js";

// Fecha y hora de Crear evento: una hoja con dos mitades, Inicio y Fin. Arriba
// se ve siempre en cuál se está (pastilla blanca) y lo ya elegido en cada una;
// al pulsar "Listo" en el inicio, la pastilla y el contenido se deslizan al fin.
// Nada se da por elegido solo: "Listo" sigue gris hasta que la persona toca un
// día Y una hora, en cada mitad.

const DIAS  = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
const MESES = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const MAX_YEAR = 2080;
// Tres filas (la elegida en el centro): la hoja tiene que caber en la parte
// visible del móvil con las barras de Safari puestas.
const ITEM_H = 44;
const pad2 = (n) => String(n).padStart(2, "0");

function masUnaHora(t) {
  const [h, m] = t.split(":").map(Number);
  return h >= 23 ? "23:45" : `${pad2(h + 1)}:${pad2(m || 0)}`;
}
function resumen(fecha, hora) {
  const partes = [];
  if (fecha) {
    const [y, m, d] = fecha.split("-").map(Number);
    partes.push(`${dia(new Date(y, m - 1, d).getDay(), "short", DIAS)} ${d} ${mes(m - 1, "short", MESES)}`);
  }
  if (hora) partes.push(hora);
  return partes.join(" · ");
}
/** Primer momento válido para el fin: el siguiente paso de minutos tras el inicio. */
function cotaFin({ startDate, startTime }) {
  if (!startDate || !startTime) return resolveLimit({ minDate: startDate });
  const [y, m, d] = startDate.split("-").map(Number);
  const [h, mi] = startTime.split(":").map(Number);
  const f = new Date(y, m - 1, d, h, (Math.floor(mi / MINUTE_STEP) + 1) * MINUTE_STEP);
  return resolveLimit({
    minDate: `${f.getFullYear()}-${pad2(f.getMonth() + 1)}-${pad2(f.getDate())}`,
    minTime: `${pad2(f.getHours())}:${pad2(f.getMinutes())}`,
  });
}
/** Si al mover el inicio el fin queda antes, se borra para que se elija otra vez. */
function quitarFinInvalido(p) {
  const mal = p.endDate && p.startDate && (p.endDate < p.startDate
    || (p.endDate === p.startDate && p.endTime && p.startTime && p.endTime <= p.startTime));
  return mal ? { ...p, endDate: "", endTime: "" } : p;
}

function Rueda({ items, valor, elegido, etiqueta, onElegir }) {
  const ref = useRef(null);
  const timer = useRef(null);
  // Solo cuenta como elección si la persona la movió o la tocó: colocarla al
  // abrir también dispara "scroll".
  const tocada = useRef(false);
  const [vivo, setVivo] = useState(() => Math.max(0, items.findIndex((i) => i.value === valor)));

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = vivo * ITEM_H;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tocar = () => { tocada.current = true; };
  const alDesplazar = () => {
    const idx = Math.max(0, Math.min(Math.round(ref.current.scrollTop / ITEM_H), items.length - 1));
    setVivo(idx);
    clearTimeout(timer.current);
    if (tocada.current) timer.current = setTimeout(() => onElegir(items[idx].value), 180);
  };
  const elegir = (idx) => {
    tocar();
    ref.current.scrollTo({ top: idx * ITEM_H, behavior: "smooth" });
    clearTimeout(timer.current);
    onElegir(items[idx].value);
  };

  return (
    <div className="dtp-rueda" data-elegido={elegido || undefined}>
      <div ref={ref} className="dtp-rueda-lista" role="listbox" aria-label={etiqueta} tabIndex={0}
        onScroll={alDesplazar} onWheel={tocar} onTouchMove={tocar}
        onKeyDown={(e) => {
          const paso = { ArrowDown: 1, ArrowUp: -1 }[e.key];
          if (paso) { e.preventDefault(); elegir(Math.max(0, Math.min(vivo + paso, items.length - 1))); }
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elegir(vivo); }
        }}>
        {items.map((it, i) => (
          <div key={it.value} role="option" aria-selected={elegido && i === vivo} data-vivo={i === vivo || undefined} onClick={() => elegir(i)}>
            {it.label}
          </div>
        ))}
      </div>
    </div>
  );
}

function Panel({ fecha, hora, limite, mesInicial, horaSugerida, onDia, onHora }) {
  // Lo que enseñan las ruedas: la hora elegida o, atenuada, una de partida.
  const visible = fecha === limite.date
    ? clampToLimit({ date: fecha, time: hora || horaSugerida }, limite).time
    : hora || horaSugerida;
  const [h, mCrudo] = visible.split(":").map(Number);
  const horas = hoursFor(fecha, limite);
  const minutos = minutesFor(fecha, h, limite);
  const cerca = MINUTE_VALUES.reduce((a, b) => (Math.abs(b - mCrudo) < Math.abs(a - mCrudo) ? b : a));
  const m = minutos.some((x) => x.value === cerca) ? cerca : minutos[0]?.value ?? 0;

  return (
    <div className="dtp-hoja-cuerpo">
      <div className="dtp-calendar">
        <CalendarioMes value={fecha || null} focusDate={fecha || mesInicial} min={limite.date} max={`${MAX_YEAR}-12-31`} onChange={onDia} />
      </div>
      {/* `key`: si cambian las horas posibles (hoy, o el día del inicio) la
          rueda se vuelve a colocar en su sitio. */}
      <div className="dtp-hora">
        <Rueda key={`h${horas[0]?.value}`} items={horas} valor={h} elegido={Boolean(hora)} etiqueta="Hora"
          onElegir={(v) => onHora(`${pad2(v)}:${pad2(m)}`)} />
        <span className="dtp-hora-sep" aria-hidden="true">:</span>
        <Rueda key={`m${minutos[0]?.value}`} items={minutos} valor={m} elegido={Boolean(hora)} etiqueta="Minutos"
          onElegir={(v) => onHora(`${pad2(h)}:${pad2(v)}`)} />
      </div>
    </div>
  );
}

const Listo = () => (
  <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);

/** `parte`: "inicio" | "fin", la mitad que se está editando. */
export default function EventDateSheet({ draft, setDraft, parte, setParte, onClose }) {
  const capa = useRef(null);
  useScrollLock(capa, ".dtp-hoja-cuerpo, .dtp-rueda-lista");
  // Al abrir ya sube la hoja entera: el contenido solo se desliza al cambiar.
  const [desliza, setDesliza] = useState(false);
  const cerrar = useRef(onClose);
  cerrar.current = onClose;
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") cerrar.current(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const inicioListo = Boolean(draft.startDate && draft.startTime);
  const finListo = Boolean(draft.endDate && draft.endTime);
  const enInicio = parte === "inicio";
  const listo = enInicio ? inicioListo : finListo;
  const fecha = enInicio ? draft.startDate : draft.endDate;
  const hora = enInicio ? draft.startTime : draft.endTime;
  const limInicio = resolveLimit();
  const limite = enInicio ? limInicio : cotaFin(draft);

  const ir = (p) => { if (p !== parte) { setDesliza(true); setParte(p); } };
  const guardar = (d, t) => setDraft((p) => {
    if (enInicio) {
      const f = d ?? p.startDate;
      const x = t ?? p.startTime;
      const time = f && x ? clampToLimit({ date: f, time: x }, limInicio).time : x || "";
      return quitarFinInvalido({ ...p, startDate: f || "", date: f || "", startTime: time });
    }
    const f = d ?? p.endDate;
    const x = t ?? p.endTime;
    const time = f && x ? clampToLimit({ date: f, time: x }, cotaFin(p)).time : x || "";
    return { ...p, endDate: f || "", endTime: time };
  });

  const duracion = duracionEvento(draft);
  const falta = !fecha && !hora ? "Elige el día y la hora" : !fecha ? "Elige el día" : "Elige la hora";
  const mitades = [
    { id: "inicio", titulo: "Inicio", valor: resumen(draft.startDate, draft.startTime), ok: inicioListo },
    { id: "fin", titulo: "Fin", valor: resumen(draft.endDate, draft.endTime), ok: finListo },
  ];

  return createPortal(
    <div ref={capa} className="dtp-hoja-fondo" onClick={onClose}>
      <div className="dtp-hoja" role="dialog" aria-modal="true" aria-label="Fecha y hora del evento" onClick={(e) => e.stopPropagation()}>
        <div className="dtp-mitades" role="tablist" data-parte={parte}>
          {mitades.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={x.id === parte}
              disabled={x.id === "fin" && !inicioListo} onClick={() => ir(x.id)}>
              <span className="dtp-mitad-t"><span data-i18n="evento">{x.titulo}</span>{x.ok && <Listo />}</span>
              <span className="dtp-mitad-v">{x.valor || "Sin elegir"}</span>
            </button>
          ))}
        </div>
        <div key={parte} className={`dtp-panel${desliza ? (enInicio ? " dtp-panel--izq" : " dtp-panel--der") : ""}`}>
          <p className="dtp-hoja-titulo" aria-live="polite">
            <span>{enInicio ? "¿Cuándo empieza?" : "¿Cuándo termina?"}</span>
            {!enInicio && duracion && <span className="dtp-duracion"><span>Dura</span> <span translate="no">{duracion}</span></span>}
          </p>
          <Panel fecha={fecha} hora={hora} limite={limite}
            mesInicial={enInicio ? limite.date : draft.startDate || limite.date}
            horaSugerida={enInicio ? "20:00" : masUnaHora(draft.startTime || "20:00")}
            onDia={(d) => guardar(d, null)} onHora={(t) => guardar(null, t)} />
        </div>
        <div className="dtp-hoja-pie">
          <button type="button" className={`soft-btn dtp-listo ${listo ? "soft-btn-primary" : "soft-btn-ghost"}`} disabled={!listo}
            onClick={() => (enInicio ? ir("fin") : onClose())}>
            {listo ? "Listo" : falta}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
