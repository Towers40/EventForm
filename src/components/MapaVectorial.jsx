import { useEffect, useRef, useState } from "react";
import { ESTILO_MAPA, PUNTOS } from "../lib/estiloMapa.js";

// Disco del color del tipo de sitio con borde claro, como los de Apple.
function disco(color) {
  const c = document.createElement("canvas");
  c.width = c.height = 30;
  const x = c.getContext("2d");
  x.beginPath(); x.arc(15, 15, 12, 0, 7); x.fillStyle = color; x.fill();
  x.lineWidth = 2.5; x.strokeStyle = "rgba(255,255,255,0.92)"; x.stroke();
  x.beginPath(); x.arc(15, 15, 3.6, 0, 7); x.fillStyle = "#fff"; x.fill();
  return x.getImageData(0, 0, 30, 30);
}

/**
 * Dibujo del mapa, quieto (los toques los recibe LocationMap) y centrado en el
 * punto del evento. La librería pesa ~210 KB: se descarga solo cuando el mapa
 * está por entrar en pantalla. `onFallo` si no hay WebGL o no llegan las
 * teselas: LocationMap pone entonces el mapa de OpenStreetMap de siempre.
 */
export default function MapaVectorial({ lat, lng, height, onFallo }) {
  const caja = useRef(null);
  const [listo, setListo] = useState(false);
  const fallo = useRef(onFallo);
  useEffect(() => { fallo.current = onFallo; });

  useEffect(() => {
    let vivo = true, mapa = null, reloj = 0;
    const falla = () => { if (vivo) { vivo = false; fallo.current?.(); } };
    const ver = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      ver.disconnect();
      reloj = setTimeout(falla, 12000);
      try {
        const { default: gl } = await import("maplibre-gl");
        if (!vivo) return;
        mapa = new gl.Map({
          container: caja.current, style: ESTILO_MAPA, center: [lng, lat], zoom: 15.2,
          interactive: false, attributionControl: false, fadeDuration: 0,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        });
        mapa.on("styleimagemissing", ({ id }) => {
          const color = PUNTOS[id.replace("punto-", "")];
          if (color && !mapa.hasImage(id)) mapa.addImage(id, disco(color), { pixelRatio: 2 });
        });
        mapa.on("load", () => { clearTimeout(reloj); if (vivo) setListo(true); });
      } catch { falla(); }
    }, { rootMargin: "300px" });
    ver.observe(caja.current);
    return () => { vivo = false; ver.disconnect(); clearTimeout(reloj); mapa?.remove(); setListo(false); };
  }, [lat, lng]);

  return (
    <div style={{ position: "relative", height, background: "#26282c" }}>
      <div ref={caja} aria-hidden="true" style={{ position: "absolute", inset: 0, opacity: listo ? 1 : 0, transition: "opacity 0.3s" }} />
      {/* Alfiler: la punta cae justo en el centro, que es el evento. */}
      <svg width={40} height={50} viewBox="0 0 40 50" aria-hidden="true"
        style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -47px)", filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.45))" }}>
        <path d="M20 47c-1-5-4-7.5-7.5-9.3a18 18 0 1 1 15 0C24 39.5 21 42 20 47Z" fill="#ff453a" stroke="#fff" strokeWidth="2" />
        <circle cx="20" cy="21" r="6" fill="#fff" />
      </svg>
      {/* Reconocimiento que exigen los datos del mapa. */}
      <span translate="no" style={{ position: "absolute", left: 9, bottom: 7, maxWidth: "calc(100% - 165px)", fontSize: 9.5, lineHeight: 1.3, color: "rgba(229,238,255,0.62)", textShadow: "0 0 3px #1d1f22, 0 0 3px #1d1f22", zIndex: 1 }}
        onClick={(e) => e.stopPropagation()}>
        <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer" style={{ color: "inherit", textDecoration: "none" }}>OpenFreeMap</a>{" "}
        <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer" style={{ color: "inherit", textDecoration: "none" }}>© OpenMapTiles</a>{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" style={{ color: "inherit", textDecoration: "none" }}>© OpenStreetMap</a>
      </span>
    </div>
  );
}
