import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api, apiEnabled } from "../lib/api.js";
import PendingQr, { PendingNotice } from "../components/PendingQr.jsx";
import { ScanInLogo } from "../lib/brand.jsx";
import { loadEventFont, eventFontProps } from "../lib/fonts.js";
import { eventTint } from "../lib/dominantColor.js";
import { EventTintLayer } from "../components/ui.jsx";
import TicketWallet from "../components/TicketWallet.jsx";
import { mes, dia } from "../lib/i18n.js";
import "../styles/typeform.css";

const DAYS_ES   = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MONTHS_ES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function fmt(dateStr, timeStr) {
  if (!dateStr) return "Fecha por confirmar";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y) return "Fecha por confirmar";
  const dt = new Date(y, m - 1, d);
  const base = `${dia(dt.getDay(), "short", DAYS_ES)}, ${d} ${mes(m - 1, "short", MONTHS_ES)} ${y}`;
  return timeStr ? `${base} · ${timeStr}` : base;
}

export default function TicketPage() {
  const { ticketId } = useParams();
  const id = String(ticketId || "").toUpperCase();
  const [ticket, setTicket] = useState(null);

  useEffect(() => {
    if (!apiEnabled) return;
    let stop = false;
    const load = async () => {
      try {
        const { ticket: t } = await api.publicTicket(id);
        if (!stop) setTicket(t);
        return t;
      } catch { return null; /* sin datos: igual mostramos el QR */ }
    };
    load();
    // Si está pendiente, se vuelve a consultar al volver a la pestaña para que
    // el QR se destape en cuanto el organizador apruebe.
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => { stop = true; window.removeEventListener("focus", onFocus); };
  }, [id]);

  const ev = ticket?.event;
  const approved = ticket?.approved !== false;

  useEffect(() => { loadEventFont(ev?.fontId); }, [ev?.fontId]);

  // Con los datos del evento, la misma entrada que en "Mis tickets". Aquí no
  // se ofrece cancelar: el enlace es público y no identifica a su dueño.
  if (ev?.slug && !ticket.cancelled) return (
    <TicketWallet grupo={{ slug: ev.slug, event: ev, items: [{ id, name: ticket.name, used: Boolean(ticket.used), approved, waitlist: Boolean(ticket.waitlist), paid: false }] }} />
  );

  return (
    <div className="tf-screen" style={{ display: "block", overflowY: "auto", minHeight: "100dvh" }}>
      <EventTintLayer tinte={eventTint(ev?.themeColor)} ev={ev} />
      <div style={{ maxWidth: 460, margin: "0 auto", padding: "32px 16px 60px", position: "relative", zIndex: 1 }}>
        {/* La marca queda FUERA de la letra del evento: es de la app. */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 22 }}>
          <ScanInLogo height={44} />
        </div>


        {ev && (
          <div style={{ textAlign: "center", marginBottom: 18 }}>
            {/* Solo el nombre lleva la letra del evento. */}
            <h1 translate="no" {...eventFontProps(ev?.fontId, {
              extraStyle: { fontSize: 22, fontWeight: 500, color: "#ffffff", margin: "0 0 6px" },
            })}>{ev.title}</h1>
            <p style={{ fontSize: 13.5, color: "#a7f3d0", margin: 0 }}>{fmt(ev.startDate || ev.date, ev.startTime)}</p>
            {(ev.city || ev.location) && (
              <p style={{ fontSize: 13, color: "rgba(229,238,255,0.55)", margin: "4px 0 0" }}>{[ev.location, ev.city].filter(Boolean).join(" — ")}</p>
            )}
          </div>
        )}

        {/* Tarjeta del QR */}
        <div style={{ background: "#1a1c1e", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 22, padding: "26px 20px", textAlign: "center", boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}>
          {ticket?.cancelled ? (
            <p style={{ color: "#fca5a5", fontWeight: 800, fontSize: 15, margin: "20px 0" }}>Esta entrada fue cancelada.</p>
          ) : (
            <>
              <PendingQr id={id} size={220} approved={approved} />
              <p style={{ fontFamily: "monospace", fontWeight: 800, fontSize: 13, color: "#34d399", margin: "14px 0 4px", letterSpacing: 1 }}>{id}</p>
              {approved
                ? <p style={{ fontSize: 12, color: "#8fa3b1", margin: 0 }}>Presenta este QR en la entrada. Solo permite un ingreso.</p>
                : <PendingNotice style={{ margin: "10px 0 0" }} />}
              {approved && ticket?.used && (
                <p style={{ marginTop: 14, fontSize: 12.5, fontWeight: 700, color: "#fca5a5", background: "rgba(220,38,38,0.15)", border: "1px solid rgba(220,38,38,0.35)", borderRadius: 14, padding: "8px 12px" }}>
                  Esta entrada ya fue utilizada para ingresar.
                </p>
              )}
            </>
          )}
        </div>

        {ev?.slug && (
          <a href={`/e/${ev.slug}`} className="soft-btn soft-btn-secondary" style={{ display: "flex", width: "100%", textDecoration: "none", marginTop: 18 }}>Ver evento</a>
        )}
      </div>
    </div>
  );
}
