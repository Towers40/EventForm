// Página legal (Política de privacidad, Términos). El texto completo vive en
// src/legal/<documento>.js por idioma: los textos legales no se traducen frase
// a frase con el diccionario de la app, van enteros en cada idioma. La versión
// en español es la que rige; las otras son traducciones de cortesía.
//
// Los datos de la empresa salen de shared/legal.js (EMPRESA): mientras un dato
// sea null no se muestra. Se completan cuando exista la representación legal.

import { Link } from "react-router-dom";
import { EMPRESA, LEGAL_VERSION } from "../../shared/legal.js";
import { useLang } from "../lib/i18n.js";

const RELLENO = {
  correo: EMPRESA.correo,
  web: EMPRESA.web,
  marca: EMPRESA.marca,
};
// Sustituye {correo}, {web}… en el texto por su valor.
const rellenar = (t) => String(t).replace(/\{(\w+)\}/g, (m, k) => (RELLENO[k] ?? m));

function Bloque({ b }) {
  if (b.ul) return <ul>{b.ul.map((li, i) => <li key={i}>{rellenar(li)}</li>)}</ul>;
  if (b.h3) return <h3 style={{ fontSize: 16, margin: "18px 0 6px", color: "#fff" }}>{rellenar(b.h3)}</h3>;
  return <p>{rellenar(b.p)}</p>;
}

/** `docs` = { es, en, pt }; cada uno { title, effective, note?, labels, sections }. */
export default function LegalPage({ docs, otro }) {
  const lang = useLang();
  const d = docs[lang] || docs.es;
  const L = d.labels;
  const ficha = [
    [L.razonSocial, EMPRESA.razonSocial],
    [L.nit, EMPRESA.nit],
    [L.domicilio, EMPRESA.domicilio],
    [L.direccion, EMPRESA.direccion],
    [L.telefono, EMPRESA.telefono],
    [L.correo, EMPRESA.correo],
    [L.web, EMPRESA.web],
  ].filter(([, v]) => v);

  return (
    <article translate="no" lang={lang} style={{ maxWidth: 720, margin: "0 auto", padding: "32px 20px 80px", lineHeight: 1.65, color: "var(--tf-desc)" }}>
      <Link to="/" style={{ fontWeight: 500, color: "#ffffff" }}>← {L.volver}</Link>
      <h1 style={{ fontSize: 28, lineHeight: 1.2, marginTop: 24, color: "#fff", letterSpacing: "-0.02em" }}>{d.title}</h1>
      <p style={{ color: "var(--tf-muted)", fontSize: 14 }}>
        {L.version} {LEGAL_VERSION} · {d.effective}
      </p>
      {d.note && (
        <p style={{ fontSize: 13.5, color: "var(--tf-muted)", background: "var(--tf-surface)", borderRadius: 14, padding: "10px 14px" }}>{d.note}</p>
      )}

      <div className="panel-card" style={{ padding: "14px 18px", margin: "18px 0 8px" }}>
        <p style={{ margin: "0 0 6px", fontWeight: 600, color: "#fff" }}>{EMPRESA.marca}</p>
        {ficha.map(([k, v]) => (
          <p key={k} style={{ margin: 0, fontSize: 14 }}><span style={{ color: "var(--tf-muted)" }}>{k}:</span> {v}</p>
        ))}
      </div>

      {d.sections.map((s, i) => (
        <section key={i}>
          <h2 style={{ fontSize: 19, margin: "28px 0 8px", color: "#fff", letterSpacing: "-0.01em" }}>{i + 1}. {s.h}</h2>
          {s.blocks.map((b, j) => <Bloque key={j} b={b} />)}
        </section>
      ))}

      <p style={{ marginTop: 36, fontSize: 14 }}>
        <Link to={otro.href} style={{ color: "#34d399" }}>{otro.label[lang] || otro.label.es}</Link>
      </p>
    </article>
  );
}

