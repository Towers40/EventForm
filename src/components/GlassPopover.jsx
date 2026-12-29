import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useScrollLock } from "../lib/useScrollLock.js";

// Ventana pequeña de "vidrio" (liquid glass) que flota junto a la fila que la
// abre: no empuja la página ni ocupa la pantalla. Se cierra con "Listo",
// tocando fuera o con Escape. Va en un portal a <body> y su sitio se calcula
// con la zona VISIBLE (visualViewport), para que el teclado no la tape. La
// página de debajo no se mueve mientras está abierta.
// `listo`: true pone "Listo" en verde (ya se eligió algo).
// `menu`: lista de opciones, sin título ni "Listo" (elegir una ya la cierra).
const MARGEN = 12;
const HUECO = 8;

export default function GlassPopover({ anchorRef, titulo, ancho = 336, listo = false, menu = false, onClose, children }) {
  const ref = useRef(null);
  const todo = useRef(null);
  useScrollLock(todo, ".glass-pop");
  const cerrar = useRef(onClose);
  cerrar.current = onClose;
  const [pos, setPos] = useState(null);

  useLayoutEffect(() => {
    const vv = window.visualViewport;
    const colocar = () => {
      const ancla = anchorRef.current?.getBoundingClientRect();
      const caja = ref.current;
      if (!ancla || !caja) return;
      const arriba = (vv?.offsetTop ?? 0) + MARGEN;
      const abajo = (vv ? vv.offsetTop + vv.height : window.innerHeight) - MARGEN;
      const w = Math.min(menu ? ancla.width : ancho, document.documentElement.clientWidth - MARGEN * 2);
      const h = Math.min(caja.scrollHeight + 2, abajo - arriba);
      // Debajo si cabe; si no, encima; si tampoco, lo más cerca posible.
      const cabeDebajo = ancla.bottom + HUECO + h <= abajo;
      const top = cabeDebajo ? ancla.bottom + HUECO : ancla.top - HUECO - h;
      setPos({
        top: Math.max(arriba, Math.min(top, abajo - h)),
        left: Math.max(MARGEN, ancla.right - w),
        width: w, maxHeight: abajo - arriba,
        origen: cabeDebajo ? "top right" : "bottom right",
      });
    };
    colocar();
    // El contenido puede crecer (selector de color propio).
    const ro = new ResizeObserver(colocar);
    if (ref.current?.firstElementChild) ro.observe(ref.current.firstElementChild);
    window.addEventListener("resize", colocar);
    window.addEventListener("scroll", colocar, { passive: true });
    vv?.addEventListener("resize", colocar);
    vv?.addEventListener("scroll", colocar);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", colocar);
      window.removeEventListener("scroll", colocar);
      vv?.removeEventListener("resize", colocar);
      vv?.removeEventListener("scroll", colocar);
    };
  }, [anchorRef, ancho, menu]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") cerrar.current(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return createPortal(
    <div ref={todo}>
      <div className="glass-pop-capa" onClick={onClose} />
      <div ref={ref} className="glass-pop" role="dialog" aria-label={titulo}
        style={pos
          ? { top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxHeight, transformOrigin: pos.origen }
          : { top: 0, left: 0, width: ancho, opacity: 0 }}>
        <div className="glass-pop-cuerpo" style={menu ? { padding: 6 } : undefined}>
          {!menu && <div className="glass-pop-cab">
            <p>{titulo}</p>
            <button type="button" data-listo={listo || undefined} onClick={onClose}>Listo</button>
          </div>}
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
