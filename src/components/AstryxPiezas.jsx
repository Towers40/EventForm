// Piezas de Astryx (@astryxdesign/core) con la piel de Scan In. Este módulo es
// PESADO (~90 KB gzip de JS + ~49 KB de CSS): no importarlo directamente, sino
// a través de src/lib/astryx.jsx, que lo carga aparte y pinta un sustituto
// ligero mientras llega, para que la primera pantalla no lo espere.
//
// * Cada pieza va dentro de <Ambito>: da el idioma de la app y la clase
//   `.astryx-scope`, donde typeform.css define los tokens de Astryx con los
//   colores, la letra y las formas de Scan In.
// * Sin <Theme>/defineTheme de Astryx: su motor de temas añadía ~33 KB gzip y
//   sus tokens son variables CSS normales (--color-accent…).
// * Su CSS va en capas (@layer): cualquier regla nuestra sin capa gana.
// * No ejecutar `astryx init`: escribe su propia guía en CLAUDE.md.

import "@astryxdesign/core/astryx.css";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Calendar } from "@astryxdesign/core/Calendar";
import { Button } from "@astryxdesign/core/Button";
import { AvatarGroup, AvatarGroupOverflow } from "@astryxdesign/core/AvatarGroup";
import { Avatar } from "@astryxdesign/core/Avatar";
import esCatalog from "@astryxdesign/core/locales/es-ES.json";
import ptCatalog from "@astryxdesign/core/locales/pt-BR.json";
import { getLocale, useLang } from "../lib/i18n.js";

// Textos propios de Astryx (p. ej. "Mes siguiente" del calendario) en el
// idioma de la app. El inglés viene por defecto.
const MENSAJES = { "es-CO": esCatalog, "pt-BR": ptCatalog };

function Ambito({ children }) {
  useLang(); // al cambiar de idioma, Astryx también cambia
  return (
    <InternationalizationProvider locale={getLocale()} messages={MENSAJES}>
      <div className="astryx-scope">{children}</div>
    </InternationalizationProvider>
  );
}

export function BarraProgreso({ valor, max, etiqueta, alto, lleno }) {
  return (
    <Ambito>
      <ProgressBar
        className={`pb-alto-${alto}`}
        value={valor}
        max={max}
        label={etiqueta}
        isLabelHidden
        variant={lleno ? "error" : "success"}
      />
    </Ambito>
  );
}

export function GrupoAvatares({ nombres, resto, etiqueta }) {
  return (
    <Ambito>
      {/* translate="no": son nombres de personas, no texto de la interfaz. */}
      <span translate="no" style={{ display: "inline-flex" }}>
        <AvatarGroup size="sm" aria-label={etiqueta}>
          {nombres.map((n, i) => <Avatar key={i} name={n} />)}
          {resto > 0 && <AvatarGroupOverflow count={resto} />}
        </AvatarGroup>
      </span>
    </Ambito>
  );
}

export function CalendarioMes({ value, focusDate, min, max, onChange }) {
  return (
    <Ambito>
      <Calendar mode="single" value={value} focusDate={focusDate} min={min} max={max} onChange={onChange} />
    </Ambito>
  );
}

/** Calendario para elegir un rango (Dashboard → periodo "Fechas"). Semana de
 *  lunes a domingo, como el periodo "Semana". */
export function CalendarioRango({ value, focusDate, min, max, onChange }) {
  return (
    <Ambito>
      <Calendar mode="range" value={value} focusDate={focusDate} min={min} max={max} weekStartsOn={1} onChange={onChange} />
    </Ambito>
  );
}

export function BotonListo({ onClick }) {
  return (
    <Ambito>
      <Button label="Listo" variant="secondary" size="lg" style={{ width: "100%" }} onClick={onClick} />
    </Ambito>
  );
}
