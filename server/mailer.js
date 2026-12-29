import { readFileSync } from "node:fs";
import { join } from "node:path";
import nodemailer from "nodemailer";
import QRCode from "qrcode";
import { enlaceGoogleCalendar, enlacesNavegacion, lugarDe } from "../shared/calendario.js";
import { enlaceVirtual } from "../shared/ubicacion.js";

const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  EMAIL_FROM,
  RESEND_API_KEY,
  RESEND_FROM,
  APP_URL = "http://localhost:5173",
} = process.env;

const smtpConfigured = Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);
// Habilitado si hay Resend (preferido) o SMTP.
export const emailEnabled = Boolean(RESEND_API_KEY) || smtpConfigured;

const transporter = smtpConfigured
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    })
  : null;

// Remitente. Con Resend debe ser un dominio verificado (RESEND_FROM).
// Con SMTP (Gmail), el correo autenticado para que SPF/DKIM validen.
const FROM = RESEND_API_KEY
  ? (RESEND_FROM || EMAIL_FROM || "Scan In <onboarding@resend.dev>")
  : `Scan In <${SMTP_USER}>`;
const REPLY_TO = EMAIL_FROM || SMTP_USER || undefined;

// Envío unificado: usa Resend (HTTP API) si hay API key; si no, SMTP.
// attachments: [{ filename, content: Buffer, cid, contentType }]
async function deliver({ to, subject, html, text, attachments = [] }) {
  if (!emailEnabled) return;
  if (LOGO) attachments = [{ filename: "scan-in.png", content: LOGO, cid: LOGO_CID, contentType: "image/png", contentDisposition: "inline" }, ...attachments];
  if (RESEND_API_KEY) {
    const body = {
      from: FROM,
      to: [to],
      subject,
      html,
      text,
      ...(REPLY_TO ? { reply_to: REPLY_TO } : {}),
      ...(attachments.length
        ? { attachments: attachments.map((a) => ({ filename: a.filename, content: a.content.toString("base64"), content_id: a.cid })) }
        : {}),
    };
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
    return;
  }
  await transporter.sendMail({ from: FROM, replyTo: REPLY_TO, to, subject, html, text, attachments });
}

// Logo de la marca en la cabecera. Va DENTRO del correo (cid), como los QR:
// enlazado, Mail de Apple y otros clientes que no cargan imágenes externas
// enseñaban un signo de interrogación. El enlace queda solo como reserva por
// si el archivo no estuviera en el servidor (Vercel incluye server/**).
const LOGO_CID = "logoscanin";
const LOGO = (() => {
  for (const f of [new URL("./assets/scanin-logo.png", import.meta.url), join(process.cwd(), "server/assets/scanin-logo.png")]) {
    try { return readFileSync(f); } catch { /* se prueba el siguiente */ }
  }
  console.warn("Correos: no se encontró server/assets/scanin-logo.png");
  return null;
})();
// Solo el dominio: en Vercel APP_URL termina en "/app" y con esa ruta la letra,
// el logo y el enlace del calendario no existirían.
export const PUBLIC_WEB = /^https:\/\//.test(APP_URL) ? new URL(APP_URL).origin : "https://event-form-navy.vercel.app";
const LOGO_SRC = LOGO ? `cid:${LOGO_CID}` : `${PUBLIC_WEB}/brand/scanin-logo.png`;

// Misma letra que la app (Onest, servida desde nuestro dominio). La muestran
// Mail de iPhone/Mac, Thunderbird y otros; Gmail y Outlook no admiten letras
// propias en NINGÚN correo y usan la siguiente de la lista. Va en su propio
// <style> para que, si el cliente lo descarta, no se lleve nada más.
const LETRA = "'Onest',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const FUENTE = ["latin-ext", "latin"].map((f) => `@font-face{font-family:'Onest';font-style:normal;font-weight:300 800;src:url('${PUBLIC_WEB}/fonts/onest/onest-${f}.woff2') format('woff2');${f === "latin" ? "" : "unicode-range:U+0100-02BA,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C4;"}}`).join("");

