import { useEffect, useState } from "react";
import { miniaturaPortada } from "./images.js";

// Fondo borroso sacado de la portada ("Fondo borroso" en Color del evento).
// Se calcula UNA vez en un lienzo diminuto y el navegador solo lo estira: un
// `filter: blur()` a pantalla completa obligaría a rehacerlo en cada fotograma.
const LADO = 72;
const RADIO = 7;      // en píxeles del lienzo (~10 % del ancho de la pantalla)
const LUZ_MAX = 66;   // tope de luminosidad (0-255): el texto blanco siempre se lee
const VIVEZA = 1.35;  // el desenfoque apaga los colores; esto los devuelve

const cache = new Map(); // url → promesa con el data URL (o null)

function cargar(src) {
  return new Promise((ok, mal) => {
    const img = new Image();
    if (/^https?:/i.test(src)) img.crossOrigin = "anonymous"; // sin CORS no se pueden leer los píxeles
    img.onload = () => ok(img);
    img.onerror = mal;
    img.src = src;
  });
}

/** Una pasada de media móvil en horizontal o vertical; los bordes se repiten. */
function pasada(de, a, w, h, dx) {
  const [largo, otro, paso, salto] = dx ? [w, h, 4, w * 4] : [h, w, w * 4, 4];
  const n = RADIO * 2 + 1;
  for (let j = 0; j < otro; j++) for (let c = 0; c < 3; c++) {
    const base = j * salto + c;
    const en = (i) => de[base + Math.max(0, Math.min(largo - 1, i)) * paso];
    let suma = 0;
    for (let i = -RADIO; i <= RADIO; i++) suma += en(i);
    for (let i = 0; i < largo; i++) {
      a[base + i * paso] = suma / n;
      suma += en(i + RADIO + 1) - en(i - RADIO);
    }
  }
}

async function calcular(url) {
  const chica = miniaturaPortada(url, 160);
  const img = await cargar(chica).catch((e) => { if (chica === url) throw e; return cargar(url); });
  const c = document.createElement("canvas");
  c.width = c.height = LADO;
  const x = c.getContext("2d", { willReadFrequently: true });
  // Una portada con transparencia se funde sobre negro.
  x.fillStyle = "#000"; x.fillRect(0, 0, LADO, LADO);
  const s = Math.min(img.naturalWidth, img.naturalHeight);
  x.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, LADO, LADO);
  const datos = x.getImageData(0, 0, LADO, LADO);
  let a = Float32Array.from(datos.data), b = new Float32Array(a.length);
  // Tres medias móviles seguidas equivalen, a la vista, a un gaussiano.
  for (let i = 0; i < 3; i++) { pasada(a, b, LADO, LADO, true); pasada(b, a, LADO, LADO, false); }

  const luz = (r, g, l) => 0.2126 * r + 0.7152 * g + 0.0722 * l;
  for (let i = 0; i < a.length; i += 4) {
    const y = luz(a[i], a[i + 1], a[i + 2]);
    // Curva suave hacia el tope: lo muy claro baja mucho y lo demás casi nada
    // (bajar todo por igual dejaba la foto a oscuras por una sola zona blanca).
    const k = y > 0 ? (LUZ_MAX * (1 - Math.exp(-y / LUZ_MAX))) / y : 1;
    for (let j = 0; j < 3; j++) datos.data[i + j] = (y + (a[i + j] - y) * VIVEZA) * k;
    datos.data[i + 3] = 255;
  }
  x.putImageData(datos, 0, 0);
  return c.toDataURL("image/png");
}

export function fondoBorroso(url) {
  if (!url) return Promise.resolve(null);
  if (!cache.has(url)) {
    cache.set(url, calcular(url).catch(() => { cache.delete(url); return null; }));
  }
  return cache.get(url);
}

/** Data URL del fondo borroso de esa portada; null mientras carga o si falla. */
export function useFondoBorroso(url) {
  const [res, setRes] = useState(null); // { url, fondo }
  useEffect(() => {
    if (!url) return;
    let vivo = true;
    fondoBorroso(url).then((fondo) => { if (vivo) setRes({ url, fondo }); });
    return () => { vivo = false; };
  }, [url]);
  return url && res?.url === url ? res.fondo : null;
}
