// Identidad de marca Scan In, centralizada para usarla en toda la app.
//
// El logo es la boleta "scan in★" (marca/scanin-logo.svg). Ya lleva el nombre
// dentro, así que NO se escribe el nombre al lado ni debajo del logo.
// Los iconos, el favicon y la imagen para compartir el enlace salen del mismo
// archivo con `node scripts/brand-assets.mjs` (ver marca/README.md).
export const BRAND_NAME    = "Scan In";
export const CONTACT_EMAIL = "tapinwalletcol@gmail.com";

export const LOGO_SRC = "/brand/scanin-logo.svg";
const RATIO = 453.8 / 283; // ancho / alto del logo

/** Logo de Scan In (boleta con el nombre). `height` en px. */
export function ScanInLogo({ height = 36, style, className }) {
  return (
    <img
      src={LOGO_SRC}
      alt={BRAND_NAME}
      width={Math.round(height * RATIO)}
      height={height}
      draggable={false}
      className={className}
      style={{ display: "block", width: Math.round(height * RATIO), height, flexShrink: 0, ...style }}
    />
  );
}

/** La boleta del logo dibujada a trazo, como los demás iconos de la interfaz. */
export function IcoBoleta({ size = 18, strokeWidth = 2 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <g transform="rotate(-6 12 12)">
        <path d="M15 5.5H3A2 2 0 0 0 1 7.5v2.2a2.4 2.4 0 0 1 0 4.6v2.2a2 2 0 0 0 2 2h12Z" />
        <g transform="rotate(8 15 12)">
          <path d="M15 5.5h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-6" />
          <path d="M19 10.6v2.8" />
        </g>
      </g>
    </svg>
  );
}