// Colores del logo: verde oscuro de la tinta y verde menta del talón.
const TINTA = "#052e1c";
const MENTA = "#bbf7d0";

function emailLayout(content) {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>${FUENTE}</style>
  <!--[if mso]><style>*{font-family:'Segoe UI',Arial,sans-serif !important}</style><![endif]-->
  </head><body style="margin:0;padding:0;background:#f5f7f6;font-family:${LETRA}">
  <div style="max-width:480px;margin:40px auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #dfe8e3;font-family:${LETRA}">
    <div style="background:${TINTA};padding:24px;text-align:center">
      <img src="${LOGO_SRC}" alt="Scan In" width="150" height="94" style="width:150px;height:94px;display:inline-block;border:0"/>
    </div>
    <div style="padding:36px 28px;font-family:${LETRA}">${content}</div>
  </div></body></html>`;
}

// Lo que escriben usuarios y organizadores: sin escapar podría meter HTML.
const escHtml = (s) => String(s || "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const dia = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? `${DIAS[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()]}, ${+m[3]} de ${MESES[+m[2] - 1]} de ${m[1]}` : "";
};
const hora = (h) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(h || "");
  return m ? `${+m[1] % 12 || 12}:${m[2]} ${+m[1] >= 12 ? "PM" : "AM"}` : "";
};

/** Fecha y lugar del evento en palabras (para el recuadro y el texto plano). */
function cuandoDonde(ev) {
  const inicio = ev.startDate || ev.date;
  const otroDia = ev.endDate && ev.endDate !== inicio;
  const fin = otroDia ? [dia(ev.endDate).toLowerCase(), hora(ev.endTime)].filter(Boolean).join(", ") : hora(ev.endTime);
  const horas = [hora(ev.startTime), fin].filter(Boolean).join(otroDia ? " hasta el " : " – ");
  const sitio = ev.location || ev.address || "";
  return {
    fecha: dia(inicio) || "Fecha por confirmar",
    horas: dia(inicio) ? horas : "",
    lugar: sitio || (ev.isVirtual ? "Evento virtual" : ev.city || "Lugar por confirmar"),
    // Lo que le falta al nombre: dirección y ciudad, sin repetirlo.
    detalle: sitio ? lugarDe(ev).replace(sitio, "").replace(/^[,\s]+/, "") : "",
  };
}

const boton = (href, texto) => `<a href="${escHtml(href)}" target="_blank" style="display:inline-block;background:${TINTA};color:#ffffff;text-decoration:none;font-family:${LETRA};font-size:14px;font-weight:600;line-height:20px;padding:11px 18px;border-radius:12px">${texto}</a>`;
const enlace = (href, texto) => `<a href="${escHtml(href)}" target="_blank" style="color:${TINTA};font-weight:600;text-decoration:underline">${texto}</a>`;

const enlaceCalendario = (ev, ticketId) => `${PUBLIC_WEB}/api/public/events/${encodeURIComponent(ev.slug)}/calendar${ticketId ? `?ticket=${encodeURIComponent(ticketId)}` : ""}`;

/**
 * Recuadro de fecha y lugar en el verde menta del logo. `acciones`: agregar al
 * calendario, cómo llegar y, si es virtual, el enlace para entrar (nada de eso
 * en una solicitud sin aprobar: el enlace es solo para inscritos).
 */
function recuadroEvento(ev, { acciones = true, ticketId } = {}) {
  const c = cuandoDonde(ev);
  const virtual = acciones ? enlaceVirtual(ev) : null;
  const google = acciones && ev.slug
    ? enlaceGoogleCalendar(ev, [virtual && `Entrar al evento: ${virtual}`, `${PUBLIC_WEB}/e/${ev.slug}`].filter(Boolean).join("\n")) : null;
  const ir = acciones ? enlacesNavegacion(ev) : null;
  const p = (texto, estilo) => (texto ? `<p style="margin:0;color:${TINTA};font-family:${LETRA};${estilo}">${texto}</p>` : "");
  const parte = (rotulo, titulo, sub, extra) => p(rotulo, "font-size:12px;font-weight:600;line-height:18px")
    + p(titulo, "font-size:17px;font-weight:600;line-height:24px;letter-spacing:-0.01em") + p(sub, "font-size:14px;line-height:21px") + extra;
  const otras = (html) => p(html, "font-size:13px;line-height:20px;padding-top:8px;word-break:break-word");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px">
        <tr><td bgcolor="${MENTA}" style="background:${MENTA};border-radius:16px;padding:20px">
          ${parte("Fecha", c.fecha, c.horas, google
            ? `<div style="padding-top:12px">${boton(enlaceCalendario(ev, ticketId), "Agregar al calendario")}</div>${otras(`o en ${enlace(google, "Google Calendar")}`)}` : "")}
          <div style="border-top:1px solid #8fdcae;margin:18px 0;height:0;line-height:0;font-size:0">&nbsp;</div>
          ${parte("Lugar", ir ? enlace(ir.google, escHtml(c.lugar)) : escHtml(c.lugar), escHtml(c.detalle), ir
            ? `<div style="padding-top:12px">${boton(ir.google, "Cómo llegar")}</div>${otras(`o en ${enlace(ir.waze, "Waze")} o ${enlace(ir.apple, "Apple Maps")}`)}` : "")}
          ${virtual ? `<div style="padding-top:${ir ? 16 : 12}px">${boton(virtual, "Entrar al evento")}</div>${otras(`El enlace es solo para inscritos: ${enlace(virtual, escHtml(virtual))}`)}` : ""}
        </td></tr>
      </table>`;
}

