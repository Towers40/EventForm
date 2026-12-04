import { useEffect, useState } from "react";
import { DISCOVER_CATEGORIES } from "../lib/categories.js";
import { getLocale, mes, dia } from "../lib/i18n.js";

// Panel de sugerencias con IA del formulario de crear evento. La petición la
// lleva useAiSuggestion (src/lib/useAiSuggestion.js); aquí solo se muestra lo
// sugerido y se aplica al borrador. Nada se aplica solo: el organizador elige
// qué usar, campo a campo o todo de una vez (y puede deshacerlo).
//
// Sin color de acción: el esmeralda es del CTA de la pantalla ("Continuar").
// Lo ya aplicado se marca en blanco, como cualquier estado seleccionado.

const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const CAT_LABEL = Object.fromEntries(DISCOVER_CATEGORIES.map((c) => [c.slug, c.label]));
const PASOS = ["Leyendo la imagen…", "Revisando tus eventos anteriores…", "Pensando el nombre y la descripción…", "Calculando hora y precio…"];

const pad2 = (n) => String(n).padStart(2, "0");
const localDate = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
function addDays(str, n) {
  const [y, m, d] = str.split("-").map(Number);
  return localDate(new Date(y, m - 1, d + n, 12));
}
function nextWeekday(wd) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  const diff = ((wd - d.getDay() + 7) % 7) || 7; // nunca hoy: casi seguro ya es tarde para anunciarlo
  d.setDate(d.getDate() + diff);
  return localDate(d);
}
function plusHours(t, h) {
  const [hh, mm] = t.split(":").map(Number);
  return `${pad2((hh + h) % 24)}:${pad2(mm)}`;
}

/**
 * Fecha y hora que pondría la sugerencia sobre el borrador actual. La fecha
 * del flyer manda; si no hay, se respeta la que ya eligió el organizador; si
 * tampoco, el próximo día de la semana sugerido. Si el fin pasa de medianoche,
 * termina al día siguiente.
 */
function scheduleFrom(s, p) {
  if (!s?.startTime) return null;
  const now = new Date();
  const hoy = localDate(now);
  const ahora = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  let fecha;
  if (s.date && s.date > hoy) fecha = s.date;
  else if (p.startDate && p.startDate > hoy) fecha = p.startDate;
  else if (p.startDate === hoy && s.startTime > ahora) fecha = hoy;
  else fecha = nextWeekday(s.weekday ?? 5);
  const fin = s.endTime || plusHours(s.startTime, 2);
  return { date: fecha, startDate: fecha, startTime: s.startTime, endDate: fin <= s.startTime ? addDays(fecha, 1) : fecha, endTime: fin };
}

/** Descripción + puntos fuertes en viñetas (la página pública respeta los saltos de línea). */
function composeDescription(s) {
  const puntos = (s.keyPoints || []).map((k) => `• ${k}`).join("\n");
  return [s.description, puntos].filter(Boolean).join("\n\n");
}

const pricePatch = (s) => (s.isPaid
  ? { priceType: "paid", isPaid: true, price: s.price }
  : { priceType: "free", isPaid: false, price: "" });

const draftPrice = (p) => ((p.isPaid || p.priceType === "paid") && Number(p.price) > 0 ? Number(p.price) : 0);
const cop = (n) => `$${Number(n).toLocaleString(getLocale())} COP`;

function scheduleLabel(sc) {
  if (!sc) return "";
  const [y, m, d] = sc.startDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return `${dia(dt.getDay(), "short", DIAS)} ${d} ${mes(m - 1, "short", MESES)} · ${sc.startTime} – ${sc.endTime}`;
}

