// Aviso para aceptar la versión vigente de los Términos y la Política.
//
// Lo ven las cuentas creadas antes de esa versión (o cuando cambia de forma
// sustancial, ver LEGAL_VERSION en shared/legal.js). Para un organizador es
// importante: al aceptar queda como Responsable de los datos de sus asistentes
// y autoriza a Scan In a tratarlos como Encargado. El servidor guarda fecha y
// versión.
import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../lib/api.js";
import { LEGAL_VERSION } from "../../shared/legal.js";

export default function TermsUpdateCard() {
  const { user, token, patchUser } = useAuth();
  const [marcado, setMarcado] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!user || !token || user.termsVersion === LEGAL_VERSION) return null;

  const aceptar = async () => {
    if (!marcado) { setErr("Marca la casilla para continuar."); return; }
    setBusy(true); setErr("");
    try {
      const { user: u } = await api.acceptTerms(token, LEGAL_VERSION);
      patchUser({ termsVersion: u?.termsVersion || LEGAL_VERSION, termsAcceptedAt: u?.termsAcceptedAt || Date.now() });
    } catch (e) {
      setErr(e.message || "No se pudo guardar");
    } finally { setBusy(false); }
  };

  return (
    <section className="panel-card" style={{ padding: "18px 18px 16px", marginBottom: 20 }}>
      <h2 style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 600, color: "#fff", letterSpacing: "-0.01em" }}>
        Actualizamos los Términos y la Política de privacidad
      </h2>
      <p style={{ margin: "0 0 12px", fontSize: 14, color: "var(--tf-muted)", lineHeight: 1.5 }}>
        Ahora queda claro que, como organizador, eres el responsable de los datos de tus
        asistentes y Scan In los trata por tu cuenta como encargado.
      </p>
      <label style={{ display: "flex", gap: 12, alignItems: "flex-start", cursor: "pointer", marginBottom: 12 }}>
        <input type="checkbox" checked={marcado} onChange={(e) => { setMarcado(e.target.checked); setErr(""); }}
          style={{ width: 20, height: 20, marginTop: 1, accentColor: "#34d399", flexShrink: 0 }} />
        <span style={{ fontSize: 14, color: "var(--tf-muted)", lineHeight: 1.5 }}>
          Acepto los <a href="/terminos" target="_blank" rel="noopener noreferrer" style={{ color: "#fff" }}>Términos y condiciones</a> y
          la <a href="/privacidad" target="_blank" rel="noopener noreferrer" style={{ color: "#fff" }}>Política de privacidad</a>.
        </span>
      </label>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button type="button" className="soft-btn soft-btn-secondary" onClick={aceptar} disabled={busy}>
          {busy ? "Guardando…" : "Aceptar"}
        </button>
        {err && <span style={{ fontSize: 13, color: "#f87171", fontWeight: 600 }}>{err}</span>}
      </div>
    </section>
  );
}
