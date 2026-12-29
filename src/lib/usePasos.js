import { useCallback, useEffect, useRef, useState } from "react";

// Pantallas que cambian sin cambiar de URL (formulario → crear cuenta → código,
// evento → inscripción → entrada, login → olvidé mi contraseña). Cada una es un
// paso del historial: la flecha de la app, el botón atrás del navegador y el
// gesto del móvil hacen lo mismo, volver a la pantalla anterior.
//
// Conserva el estado que React Router guarda en el historial (idx, key).
const estado = () => window.history.state || {};

/**
 * `retomar(paso)`: al montar (recarga, o volver desde otra página) dice si se
 * puede seguir en el paso que guardó el historial. Sin ella se empieza de cero.
 */
export function usePasos(inicial, retomar) {
  const primero = useRef(inicial).current;
  const [paso, setPaso] = useState(() => {
    const previo = estado().efPaso;
    return previo != null && retomar?.(previo) ? previo : primero;
  });
  const alMontar = useRef(paso).current;

  useEffect(() => {
    const st = estado();
    if (st.efPaso != null && st.efPaso !== alMontar) {
      window.history.replaceState({ ...st, efPaso: alMontar }, "");
    }
    const alVolver = (e) => setPaso(e.state?.efPaso ?? primero);
    window.addEventListener("popstate", alVolver);
    return () => window.removeEventListener("popstate", alVolver);
  }, [alMontar, primero]);

  /** Avanza: abre un paso nuevo encima del actual. */
  const ir = useCallback((p) => {
    window.history.pushState({ ...estado(), efPaso: p, efPropio: true }, "");
    setPaso(p);
  }, []);
  /** Cambia el paso actual por otro (no se puede volver al anterior). */
  const cambiar = useCallback((p) => {
    window.history.replaceState({ ...estado(), efPaso: p }, "");
    setPaso(p);
  }, []);
  /** Vuelve al paso anterior; si no se llegó desde otro, va a `alterno`. */
  const volver = useCallback((alterno) => {
    if (estado().efPropio) window.history.back(); else cambiar(alterno ?? primero);
  }, [cambiar, primero]);

  return [paso, { ir, cambiar, volver }];
}
