// Términos y condiciones (organizadores y asistentes), con el contrato de
// transmisión de datos organizador → Scan In. Texto en src/legal/terminos.js.
import LegalPage from "../legal/LegalPage.jsx";
import docs from "../legal/terminos.js";

const OTRO = {
  href: "/privacidad",
  label: { es: "Ver la Política de privacidad", en: "See the Privacy policy", pt: "Ver a Política de privacidade" },
};

export default function TermsPage() {
  return <LegalPage docs={docs} otro={OTRO} />;
}