export async function sendVerificationCode(email, name, code) {
  if (!emailEnabled) return;
  const firstName = (name || "anfitrión").split(" ")[0];
  await deliver({
    to: email,
    subject: "Tu código de verificación — Scan In",
    text: `Hola ${firstName},\n\nTu código de verificación de Scan In es: ${code}\nVálido por 15 minutos.\n\nSi no creaste esta cuenta, ignora este mensaje.`,
    html: emailLayout(`
      <h2 style="color:#0b1f16;font-size:20px;font-weight:700;margin:0 0 12px">Hola ${escHtml(firstName)}</h2>
      <p style="color:#4a5568;font-size:15px;line-height:1.6;margin:0 0 28px">
        Ingresa este código para confirmar tu cuenta en <strong>Scan In</strong>:
      </p>
      <div style="text-align:center;margin:32px 0">
        <div style="display:inline-block;background:#f0fdf4;border:2px solid #052e1c;border-radius:12px;padding:20px 40px">
          <span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#052e1c">${code}</span>
        </div>
        <p style="color:#718096;font-size:13px;margin:16px 0 0">Válido por 15 minutos</p>
      </div>
      <p style="color:#a0aec0;font-size:12px;margin:0">Si no creaste esta cuenta, ignora este mensaje.</p>
    `),
  });
}

