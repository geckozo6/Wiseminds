"use client";

import { useState } from "react";

// Entrada a la comunidad sin contraseña: «Soy nuevo» (nombre y correo) o «Ya tengo cuenta» (solo correo).
// En ambos casos llega un enlace por correo que abre directo en Mis spots.
export default function RegistroComunidad({ titulo = "Únete a la comunidad" }: { titulo?: string }) {
  const [modo, setModo] = useState<"nuevo" | "entrar">("nuevo");
  const [d, setD] = useState({ nombre: "", correo: "", sitio_web: "" });
  const [listo, setListo] = useState(false);
  const [error, setError] = useState("");
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const [ruta, cuerpo] = modo === "nuevo" ? ["comunidad.php", d] : ["acceso.php", { correo: d.correo, ir: "spots" }];
    const r = await fetch(`/api/${ruta}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo), credentials: "same-origin" }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    if (j?.ok) setListo(true);
    else setError(j?.error === "limite" ? "Demasiados intentos. Espera unos minutos." : j?.error === "correo" ? "Revisa tu correo." : j?.error === "nombre" ? "Escribe tu nombre." : "No se pudo enviar. Intenta de nuevo.");
  };
  if (listo) return (
    <p className="fx-ok" role="status">
      {modo === "nuevo" ? <>Te mandamos un enlace a <b>{d.correo}</b>. Ábrelo en este dispositivo para entrar y proponer tu spot.</>
        : <>Si <b>{d.correo}</b> tiene cuenta, te llegó un enlace para entrar a tus spots.</>} Vence en 15 minutos; revisa también spam.
    </p>
  );
  return (
    <form className="fx-book fx-registro" onSubmit={enviar}>
      <div className="fx-modo" role="tablist" aria-label="¿Ya tienes cuenta?">
        <button type="button" role="tab" aria-selected={modo === "nuevo"} onClick={() => setModo("nuevo")}>Soy nuevo</button>
        <button type="button" role="tab" aria-selected={modo === "entrar"} onClick={() => setModo("entrar")}>Ya tengo cuenta</button>
      </div>
      {modo === "nuevo" ? <>
        <h2 className="fx-h3">{titulo}</h2>
        <p className="fx-muted">Solo te pedimos nombre y correo. Con tu cuenta subes spots y fotos, y salen con tu nombre.</p>
        <label>Tu nombre<input required maxLength={120} value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} autoComplete="name" /></label>
      </> : <>
        <h2 className="fx-h3">Entra a tus spots</h2>
        <p className="fx-muted">Escribe tu correo y te mandamos un enlace para entrar, sin contraseña. Ahí agregas spots, subes, ordenas o borras tus fotos y editas tu perfil.</p>
      </>}
      <label>Correo<input required type="email" value={d.correo} onChange={(e) => setD({ ...d, correo: e.target.value })} autoComplete="email" /></label>
      <input className="q-trampa" tabIndex={-1} autoComplete="off" aria-hidden name="sitio_web" value={d.sitio_web} onChange={(e) => setD({ ...d, sitio_web: e.target.value })} />
      {error && <p className="q-alert" role="alert">{error}</p>}
      <button className="fx-btn fx-btn-accent" type="submit">{modo === "nuevo" ? "Crear mi cuenta" : "Enviarme el enlace"}</button>
    </form>
  );
}
