import { useState } from "react";
import { DirectionsSheet } from "./ui.jsx";
import MapaVectorial from "./MapaVectorial.jsx";

/**
 * Mapa del evento. Al tocarlo pregunta con qué app de navegación ir, en vez de
 * tener un botón aparte: el mapa ya es la señal visual de "aquí es", y pulsarlo
 * para que te lleve es lo que la gente espera.
 *
 * El mapa va quieto: así nadie lo arrastra sin querer al desplazar la página.
 */
// El mapa normal es MapaVectorial (colores de Mapas de Apple). Si no se puede
// pintar, queda el incrustado de OpenStreetMap, que no tiene versión oscura: se
// invierte la luz y se gira el tono 180° (el agua sigue azul y el verde, verde).
const MAPA_OSCURO = "invert(1) hue-rotate(180deg) saturate(0.7) brightness(1.1) contrast(0.9)";

export default function LocationMap({ lat, lng, height = 200, label, radius = 16 }) {
  const [abierto, setAbierto] = useState(false);
  const [sinVector, setSinVector] = useState(false);
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;

  const pad = 0.012;
  const bbox = `${ln - pad},${la - pad},${ln + pad},${la + pad}`;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${la}%2C${ln}`;

  return (
    <>
      <div
        role="button" tabIndex={0}
        aria-label={label ? `Cómo llegar a ${label}` : "Cómo llegar"}
        onClick={() => setAbierto(true)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setAbierto(true); } }}
        style={{
          position: "relative", borderRadius: radius, overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.12)", cursor: "pointer",
          boxShadow: "0 6px 22px rgba(0,0,0,0.3)", background: "#16181c",
        }}
      >
        {sinVector ? (
          <iframe
            title="Mapa del evento"
            src={src}
            style={{ width: "100%", height, border: "none", display: "block", pointerEvents: "none", filter: MAPA_OSCURO }}
            loading="lazy"
          />
        ) : <MapaVectorial lat={la} lng={ln} height={height} onFallo={() => setSinVector(true)} />}
        {/* Pista de que el mapa es pulsable. */}
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "flex-end", justifyContent: "flex-end", padding: 10, pointerEvents: "none" }}>
          <span style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            background: "rgba(13,18,32,0.86)", color: "#ffffff",
            backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
            border: "1px solid rgba(255,255,255,0.16)", borderRadius: 100,
            padding: "7px 13px", fontSize: 12.5, fontWeight: 600,
          }}>
            <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 11 19-8-8 19-2-9-9-2z" />
            </svg>
            Cómo llegar
          </span>
        </div>
      </div>

      <DirectionsSheet lat={la} lng={ln} abierto={abierto} onCerrar={() => setAbierto(false)} />
    </>
  );
}

/**
 * "Cómo llegar" para un evento con dirección pero sin punto en el mapa (la
 * dirección escrita que no estaba en OpenStreetMap): misma hoja de apps, que
 * buscan la dirección por texto.
 */
export function DirectionsChip({ destino }) {
  const [abierto, setAbierto] = useState(false);
  if (!destino) return null;
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className="ef-hover-fill"
        style={{
          display: "inline-flex", alignItems: "center", gap: 6, marginTop: 12,
          background: "var(--tf-surface)", color: "#ffffff", border: "none", borderRadius: 100,
          padding: "9px 14px", fontSize: 13.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
        }}>
        <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m3 11 19-8-8 19-2-9-9-2z" />
        </svg>
        Cómo llegar
      </button>
      <DirectionsSheet destino={destino} abierto={abierto} onCerrar={() => setAbierto(false)} />
    </>
  );
}