// Acepta una entrada o varias: quien reserva 3 recibe UN correo con los 3 QR,
// no tres correos sueltos.
export async function sendRegistrationConfirmation(email, name, ticketIds, event) {
  if (!emailEnabled) return;
  const ids = (Array.isArray(ticketIds) ? ticketIds : [ticketIds]).filter(Boolean);
  if (!ids.length) return;
  const varias = ids.length > 1;
  const firstName = (name || "asistente").split(" ")[0];
  const c = cuandoDonde(event);
  const dateStr = [c.fecha, c.horas].filter(Boolean).join(" · ");
  const loc = [c.lugar, c.detalle].filter(Boolean).join(", ");
  const ir = enlacesNavegacion(event);
  const virtual = enlaceVirtual(event);

  // Cada QR se genera AQUÍ (PNG, misma librería que la app) y va incrustado
  // como adjunto inline (cid): el código de la entrada no sale a ningún
  // servicio externo y el correo no depende de cargar imágenes remotas.
  const attachments = [];
  const srcs = await Promise.all(ids.map(async (id, i) => {
    const buf = await QRCode.toBuffer(String(id), { errorCorrectionLevel: "M", margin: 2, width: 480, color: { dark: "#000000", light: "#ffffff" } });
    const cid = `qrticket${i}`;
    attachments.push({ filename: `entrada-${i + 1}-qr.png`, content: buf, cid, contentType: "image/png" });
    return `cid:${cid}`;
  }));

  const bloques = ids.map((id, i) => `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 ${i === ids.length - 1 ? 28 : 20}px">
        <tr><td align="center" style="text-align:center">
          ${varias ? `<p style="font-size:12px;font-weight:700;color:#052e1c;letter-spacing:1px;margin:0 0 10px;text-transform:uppercase">Entrada ${i + 1} de ${ids.length}</p>` : ""}
          <img src="${srcs[i]}" alt="QR de acceso" width="180" height="180" style="width:180px;height:180px;border-radius:12px;border:2px solid #052e1c;background:#fff;display:inline-block"/>
          <p style="font-family:monospace;font-weight:700;font-size:13px;color:#052e1c;margin:12px 0 4px;letter-spacing:1px">${id}</p>
          ${name ? `<p style="color:#0b1f16;font-size:15px;font-weight:700;margin:0 0 4px">A nombre de ${escHtml(name)}</p>` : ""}
          <p style="color:#718096;font-size:12px;margin:0">Presenta este QR en la entrada. Solo permite un ingreso.</p>
        </td></tr>
      </table>`).join("");

  await deliver({
    to: email,
    subject: varias
      ? `Tus ${ids.length} entradas para ${event.title} — Scan In`
      : `Tu entrada para ${event.title} — Scan In`,
    attachments,
    text: `¡Hola ${firstName}, ${varias ? `tus ${ids.length} lugares están confirmados` : "tu lugar está confirmado"}!\n\n`
      + `Evento: ${event.title}\nFecha: ${dateStr}\nLugar: ${loc}\n${ir ? `Cómo llegar: ${ir.google}\n` : ""}${virtual ? `Entrar al evento (solo para inscritos): ${virtual}\n` : ""}${event.slug && c.horas ? `Agregar al calendario: ${enlaceCalendario(event, ids[0])}\n` : ""}${name ? `A nombre de: ${name}\n` : ""}\n`
      + `${varias ? "IDs de tus entradas" : "ID de tu entrada"}: ${ids.join(", ")}\n`
      + `Presenta ${varias ? "un código QR por persona" : "el código QR de este correo"} en la entrada. Cada uno permite un solo ingreso.`,
    html: emailLayout(`
      <h2 style="color:#0b1f16;font-size:20px;font-weight:700;margin:0 0 12px">
        ¡Hola ${escHtml(firstName)}, ${varias ? `tus ${ids.length} lugares están confirmados` : "tu lugar está confirmado"}!
      </h2>
      <p style="color:#4a5568;font-size:15px;line-height:1.6;margin:0 0 24px">
        Tu registro para <strong>${escHtml(event.title)}</strong> ha sido confirmado. Guarda este correo.
        ${varias ? "Cada acompañante entra con su propio código." : ""}
      </p>
      ${recuadroEvento(event, { ticketId: ids[0] })}
      ${bloques}
    `),
  });
}

