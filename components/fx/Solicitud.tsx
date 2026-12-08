"use client";

import { useState } from "react";

// Datos de contacto + envío de una solicitud de reserva a /api/reserva.php. No cobra.
export type Envio = { tipo: "sesion" | "locacion"; [k: string]: string | number };

const errores: Record<string, string> = {
  fecha: "Elige una fecha a partir de hoy.",
  hora: "Elige una hora disponible.",
  horas: "La duración no está dentro de lo permitido.",
  personas: "Son más personas de las que caben.",
  correo: "Revisa tu correo.",
  whatsapp: "El WhatsApp debe tener 10 dígitos.",
  nombre: "Escribe tu nombre.",
  limite: "Enviaste varias solicitudes seguidas. Intenta en una hora.",
  fotografo: "Esta página todavía no recibe reservas.",
};

export function hoy() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function Solicitud({ datos, listo, extra, boton = "Enviar solicitud" }: { datos: () => Envio | string; listo?: React.ReactNode; extra?: React.ReactNode; boton?: string }) {
  const [c, setC] = useState({ nombre: "", correo: "", whatsapp: "", mensaje: "", sitio_web: "" });
  const [estado, setEstado] = useState<"" | "enviando" | "ok">("");
  const [error, setError] = useState("");
  const set = (k: keyof typeof c) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setC({ ...c, [k]: e.target.value });

  const enviar = async () => {
    setError("");
    const d = datos();
    if (typeof d === "string") return setError(d);
    setEstado("enviando");
    const r = await fetch("/api/reserva.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...d, ...c }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) return setEstado("ok");
    setEstado("");
    setError(errores[j.error] ?? "No se pudo enviar. Intenta de nuevo en un momento.");
  };

  if (estado === "ok") return <div className="fx-enviada" role="status"><b>Solicitud enviada ✓</b><p>{listo ?? "Todavía no está confirmada. Te avisamos por correo en cuanto se revise la disponibilidad."}</p></div>;
  return (
    <div className="fx-solicitud">
      {extra}
      <label>Tu nombre<input required value={c.nombre} onChange={set("nombre")} autoComplete="name" /></label>
      <div className="fx-book-row">
        <label>Correo<input type="email" required value={c.correo} onChange={set("correo")} autoComplete="email" /></label>
        <label>WhatsApp<input type="tel" value={c.whatsapp} onChange={set("whatsapp")} autoComplete="tel" placeholder="10 dígitos" /></label>
      </div>
      <label>Mensaje (opcional)<textarea rows={3} value={c.mensaje} onChange={set("mensaje")} placeholder="Qué quieres hacer, equipo que llevas, dudas…" /></label>
      <input className="q-trampa" tabIndex={-1} autoComplete="off" aria-hidden value={c.sitio_web} onChange={set("sitio_web")} name="sitio_web" />
      {error && <p className="q-alert" role="alert">{error}</p>}
      <button type="button" className="fx-btn fx-btn-accent" disabled={estado === "enviando" || !c.nombre || !c.correo} onClick={enviar}>{estado === "enviando" ? "Enviando…" : boton}</button>
    </div>
  );
}
