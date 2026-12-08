"use client";

import { useState } from "react";

// Registro gratuito (o entrada, si el correo ya existe): llega un enlace por correo, sin contraseña.
export default function RegistroComunidad({ titulo = "Únete a la comunidad" }: { titulo?: string }) {
  const [d, setD] = useState({ nombre: "", correo: "", sitio_web: "" });
  const [listo, setListo] = useState(false);
  const [error, setError] = useState("");
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const r = await fetch("/api/comunidad.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d), credentials: "same-origin" }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    if (j?.ok) setListo(true);
    else setError(j?.error === "limite" ? "Demasiados intentos. Espera unos minutos." : j?.error === "correo" ? "Revisa tu correo." : j?.error === "nombre" ? "Escribe tu nombre." : "No se pudo enviar. Intenta de nuevo.");
  };
  if (listo) return <p className="fx-ok" role="status">Te mandamos un enlace a <b>{d.correo}</b>. Ábrelo en este dispositivo para entrar y proponer tu spot (vence en 15 minutos; revisa spam).</p>;
  return (
    <form className="fx-book fx-registro" onSubmit={enviar}>
      <h2 className="fx-h3">{titulo}</h2>
      <p className="fx-muted">Solo te pedimos nombre y correo. Con tu cuenta subes spots y fotos, y salen con tu nombre. Si ya tienes cuenta, usa el mismo correo.</p>
      <label>Tu nombre<input required maxLength={120} value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} autoComplete="name" /></label>
      <label>Correo<input required type="email" value={d.correo} onChange={(e) => setD({ ...d, correo: e.target.value })} autoComplete="email" /></label>
      <input className="q-trampa" tabIndex={-1} autoComplete="off" aria-hidden name="sitio_web" value={d.sitio_web} onChange={(e) => setD({ ...d, sitio_web: e.target.value })} />
      {error && <p className="q-alert" role="alert">{error}</p>}
      <button className="fx-btn fx-btn-accent" type="submit">Enviarme el enlace</button>
    </form>
  );
}