// Eventos con "Requerir aprobación": al inscribirse NO se manda el QR (todavía
// no sirve). El correo con la entrada se envía cuando el anfitrión aprueba,
// reutilizando sendRegistrationConfirmation.
export async function sendApprovalPending(email, name, event) {
  if (!emailEnabled) return;
  const firstName = (name || "asistente").split(" ")[0];
  const c = cuandoDonde(event);
  const dateStr = [c.fecha, c.horas].filter(Boolean).join(" · ");

  await deliver({
    to: email,
    subject: `Solicitud recibida para ${event.title} — Scan In`,
    text: `¡Hola ${firstName}! Recibimos tu solicitud para ${event.title} (${dateStr}).\n\nEste evento requiere la aprobación del organizador. Te avisamos en cuanto la revisen: tu entrada con código QR se activará automáticamente y podrás verla en la app, en "Mis tickets".`,
    html: emailLayout(`
      <h2 style="color:#0b1f16;font-size:20px;font-weight:700;margin:0 0 12px">¡Hola ${escHtml(firstName)}! Recibimos tu solicitud</h2>
      <p style="color:#4a5568;font-size:15px;line-height:1.6;margin:0 0 24px">
        Tu solicitud para <strong>${escHtml(event.title)}</strong> quedó registrada, pero este evento
        <strong>requiere la aprobación del organizador</strong>.
      </p>
      ${recuadroEvento(event, { acciones: false })}
      <p style="color:#0b1f16;font-size:15px;line-height:1.6;margin:0 0 12px"><strong>Tu código QR todavía no está activo.</strong>${event.isVirtual ? " El enlace para entrar te llega cuando te aprueben." : ""}</p>
      <p style="color:#4a5568;font-size:15px;line-height:1.6;margin:0">
        En cuanto el organizador te apruebe, tu entrada se activa sola y te llega por correo.
        También puedes seguir el estado en la app, en <strong>Mis tickets</strong>.
      </p>
    `),
  });
}

// Lista de espera: se apuntó con el evento lleno. Todavía no hay entrada; si se
// libera un cupo sale sendRegistrationConfirmation con su QR.
export async function sendWaitlistJoined(email, name, event) {
  if (!emailEnabled) return;
  const firstName = (name || "asistente").split(" ")[0];
  await deliver({
    to: email,
    subject: `Estás en la lista de espera de ${event.title} — Scan In`,
    text: `¡Hola ${firstName}! ${event.title} está lleno y quedaste en la lista de espera.\n\nTodavía no tienes una entrada. Si se libera un cupo te llega por correo, por orden de llegada. Si ya no puedes ir, sal de la lista desde la página del evento.`,
    html: emailLayout(`
      <h2 style="color:#0b1f16;font-size:20px;font-weight:700;margin:0 0 12px">¡Hola ${escHtml(firstName)}! Estás en la lista de espera</h2>
      <p style="color:#4a5568;font-size:15px;line-height:1.6;margin:0 0 24px">
        <strong>${escHtml(event.title)}</strong> está lleno. <strong>Todavía no tienes una entrada</strong>, pero guardamos tu lugar en la fila.
      </p>
      <p style="color:#4a5568;font-size:15px;line-height:1.6;margin:0">
        Si se libera un cupo te avisamos por correo, por orden de llegada. Si ya no puedes ir,
        sal de la lista desde la página del evento y le das el turno a otra persona.
      </p>
    `),
  });
}

export async function sendPasswordResetCode(email, name, code) {
  if (!emailEnabled) return;
  const firstName = (name || "usuario").split(" ")[0];
  await deliver({
    to: email,
    subject: "Código para restablecer tu contraseña — Scan In",
    text: `Hola ${firstName},\n\nUsa este código para restablecer tu contraseña de Scan In: ${code}\nVálido por 15 minutos.\n\nSi no solicitaste esto, ignora este mensaje.`,
    html: emailLayout(`
      <h2 style="color:#0b1f16;font-size:20px;font-weight:700;margin:0 0 12px">Hola ${escHtml(firstName)}</h2>
      <p style="color:#4a5568;font-size:15px;line-height:1.6;margin:0 0 28px">
        Usa este código para restablecer tu contraseña:
      </p>
      <div style="text-align:center;margin:32px 0">
        <div style="display:inline-block;background:#f0fdf4;border:2px solid #052e1c;border-radius:12px;padding:20px 40px">
          <span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#052e1c">${code}</span>
        </div>
        <p style="color:#718096;font-size:13px;margin:16px 0 0">Válido por 15 minutos</p>
      </div>
      <p style="color:#a0aec0;font-size:12px;margin:0">Si no solicitaste esto, ignora este mensaje.</p>
    `),
  });
}
