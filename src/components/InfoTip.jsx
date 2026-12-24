import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// "i" con su explicación en una ventanita de vidrio. Con ratón aparece al pasar
// por encima y se desvanece al salir; en táctil se abre al tocarla y se va al
// tocar fuera o desplazar. Va en un portal a <body>: las tarjetas recortan lo
// que se sale de ellas.
const MARGEN = 12;
const HUECO = 8;
const SALIDA = 180; // igual que la transición de .glass-tip

export default function InfoTip({ label, children }) {
  const id = useId();
  const btn = useRef(null);
  const caja = useRef(null);
  const [abierto, setAbierto] = useState(false);
  const [montado, setMontado] = useState(false); // sigue en el DOM mientras se desvanece
  const [pos, setPos] = useState(null);

  const abrir = () => { setMontado(true); setAbierto(true); };
  const cerrar = () => setAbierto(false);

  useEffect(() => {
    if (abierto || !montado) return;
    const t = setTimeout(() => { setMontado(false); setPos(null); }, SALIDA);
    return () => clearTimeout(t);
  }, [abierto, montado]);

  useLayoutEffect(() => {
    if (!montado || !btn.current || !caja.current) return;
    const b = btn.current.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = caja.current;
    const centro = b.left + b.width / 2;
    const arriba = b.top - HUECO - h >= MARGEN;
    const left = Math.max(MARGEN, Math.min(centro - w / 2, document.documentElement.clientWidth - MARGEN - w));
    setPos({ left, top: arriba ? b.top - HUECO - h : b.bottom + HUECO, transformOrigin: `${centro - left}px ${arriba ? "100%" : "0"}` });
  }, [montado, children]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e) => { if (!btn.current?.contains(e.target)) cerrar(); };
    const tecla = (e) => { if (e.key === "Escape") cerrar(); };
    document.addEventListener("pointerdown", fuera, true);
    document.addEventListener("keydown", tecla);
    window.addEventListener("scroll", cerrar, { passive: true, capture: true });
    return () => {
      document.removeEventListener("pointerdown", fuera, true);
      document.removeEventListener("keydown", tecla);
      window.removeEventListener("scroll", cerrar, { capture: true });
    };
  }, [abierto]);

  return (
    <>
      <button ref={btn} type="button" className="info-tip" aria-label={label} aria-describedby={montado ? id : undefined}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") abrir(); }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") cerrar(); }}
        onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) abrir(); }}
        onBlur={cerrar}
        onClick={(e) => { if (e.nativeEvent.pointerType !== "mouse" && abierto) cerrar(); else abrir(); }}>
        <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="M12 11v5.5M12 7.5v.01" /></svg>
      </button>
      {montado && createPortal(
        <div ref={caja} id={id} role="tooltip" className="glass-tip" data-abierto={(abierto && pos) ? "" : undefined} style={pos || { left: 0, top: 0 }}>{children}</div>,
        document.body
      )}
    </>
  );
}
