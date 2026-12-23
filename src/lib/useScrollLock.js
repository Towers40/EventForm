import { useLayoutEffect } from "react";

/**
 * Mientras está activo, la página de debajo no se mueve: ni con la rueda ni
 * arrastrando el dedo fuera de lo que se desplaza dentro de la ventana.
 * `ref`: la capa a pantalla completa. `zonas`: selector de lo que sí se
 * desplaza dentro de ella.
 */
export function useScrollLock(ref, zonas) {
  useLayoutEffect(() => {
    const { documentElement: html, body } = document;
    const antes = [html.style.overflow, body.style.overflow, body.style.paddingRight];
    // Con barra de desplazamiento fija (Windows), su hueco se compensa para
    // que nada salte de lado.
    const barra = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (barra > 0) body.style.paddingRight = `${barra}px`;
    // Safari de iOS arrastra la página aunque tenga overflow: hidden. No puede
    // ser pasivo, y React los pone pasivos: por eso va a mano.
    const capa = ref.current;
    const frenar = (e) => {
      if (e.target.type === "range") return; // deslizadores: necesitan el arrastre
      const zona = e.target.closest?.(zonas);
      if (!zona || zona.scrollHeight <= zona.clientHeight) e.preventDefault();
    };
    capa?.addEventListener("touchmove", frenar, { passive: false });
    return () => {
      capa?.removeEventListener("touchmove", frenar);
      [html.style.overflow, body.style.overflow, body.style.paddingRight] = antes;
    };
  }, [ref, zonas]);
}
