// Política de privacidad y tratamiento de datos. El texto está en
// src/legal/privacidad.js (es, en, pt); la versión en español es la que rige.
import LegalPage from "../legal/LegalPage.jsx";
import docs from "../legal/privacidad.js";

const OTRO = {
  href: "/terminos",
  label: { es: "Ver los Términos y condiciones", en: "See the Terms and conditions", pt: "Ver os Termos e condições" },
};

export default function PrivacyPage() {
  return <LegalPage docs={docs} otro={OTRO} />;
}
