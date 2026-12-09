"use client";
// Formulario para sugerir un tema de guía. Se revisa a mano en el backoffice antes de publicar nada.
import { useState } from "react";

export default function SugerirGuia() {
  const [f, setF] = useState({ tema: "", detalle: "", contacto: "", escribe: false, sitio_web: "" });
  const [estado, setEstado] = useState<"" | "enviando" | "listo" | "error">("");
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEstado("enviando");
    const r = await fetch("/api/sugerencia-guia.php", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(f) }).catch(() => null);
    setEstado(r?.ok ? "listo" : "error");
  };
  if (estado === "listo") return <p className="fx-hd-ahora" role="status">Gracias. Revisamos cada tema y, si entra, te avisamos cuando se publique.</p>;
  return (
    <form className="fx-sugerir" onSubmit={enviar}>
      <label>¿Qué tema te gustaría que cubriéramos?
        <input required minLength={4} maxLength={160} value={f.tema} placeholder="Ej. Dónde fotografiar las luciérnagas sin pagar tour" onChange={(e) => setF({ ...f, tema: e.target.value })} />
      </label>
      <label>Cuéntanos más (opcional)
        <textarea maxLength={3000} rows={4} value={f.detalle} placeholder="Qué te gustaría saber, o qué sabes tú que pueda ayudar a otros" onChange={(e) => setF({ ...f, detalle: e.target.value })} />
      </label>
      <label className="fx-sugerir-check">
        <input type="checkbox" checked={f.escribe} onChange={(e) => setF({ ...f, escribe: e.target.checked })} />
        Yo puedo armar el borrador (lo revisamos juntos y sale con tu crédito)
      </label>
      <label>Tu Instagram o correo, si quieres que te contactemos (opcional)
        <input maxLength={160} value={f.contacto} onChange={(e) => setF({ ...f, contacto: e.target.value })} />
      </label>
      <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" className="fx-trampa" aria-hidden="true" value={f.sitio_web} onChange={(e) => setF({ ...f, sitio_web: e.target.value })} />
      <button type="submit" className="fx-btn fx-btn-accent" disabled={estado === "enviando"}>{estado === "enviando" ? "Enviando…" : "Sugerir tema"}</button>
      {estado === "error" && <p className="fx-muted" role="alert">No se pudo enviar. Intenta de nuevo en un rato.</p>}
    </form>
  );
}
