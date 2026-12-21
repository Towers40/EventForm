// Puerta LIGERA a las piezas de Astryx (src/components/AstryxPiezas.jsx).
// Astryx pesa ~90 KB gzip de JS + ~49 KB de CSS, así que se carga aparte:
// mientras llega, cada pieza pinta un sustituto propio del mismo tamaño y
// aspecto (la barra plana de siempre, un hueco, nuestro botón). Así el panel
// y el onboarding se abren tan rápido como antes de añadir Astryx.
//
// Uso: Calendar (fecha en Crear evento; rango en el Dashboard), ProgressBar (onboarding, escáner,
// Dashboard), AvatarGroup (Dashboard) y Button (solo dentro de esas piezas).
// Para añadir otra pieza: exportarla en AstryxPiezas.jsx y envolverla aquí.

import { lazy, Suspense } from "react";

const piezas = () => import("../components/AstryxPiezas.jsx");
const BarraAx    = lazy(() => piezas().then((m) => ({ default: m.BarraProgreso })));
const GrupoAx    = lazy(() => piezas().then((m) => ({ default: m.GrupoAvatares })));
const CalendarAx = lazy(() => piezas().then((m) => ({ default: m.CalendarioMes })));
const RangoAx    = lazy(() => piezas().then((m) => ({ default: m.CalendarioRango })));
const ListoAx    = lazy(() => piezas().then((m) => ({ default: m.BotonListo })));

/** Sustituto de la barra mientras carga Astryx: mismo alto y colores. */
function BarraPlana({ valor, max, alto, lleno }) {
  const p = max > 0 ? Math.min(100, (valor / max) * 100) : 0;
  const radio = alto <= 3 ? 0 : alto;
  return (
    <div style={{ height: alto, borderRadius: radio, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
      <div style={{ width: `${p}%`, height: "100%", borderRadius: radio, background: lleno ? "#f87171" : "#34d399" }} />
    </div>
  );
}

/**
 * Barra de progreso (Astryx ProgressBar) en esmeralda. `alto` en px (3, 4, 6,
 * 8 o 10; ver `.pb-alto-*` en typeform.css). Con `avisarLleno`, a partir del
 * 90 % se pone roja (aforo casi agotado). `etiqueta` no se ve: la leen los
 * lectores de pantalla (añadirla a los diccionarios de idioma).
 */
export function BarraProgreso({ valor, max = 100, etiqueta, alto = 8, avisarLleno = false }) {
  const tope = max > 0 ? max : 1;
  const v = Math.min(Math.max(valor || 0, 0), tope);
  const props = { valor: v, max: tope, etiqueta, alto, lleno: avisarLleno && v / tope >= 0.9 };
  return (
    <Suspense fallback={<BarraPlana {...props} />}>
      <BarraAx {...props} />
    </Suspense>
  );
}

/** Fila de avatares con iniciales (Astryx AvatarGroup) y "+N" para el resto. */
export function GrupoAvatares({ nombres, resto = 0, etiqueta }) {
  return (
    <Suspense fallback={<div style={{ height: 28 }} />}>
      <GrupoAx nombres={nombres} resto={resto} etiqueta={etiqueta} />
    </Suspense>
  );
}

/** Calendario de mes (Astryx Calendar), selección de un día ISO (YYYY-MM-DD). */
export function CalendarioMes(props) {
  return (
    <Suspense fallback={<div style={{ height: 330 }} />}>
      <CalendarAx {...props} />
    </Suspense>
  );
}

/** Calendario para elegir un rango de días: `value` = { start, end } ISO. */
export function CalendarioRango(props) {
  return (
    <Suspense fallback={<div style={{ height: 330 }} />}>
      <RangoAx {...props} />
    </Suspense>
  );
}

/** Botón "Listo" de las ventanas emergentes (Astryx Button). */
export function BotonListo({ onClick }) {
  return (
    <Suspense fallback={<button type="button" className="soft-btn soft-btn-ghost" style={{ width: "100%" }} onClick={onClick}>Listo</button>}>
      <ListoAx onClick={onClick} />
    </Suspense>
  );
}
