import { useEffect, useState } from "react";
import { miniaturaPortada } from "./images.js";

// Fondo borroso sacado de la portada ("Fondo borroso" en Color del evento).
// Se calcula UNA vez en un lienzo diminuto y el navegador solo lo estira: un
// `filter: blur()` a pantalla completa obligaría a rehacerlo en cada fotograma.
// Se tiene que RECONOCER la foto (siluetas, luces), solo que desenfocada: con
// un desenfoque mayor quedaban manchas de color, igual que un color plano.
const LADO = 256;     // lado mayor del lienzo
const RADIO = 2;      // en píxeles del lienzo (~1 % del ancho)
const LUZ_MAX = 90;   // tope de luminosidad (0-255): el texto blanco siempre se lee
const VIVEZA = 1.15;  // el desenfoque apaga los colores; esto los devuelve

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
  const chica = miniaturaPortada(url, 400);
  const img = await cargar(chica).catch((e) => { if (chica === url) throw e; return cargar(url); });
  // La foto entera, con su proporción: el encuadre lo pone la capa al estirarla.
  const k = LADO / Math.max(img.naturalWidth, img.naturalHeight);
  const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  // Una portada con transparencia se funde sobre negro.
  x.fillStyle = "#000"; x.fillRect(0, 0, w, h);
  x.drawImage(img, 0, 0, w, h);
  const datos = x.getImageData(0, 0, w, h);
  let a = Float32Array.from(datos.data), b = new Float32Array(a.length);
  // Tres medias móviles seguidas equivalen, a la vista, a un gaussiano.
  for (let i = 0; i < 3; i++) { pasada(a, b, w, h, true); pasada(b, a, w, h, false); }

  const luz = (r, g, l) => 0.2126 * r + 0.7152 * g + 0.0722 * l;
  // Se oscurece todo por igual (una curva aplastaba las luces y la foto dejaba
  // de reconocerse), tomando como blanco el 3 % más claro: un destello suelto
  // no deja el resto a oscuras.
  const luces = new Float32Array(a.length / 4);
  for (let i = 0; i < a.length; i += 4) luces[i / 4] = luz(a[i], a[i + 1], a[i + 2]);
  const claro = [...luces].sort((p, q) => p - q)[Math.floor(luces.length * 0.97)];
  const base = Math.min(0.8, LUZ_MAX / Math.max(1, claro));
  for (let i = 0; i < a.length; i += 4) {
    const y = luces[i / 4];
    const f = Math.min(base, LUZ_MAX / Math.max(1, y));
    for (let j = 0; j < 3; j++) datos.data[i + j] = (y + (a[i + j] - y) * VIVEZA) * f;
    datos.data[i + 3] = 255;
  }
  x.putImageData(datos, 0, 0);
  return c.toDataURL("image/jpeg", 0.9);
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