const Spark = ({ size = 18, className }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M11 3c.5 4.2 1.8 6.9 3.7 8.3 1.4 1 3.2 1.5 5.8 1.7-4.2.5-6.9 1.8-8.3 3.7-1 1.4-1.5 3.2-1.7 5.8-.5-4.2-1.8-6.9-3.7-8.3-1.4-1-3.2-1.5-5.8-1.7 4.2-.5 6.9-1.8 8.3-3.7 1-1.4 1.5-3.2 1.7-5.8z" />
    <path d="M19 1.5c.2 1.5.6 2.4 1.3 2.9.5.4 1.1.5 2 .6-1.5.2-2.4.6-2.9 1.3-.4.5-.5 1.1-.6 2-.2-1.5-.6-2.4-1.3-2.9-.5-.4-1.1-.5-2-.6 1.5-.2 2.4-.6 2.9-1.3.4-.5.5-1.1.6-2z" />
  </svg>
);
const IcoX = () => (
  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
);
const IcoRedo = () => (
  <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.6-6.4" /><path d="M21 4v5h-5" /></svg>
);

const card = { background: "var(--tf-surface)", borderRadius: 20, padding: "16px 16px 14px", marginBottom: 12 };
const label = { fontSize: 12.5, fontWeight: 600, color: "var(--tf-muted)", margin: 0 };

function CloseBtn({ onClick }) {
  return (
    <button type="button" className="ef-hover-fill" onClick={onClick} aria-label="Cerrar sugerencias"
      style={{ width: 32, height: 32, borderRadius: 10, border: "none", background: "transparent", color: "var(--tf-muted)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
      <IcoX />
    </button>
  );
}

function UseBtn({ applied, onClick, children = "Usar" }) {
  return (
    <button type="button" className="ef-hover-fill" onClick={onClick} aria-pressed={applied}
      style={{
        flexShrink: 0, height: 32, padding: "0 13px", borderRadius: 10, border: "none", cursor: "pointer",
        fontSize: 13, fontWeight: 600, fontFamily: "inherit",
        background: applied ? "#fff" : "var(--tf-surface-2)", color: applied ? "#000" : "#fff",
      }}>
      {applied ? "✓ Aplicado" : children}
    </button>
  );
}

function Fila({ titulo, valor, applied, onUse, children, nota }) {
  return (
    <div style={{ padding: "12px 0", borderTop: "1px solid var(--tf-divider)" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={label}>{titulo}</p>
          {valor && <p style={{ margin: "3px 0 0", fontSize: 15.5, fontWeight: 600, color: "var(--tf-text)", letterSpacing: "-0.01em", lineHeight: 1.35 }}>{valor}</p>}
        </div>
        <UseBtn applied={applied} onClick={onUse} />
      </div>
      {children}
      {nota && <p style={{ margin: "6px 0 0", fontSize: 12.5, color: "var(--tf-muted)", lineHeight: 1.4 }}>{nota}</p>}
    </div>
  );
}

function Cargando() {
  const [paso, setPaso] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setPaso((n) => Math.min(n + 1, PASOS.length - 1)), 3200);
    return () => clearInterval(t);
  }, []);
  return (
    <section style={card} aria-live="polite" aria-busy="true">
      <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--tf-text)" }}>
        <Spark className="ai-spark" />
        <span style={{ fontSize: 15.5, fontWeight: 600, letterSpacing: "-0.01em" }}>Analizando tu portada</span>
      </div>
      <p style={{ margin: "6px 0 14px", fontSize: 13, color: "var(--tf-muted)" }}>{PASOS[paso]}</p>
      {[62, 92, 78].map((w) => <div key={w} className="ai-shimmer" style={{ width: `${w}%`, height: 12, marginBottom: 9 }} />)}
    </section>
  );
}

function aprendidoDe(meta = {}) {
  const n = meta.hostEvents || 0;
  const c = meta.corrections || 0;
  if (!n) return meta.platformEvents ? "Basado en tu portada y en eventos parecidos de Scan In." : "Basado en tu portada.";
  const base = `Basado en tu portada y en ${n === 1 ? "tu evento anterior" : `tus ${n} eventos anteriores`}`;
  return c ? `${base}, y en cómo ajustaste ${c === 1 ? "una sugerencia" : `${c} sugerencias`}.` : `${base}.`;
}

/**
 * ai: lo que devuelve useAiSuggestion. onRun: vuelve a pedir la sugerencia.
 * hasImage: si no hay portada no se ofrece nada (no hay qué analizar).
 */
