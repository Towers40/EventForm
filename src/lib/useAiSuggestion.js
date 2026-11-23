import { useCallback, useRef, useState } from "react";
import { api } from "./api.js";

/**
 * Pide al servidor una sugerencia de evento a partir de la portada
 * (POST /api/ai/suggest-event, ver server/ai.js).
 *
 * `run` se llama desde el propio manejador de la subida, no desde un efecto:
 * así la sugerencia arranca en cuanto la foto está lista, sin repetir la
 * petición en cada render. Si llega una respuesta vieja (se cambió la foto a
 * mitad), se descarta.
 *
 * estado: idle | loading | done | error | off (la IA no está activada)
 */
export function useAiSuggestion(token, setDraft) {
  const [state, setState] = useState({ estado: "idle" });
  const seq = useRef(0);

  const run = useCallback(async (image, draft = {}) => {
    if (!image || !token) return;
    const n = ++seq.current;
    setState({ estado: "loading" });
    try {
      const r = await api.suggestEvent(token, {
        image,
        // Lo que ya escribió el organizador: la IA lo respeta y lo mejora.
        draft: {
          title: draft.title || "", eventDescription: draft.eventDescription || "",
          location: draft.location || "", city: draft.city || "", isVirtual: Boolean(draft.isVirtual),
        },
      });
      if (n !== seq.current) return;
      setState({ estado: "done", id: r.id, sug: r.suggestion, meta: r.learnedFrom || {} });
      // Se guarda en el borrador para enlazar, al publicar, lo sugerido con lo
      // publicado: de esa diferencia aprende la IA.
      if (r.id) setDraft((p) => ({ ...p, aiSuggestionId: r.id }));
    } catch (e) {
      if (n !== seq.current) return;
      setState({
        estado: e.data?.error === "ai_not_configured" ? "off" : "error",
        error: e.message || "No pudimos generar la sugerencia.",
      });
    }
  }, [token, setDraft]);

  const close = useCallback(() => { seq.current++; setState({ estado: "idle" }); }, []);

  return { ...state, enabled: Boolean(token), run, close };
}
