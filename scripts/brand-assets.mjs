// Genera todos los recursos de marca de Scan In a partir del logo original.
//
//   node scripts/brand-assets.mjs
//
// Fuente: marca/scanin-logo.svg (la boleta "scan in★" sin fondo). De ahí salen
// el favicon, los iconos de la app, la imagen que se ve al compartir el enlace
// (og-image) y las copias limpias que usa la web. Si cambia el logo, se
// reemplaza ese archivo y se vuelve a ejecutar este script: nada más.
//
// Los PNG se pintan con Chrome sin ventana (ya está en el Mac de desarrollo),
// para no añadir dependencias de imagen al proyecto.

import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PUB = join(ROOT, "public");
const BRAND = join(PUB, "brand");
mkdirSync(BRAND, { recursive: true });

// ── Logo original, sin el manifiesto C2PA (≈8 KB que el navegador no usa) ──
const limpiar = (svg) => svg
  .replace(/<metadata[\s\S]*?<\/metadata>/, "")
  .replace(/\s+xmlns:c2pa="[^"]*"/, "")
  .trim() + "\n";

const logo = limpiar(readFileSync(join(ROOT, "marca/scanin-logo.svg"), "utf8"));
const logoFondo = limpiar(readFileSync(join(ROOT, "marca/scanin-logo-fondo.svg"), "utf8"));

// El dibujo de la boleta y su caja (el viewBox del logo sin fondo).
const DIBUJO = logo.slice(logo.indexOf("<g "), logo.lastIndexOf("</svg>")).trim();
const [BX, BY, BW, BH] = logo.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);

// Fondo de la marca: verde casi negro con dos tramas de puntos.
const FONDO = "#1a2620";

/**
 * Compone un SVG de W×H con la boleta centrada.
 * @param ancho   ancho de la boleta en px
 * @param rx      radio de las esquinas del fondo (0 = a sangre)
 * @param puntos  escala de la trama (0 = fondo liso, para tamaños diminutos)
 * @param fondo   false = transparente
 */
function componer({ W, H, ancho, rx = 0, puntos = W / 560, fondo = true }) {
  const s = ancho / BW;
  const tx = (W - BW * s) / 2 - BX * s;
  const ty = (H - BH * s) / 2 - BY * s;
  const p = puntos;
  const tramas = fondo && p > 0
    ? `<defs><pattern id="d1" width="${9 * p}" height="${9 * p}" patternUnits="userSpaceOnUse"><circle cx="${4.5 * p}" cy="${4.5 * p}" r="${1.5 * p}" fill="#000" fill-opacity=".4"/></pattern><pattern id="d2" width="${13 * p}" height="${13 * p}" patternUnits="userSpaceOnUse" x="${4 * p}" y="${6 * p}"><circle cx="${6.5 * p}" cy="${6.5 * p}" r="${1.2 * p}" fill="#fff" fill-opacity=".12"/></pattern></defs>`
    : "";
  const capas = !fondo ? "" : [
    `<rect width="${W}" height="${H}" rx="${rx}" fill="${FONDO}"/>`,
    p > 0 ? `<rect width="${W}" height="${H}" rx="${rx}" fill="url(#d1)"/><rect width="${W}" height="${H}" rx="${rx}" fill="url(#d2)"/>` : "",
  ].join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Scan In">
<title>Scan In</title>
${tramas}${capas}<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(5)})">${DIBUJO}</g>
</svg>
`;
}

// ── Pintar SVG → PNG con Chrome ─────────────────────────────────────────────
const TMP = mkdtempSync(join(tmpdir(), "scanin-"));
let n = 0;
function png(svg, W, H, destino) {
  // Chrome tiene un tamaño mínimo de ventana: se pinta en una página grande y
  // se recorta a la esquina con una captura a escala 1.
  const html = join(TMP, `p${n++}.html`);
  writeFileSync(html, `<!doctype html><html><head><style>html,body{margin:0;background:transparent}svg{display:block}</style></head><body>${svg}</body></html>`);
  const lado = Math.max(W, H, 400);
  const out = join(TMP, `p${n}.png`);
  execFileSync(CHROME, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
    `--window-size=${lado},${lado}`, "--default-background-color=00000000",
    `--screenshot=${out}`, `file://${html}`,
  ], { stdio: "ignore" });
  writeFileSync(destino, recortar(readFileSync(out), W, H));
}

