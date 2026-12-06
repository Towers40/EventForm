// Código QR de cada entrada, generado AQUÍ (en el teléfono), sin servicios
// externos.
//
// Antes la imagen se pedía a api.qrserver.com, y con ella el código de la
// entrada —que es la llave para entrar al evento— viajaba a un tercero en cada
// visita. Ahora no sale del dispositivo: además funciona sin conexión, sale al
// instante y no depende de que ese servicio esté arriba.
//
// Es un QR estándar (corrección de errores M, margen de 2 módulos), el mismo que
// lee el escáner de la app y cualquier cámara. El servidor genera el PNG de los
// correos con la misma librería (server/mailer.js).

import QRCode from "qrcode";

const MARGEN = 2;
const cache = new Map();

function matriz(texto) {
  const clave = String(texto);
  let m = cache.get(clave);
  if (!m) {
    m = QRCode.create(clave, { errorCorrectionLevel: "M" }).modules;
    if (cache.size > 50) cache.clear();
    cache.set(clave, m);
  }
  return m;
}

/** SVG del QR como data URL, para usar en un <img>. Vectorial: nítido a cualquier tamaño. */
export function qrDataUrl(texto) {
  const m = matriz(texto);
  const n = m.size;
  const lado = n + MARGEN * 2;
  let d = "";
  // Un trazo por cada tramo horizontal de módulos negros (mucho más corto que
  // un cuadrado por módulo).
  for (let y = 0; y < n; y++) {
    let x = 0;
    while (x < n) {
      if (!m.get(y, x)) { x++; continue; }
      let fin = x;
      while (fin < n && m.get(y, fin)) fin++;
      d += `M${x + MARGEN} ${y + MARGEN}h${fin - x}v1h${x - fin}z`;
      x = fin;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" shape-rendering="crispEdges"><rect width="${lado}" height="${lado}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Dibuja el QR en un canvas (PDF de la entrada), con su margen blanco. */
export function drawQr(ctx, texto, x, y, tamaño) {
  const m = matriz(texto);
  const n = m.size;
  const paso = tamaño / (n + MARGEN * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, tamaño, tamaño);
  ctx.fillStyle = "#000000";
  for (let fy = 0; fy < n; fy++) {
    for (let fx = 0; fx < n; fx++) {
      if (!m.get(fy, fx)) continue;
      // +0.5 px de solape: evita las líneas finas entre módulos al escalar.
      ctx.fillRect(x + (fx + MARGEN) * paso, y + (fy + MARGEN) * paso, paso + 0.5, paso + 0.5);
    }
  }
}
