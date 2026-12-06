// Datos legales de la plataforma, compartidos por la app y el servidor.
//
// Roles (Ley 1581 de 2012):
//   · Datos de inscripción a un evento → el ORGANIZADOR es el Responsable;
//     Scan In es el Encargado y los trata por su cuenta (Términos, sección de
//     transmisión de datos, Decreto 1377 de 2013 art. 25).
//   · Datos de las cuentas (organizadores y asistentes con cuenta) → Scan In es
//     el Responsable.
//
// Al cambiar la Política o los Términos de forma sustancial, subir
// LEGAL_VERSION: la app vuelve a pedir la aceptación a los organizadores y cada
// inscripción guarda la versión que aceptó.

export const LEGAL_VERSION = "2026-12-06";

// Identificación de quien opera Scan In. PENDIENTE: completar cuando esté
// constituida la representación legal (razón social, NIT, domicilio, dirección
// y teléfono). Mientras sea null, las páginas legales no muestran ese dato.
export const EMPRESA = {
  marca: "Scan In",
  razonSocial: null,
  nit: null,
  domicilio: null,   // ciudad, país
  direccion: null,
  telefono: null,
  correo: "tapinwalletcol@gmail.com",
  web: "https://event-form-navy.vercel.app",
};

// Cuánto tarda la plataforma en responder (Ley 1581, arts. 14 y 15).
export const PLAZOS = { consultaDias: 10, reclamoDias: 15 };
