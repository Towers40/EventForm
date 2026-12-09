import { lazy, Suspense } from "react";
import { useMediaQuery } from "../lib/useMediaQuery.js";

// Se carga aparte para no retrasar la primera pantalla: mientras llega, el
// fondo es el negro de siempre.
const GradientWaves = lazy(() => import("./GradientWaves.jsx"));

const CAPA = { position: "fixed", inset: 0, zIndex: -1, pointerEvents: "none" };

/**
 * Fondo animado de toda la app: olas en esmeralda oscuro sobre el negro.
 * Fijo detrás de todo: z-index -1 lo deja encima del negro de body::before
 * (-2) y debajo del tinte de body::after, que va después en el DOM.
 * Sin toques: con ratón la cámara sigue al cursor; en táctil queda quieta
 * para que deslizar la página no la mueva. Sin WebGL2 o con
 * "reducir movimiento" se queda en negro o congelada (lo resuelve el componente).
 */
export default function AppBackground() {
  const raton = useMediaQuery("(hover: hover) and (pointer: fine)");
  return (
    <div aria-hidden="true" style={CAPA}>
      <Suspense fallback={null}>
        <GradientWaves
          horizonColor="#022c22"
          waveColor="#065f46"
          crestColor="#34d399"
          speed={0.3}
          brightness={0.8}
          opacity={0.75}
          grain={0.08}
          quality={raton ? "medium" : "low"}
          dpr={1}
          mouseInteraction={raton}
          parallaxStrength={0.3}
          swellOnClick={false}
        />
      </Suspense>
    </div>
  );
}
