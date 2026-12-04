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