export default function AiSuggestPanel({ ai, draft, setDraft, onRun, hasImage }) {
  const [antes, setAntes] = useState(null); // copia para "Deshacer" tras "Aplicar todo"
  const [verMas, setVerMas] = useState(false);

  if (!ai.enabled) return null;

  if (ai.estado === "loading") return <Cargando />;

  if (ai.estado === "off") {
    return (
      <div style={{ ...card, display: "flex", alignItems: "center", gap: 10, padding: "10px 10px 10px 16px" }}>
        <span style={{ color: "var(--tf-muted)", display: "flex" }}><Spark size={16} /></span>
        <p style={{ flex: 1, margin: 0, fontSize: 13, color: "var(--tf-muted)" }}>Las sugerencias con IA aún no están activadas.</p>
        <CloseBtn onClick={ai.close} />
      </div>
    );
  }

  if (ai.estado === "error") {
    return (
      <section style={card} role="alert">
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
          <span style={{ color: "var(--tf-muted)", display: "flex", marginTop: 2 }}><Spark size={16} /></span>
          <p style={{ flex: 1, margin: 0, fontSize: 14, color: "var(--tf-desc)", lineHeight: 1.45 }}>{ai.error}</p>
          <CloseBtn onClick={ai.close} />
        </div>
        {hasImage && (
          <button type="button" className="soft-btn soft-btn-ghost ef-hover-fill" onClick={onRun} style={{ width: "100%", marginTop: 12 }}>
            Reintentar
          </button>
        )}
      </section>
    );
  }

  if (ai.estado !== "done" || !ai.sug) {
    if (!hasImage) return null;
    // Portada puesta pero sin sugerencia (evento que se edita, o se cerró el
    // panel): se ofrece pedirla.
    return (
      <button type="button" className="ef-hover-fill" onClick={onRun}
        style={{ ...card, width: "100%", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 12, textAlign: "left", fontFamily: "inherit", padding: "13px 16px" }}>
        <span style={{ color: "var(--tf-text)", display: "flex" }}><Spark /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 15, fontWeight: 600, color: "var(--tf-text)" }}>Sugerir con IA</span>
          <span style={{ display: "block", fontSize: 12.5, color: "var(--tf-muted)", marginTop: 2 }}>Nombre, descripción, hora y precio a partir de tu portada</span>
        </span>
      </button>
    );
  }

  const s = ai.sug;
  const sched = scheduleFrom(s, draft);
  const desc = composeDescription(s);
  const hecho = {
    title: draft.title === s.title,
    desc: (draft.eventDescription || "") === desc,
    time: Boolean(sched) && draft.startDate === sched.startDate && draft.startTime === sched.startTime && draft.endTime === sched.endTime,
    price: Boolean(draft.isPaid || draft.priceType === "paid") === s.isPaid && draftPrice(draft) === (s.isPaid ? s.price : 0),
  };
  // Al aplicar cualquier campo se pone también la categoría si aún no hay:
  // se elige en el paso siguiente y así ya llega marcada.
  const conCategoria = (p) => (p.category ? {} : { category: s.category });
  const aplicar = (patch) => setDraft((p) => ({ ...p, ...conCategoria(p), ...patch }));

  function aplicarTodo() {
    setAntes({
      title: draft.title, eventDescription: draft.eventDescription, category: draft.category,
      date: draft.date, startDate: draft.startDate, startTime: draft.startTime, endDate: draft.endDate, endTime: draft.endTime,
      priceType: draft.priceType, isPaid: draft.isPaid, price: draft.price,
    });
    setDraft((p) => ({
      ...p, title: s.title, eventDescription: desc, category: s.category,
      ...(scheduleFrom(s, p) || {}), ...pricePatch(s),
    }));
  }

  const todo = hecho.title && hecho.desc && (hecho.time || !sched) && hecho.price;
  const tipo = [s.eventType, CAT_LABEL[s.category]].filter(Boolean).join(" · ");

  return (
    <section style={card} aria-label="Sugerencias de IA">
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
        <span style={{ color: "var(--tf-text)", display: "flex", marginTop: 1 }}><Spark /></span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 15.5, fontWeight: 600, color: "var(--tf-text)", letterSpacing: "-0.01em" }}>Sugerencias de IA</p>
          {tipo && <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--tf-desc)" }}>{tipo}</p>}
          <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--tf-faint)", lineHeight: 1.4 }}>
            {aprendidoDe(ai.meta)}{s.confidence === "baja" ? " La imagen no deja claro el evento: revisa los datos." : ""}
          </p>
        </div>
        <CloseBtn onClick={ai.close} />
      </div>

      <div style={{ marginTop: 12 }}>
        {s.title && (
          <Fila titulo="Nombre" valor={s.title} applied={hecho.title} onUse={() => aplicar({ title: s.title })}>
            {s.altTitles?.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {s.altTitles.map((t) => {
                  const activo = draft.title === t;
                  return (
                    <button key={t} type="button" className="ef-hover-fill" onClick={() => aplicar({ title: t })} aria-pressed={activo}
                      style={{ border: "none", borderRadius: 10, padding: "7px 11px", fontSize: 13, fontFamily: "inherit", cursor: "pointer", textAlign: "left", lineHeight: 1.3,
                        background: activo ? "#fff" : "var(--tf-field)", color: activo ? "#000" : "var(--tf-desc)", fontWeight: activo ? 600 : 500 }}>
                      {t}
                    </button>
                  );
                })}
              </div>
            )}
          </Fila>
        )}

        {s.description && (
          <Fila titulo="Descripción y puntos fuertes" applied={hecho.desc} onUse={() => aplicar({ eventDescription: desc })}>
            {/* Plegada: solo el primer párrafo, hasta 3 líneas. La línea en
                blanco entre párrafos contaba como línea del recorte y el texto
                se cortaba sin ofrecer "Ver más". */}
            <p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--tf-desc)", lineHeight: 1.55, whiteSpace: "pre-wrap",
              ...(verMas ? {} : { display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }) }}>
              {verMas ? s.description : s.description.split("\n\n")[0]}
            </p>
            {(s.description.includes("\n\n") || s.description.length > 150) && (
              <button type="button" onClick={() => setVerMas((v) => !v)}
                style={{ background: "none", border: "none", padding: "4px 0 0", color: "var(--tf-text)", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                {verMas ? "Ver menos" : "Ver más"}
              </button>
            )}
            {s.keyPoints?.length > 0 && (
              <ul style={{ margin: "8px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 5 }}>
                {s.keyPoints.map((k) => (
                  <li key={k} style={{ display: "flex", gap: 8, fontSize: 14, color: "var(--tf-text)", lineHeight: 1.4 }}>
                    <span aria-hidden="true" style={{ color: "var(--tf-muted)" }}>•</span>{k}
                  </li>
                ))}
              </ul>
            )}
          </Fila>
        )}

        {sched && (
          <Fila titulo={s.date ? "Fecha y hora (del flyer)" : "Fecha y hora"} valor={scheduleLabel(sched)} nota={s.timeReason}
            applied={hecho.time} onUse={() => setDraft((p) => ({ ...p, ...conCategoria(p), ...scheduleFrom(s, p) }))} />
        )}

        <Fila titulo="Precio" valor={s.isPaid ? cop(s.price) : "Gratis"} nota={s.priceReason}
          applied={hecho.price} onUse={() => aplicar(pricePatch(s))} />
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
        {todo && antes
          ? <button type="button" className="soft-btn soft-btn-secondary" style={{ flex: 1 }}
              onClick={() => { setDraft((p) => ({ ...p, ...antes })); setAntes(null); }}>
              Deshacer
            </button>
          : <button type="button" className="soft-btn soft-btn-secondary" style={{ flex: 1 }} onClick={aplicarTodo} disabled={todo}>
              {todo ? "✓ Todo aplicado" : "Aplicar todo"}
            </button>}
        <button type="button" className="soft-btn soft-btn-ghost ef-hover-fill" onClick={onRun} aria-label="Pedir otra sugerencia" title="Otra sugerencia"
          style={{ width: 52, padding: 0, flexShrink: 0 }}>
          <IcoRedo />
        </button>
      </div>
    </section>
  );
}
