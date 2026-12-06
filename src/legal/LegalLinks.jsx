// Enlaces a la Política de privacidad y a los Términos. Van en el pie de la
// app, en Descubrir y en la bienvenida: la política debe estar a mano en todo
// momento, no solo al inscribirse.
import { Link } from "react-router-dom";

export default function LegalLinks({ style }) {
  const a = { color: "inherit", textDecoration: "underline", textUnderlineOffset: 3 };
  return (
    <nav aria-label="Legal" style={{ fontSize: 12, color: "rgba(229,238,255,0.45)", display: "flex", gap: 14, justifyContent: "center", ...style }}>
      <Link to="/privacidad" style={a}>Privacidad</Link>
      <Link to="/terminos" style={a}>Términos</Link>
    </nav>
  );
}
