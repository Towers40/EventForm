// Publica la dirección del scroll en `document.documentElement.dataset.scrollDir`
// ("up" | "down"), que la barra inferior usa para retraerse al bajar y
// expandirse al subir. Escucha en fase de captura para cubrir también los
// contenedores internos con scroll propio. Solo escribe cuando la dirección
// cambia: nada por cada evento de scroll.
//
// Antes también escribía --scroll-tint en <html> en cada evento para oscurecer
// un fondo que ya no existe. Una variable en la raíz se hereda, así que el
// navegador recalculaba los estilos de toda la página en cada evento (dic 2026:
// ~30 % del hilo principal durante el scroll con la CPU de un móvil medio).
// No volver a poner variables en la raíz que cambien con el scroll.

const DIR_UMBRAL_PX = 6;   // ignora micro-movimientos y el rebote táctil
const DIR_TOPE_PX   = 24;  // cerca del inicio la barra siempre está expandida

let dirActual = null;
// Última posición significativa de cada contenedor. Es un WeakMap y no una
// variable suelta porque cada uno tiene su propio scroll: con una sola
// referencia, el primer evento tras cambiar de contenedor se perdía fijándola.
const ultimoTop = new WeakMap();

function setDir(valor) {
  if (valor === dirActual) return;
  dirActual = valor;
  document.documentElement.dataset.scrollDir = valor;
}

function actualizarDireccion(target, top) {
  if (top <= DIR_TOPE_PX) { ultimoTop.set(target, top); setDir("up"); return; }
  const previo = ultimoTop.get(target);
  if (previo === undefined) { ultimoTop.set(target, top); setDir("down"); return; }
  const delta = top - previo;
  // Por debajo del umbral no se guarda la posición, así que varios movimientos
  // pequeños en la misma dirección acaban sumando y disparando el cambio.
  if (Math.abs(delta) < DIR_UMBRAL_PX) return;
  ultimoTop.set(target, top);
  setDir(delta > 0 ? "down" : "up");
}

function readScroll(target) {
  if (target instanceof Element && target !== document.documentElement && target !== document.body) {
    const max = target.scrollHeight - target.clientHeight;
    if (max <= 0) return null;
    return { top: target.scrollTop, max };
  }
  // Sin leer scrollHeight: obligaría a recalcular el layout en cada evento.
  return { top: window.scrollY || document.documentElement.scrollTop || 0 };
}

function onScroll(e) {
  const s = readScroll(e.target);
  if (!s) return;
  actualizarDireccion(e.target, s.top);
}

export function initScrollTint() {
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  setDir("up");
}