// Recorte mínimo de un PNG RGBA de 8 bits sin dependencias (zlib de Node).
import { inflateSync, deflateSync, crc32 } from "node:zlib";
function recortar(buf, W, H) {
  let off = 8, ancho = 0, tipo = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const t = buf.toString("ascii", off + 4, off + 8);
    const d = buf.subarray(off + 8, off + 8 + len);
    if (t === "IHDR") { ancho = d.readUInt32BE(0); tipo = d[9]; if (d[8] !== 8) throw new Error("PNG no es de 8 bits"); }
    if (t === "IDAT") idat.push(d);
    off += 12 + len;
  }
  const bpp = tipo === 6 ? 4 : tipo === 2 ? 3 : (() => { throw new Error("tipo PNG " + tipo); })();
  const raw = inflateSync(Buffer.concat(idat));
  const fila = ancho * bpp;
  // Deshacer los filtros de cada fila.
  const px = Buffer.alloc((fila) * H);
  let prev = Buffer.alloc(fila);
  for (let y = 0; y < H; y++) {
    const f = raw[y * (fila + 1)];
    const src = raw.subarray(y * (fila + 1) + 1, (y + 1) * (fila + 1));
    const cur = Buffer.alloc(fila);
    for (let i = 0; i < fila; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      cur[i] = (src[i] + pred) & 255;
    }
    cur.copy(px, y * fila);
    prev = cur;
  }
  // Volver a codificar W×H en RGBA.
  const out = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) {
    out[y * (W * 4 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const s = y * fila + x * bpp, d = y * (W * 4 + 1) + 1 + x * 4;
      out[d] = px[s]; out[d + 1] = px[s + 1]; out[d + 2] = px[s + 2]; out[d + 3] = bpp === 4 ? px[s + 3] : 255;
    }
  }
  const chunk = (t, d) => {
    const l = Buffer.alloc(4); l.writeUInt32BE(d.length);
    const td = Buffer.concat([Buffer.from(t, "ascii"), d]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([l, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(out, { level: 9 })), chunk("IEND", Buffer.alloc(0)),
  ]);
}

// .ico con PNG dentro (lo admiten todos los navegadores actuales).
function ico(pngs) {
  const cab = Buffer.alloc(6 + 16 * pngs.length);
  cab.writeUInt16LE(0, 0); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(pngs.length, 4);
  let off = cab.length;
  pngs.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    cab[e] = size >= 256 ? 0 : size; cab[e + 1] = size >= 256 ? 0 : size;
    cab.writeUInt16LE(1, e + 4); cab.writeUInt16LE(32, e + 6);
    cab.writeUInt32LE(data.length, e + 8); cab.writeUInt32LE(off, e + 12);
    off += data.length;
  });
  return Buffer.concat([cab, ...pngs.map((p) => p.data)]);
}

// ── Salidas ─────────────────────────────────────────────────────────────────
// Copias limpias para la web (encabezado, correos, etc.).
writeFileSync(join(BRAND, "scanin-logo.svg"), logo);
writeFileSync(join(BRAND, "scanin-logo-fondo.svg"), logoFondo);
png(componer({ W: 960, H: Math.round(960 * BH / BW), ancho: 960, fondo: false }), 960, Math.round(960 * BH / BW), join(BRAND, "scanin-logo.png"));
// La que viaja incrustada en los correos (se ve a 150 px): pequeña a propósito.
mkdirSync(join(ROOT, "server/assets"), { recursive: true });
png(componer({ W: 450, H: Math.round(450 * BH / BW), ancho: 450, fondo: false }), 450, Math.round(450 * BH / BW), join(ROOT, "server/assets/scanin-logo.png"));

// Favicon: esquinas redondeadas; por debajo de 64 px la trama solo ensucia.
const favicon = (W) => componer({ W, H: W, ancho: W * 0.94, rx: W * 0.22, puntos: W >= 64 ? W / 560 : 0 });
writeFileSync(join(PUB, "favicon.svg"), favicon(64));
const ICO = [16, 32, 48].map((size) => {
  const f = join(TMP, `ico-${size}.png`);
  png(favicon(size), size, size, f);
  return { size, data: readFileSync(f) };
});
writeFileSync(join(PUB, "favicon.ico"), ico(ICO));
writeFileSync(join(PUB, "icon-16.png"), ICO[0].data);
writeFileSync(join(PUB, "icon-32.png"), ICO[1].data);

// Iconos de la app. iOS redondea el suyo: el de 180 va a sangre.
const icono = (W, rx) => componer({ W, H: W, ancho: W * 0.86, rx });
png(icono(180, 0), 180, 180, join(PUB, "icon-180.png"));
png(icono(192, 192 * 0.22), 192, 192, join(PUB, "icon-192.png"));
png(icono(512, 512 * 0.22), 512, 512, join(PUB, "icon-512.png"));
// Android recorta los "maskable" en círculo: la boleta cabe en el 80 % central.
png(componer({ W: 512, H: 512, ancho: 512 * 0.66 }), 512, 512, join(PUB, "icon-512-maskable.png"));
writeFileSync(join(PUB, "icon.svg"), icono(1024, 224));
// Fuente para los iconos nativos (Capacitor): a sangre, sin redondeo.
writeFileSync(join(ROOT, "assets/logo.svg"), icono(1024, 0));

// Vista previa al compartir el enlace (WhatsApp, Instagram, X…): solo el logo.
png(componer({ W: 1200, H: 630, ancho: 660, puntos: 2 }), 1200, 630, join(PUB, "og-image.png"));

// Pestaña anclada de Safari: silueta de la boleta en un color.
const siluetas = [...logo.matchAll(/<path d="(M28 0[^"]+|M302 26[^"]+)"/g)].map((m) => m[1]);
writeFileSync(join(PUB, "mask-icon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BX} ${BY - (BW - BH) / 2} ${BW} ${BW}"><g transform="rotate(-6 210 118)"><path d="${siluetas[0]}"/><g transform="rotate(8 302 140)"><path d="${siluetas[1]}"/></g></g></svg>\n`);

rmSync(TMP, { recursive: true, force: true });
console.log("Recursos de marca generados en public/ y assets/.");
