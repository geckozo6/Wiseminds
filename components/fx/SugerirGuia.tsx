"use client";
// Formulario para sugerir un tema de guía. Se revisa a mano en el backoffice antes de publicar nada.
// Candado: ficha firmada por el servidor (tiempo mínimo de llenado) + campo trampa; sin captcha de terceros.
import { useEffect, useRef, useState } from "react";

const URL = "/api/sugerencia-guia.php";
const tipos = [
  ["lugar", "Un lugar o ciudad"],
  ["permisos", "Permisos y trámites"],
  ["tecnica", "Técnica o cómo lograr una foto"],
  ["temporada", "Temporada o evento"],
  ["equipo", "Equipo (dron, lentes, renta)"],
  ["otro", "Otro"],
] as const;

const pedirFicha = () => fetch(URL, { credentials: "same-origin", cache: "no-store" }).then((r) => r.json()).then((j) => String(j.ficha ?? "")).catch(() => "");
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function SugerirGuia() {
  const [f, setF] = useState({ tema: "", tipo: "lugar", donde: "", detalle: "", contacto: "", credito: "", escribe: false, sitio_web: "" });
  const [estado, setEstado] = useState<"" | "enviando" | "listo" | "error" | "limite">("");
  const ficha = useRef({ valor: "", desde: 0 });
  useEffect(() => { pedirFicha().then((v) => { ficha.current = { valor: v, desde: Date.now() }; }); }, []);
  const mandar = (valor: string) => fetch(URL, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ ...f, ficha: valor }) }).catch(() => null);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEstado("enviando");
    const falta = 6000 - (Date.now() - ficha.current.desde);
    if (falta > 0) await esperar(falta);
    let r = await mandar(ficha.current.valor);
    if (r?.status === 400 && (await r.clone().json().catch(() => ({}))).error === "ficha") {
      // Ficha vencida (la página llevaba horas abierta): se pide otra y se reintenta una vez.
      const nueva = await pedirFicha();
      await esperar(6000);
      r = await mandar(nueva);
    }
    setEstado(r?.ok ? "listo" : r?.status === 429 ? "limite" : "error");
  };
  const campo = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  if (estado === "listo") return <p className="fx-hd-ahora" role="status">Gracias. Revisamos cada tema y, si entra, te avisamos cuando se publique.</p>;
  return (
    <form className="fx-sugerir" onSubmit={enviar}>
      <label>¿Qué tema te gustaría que cubriéramos?
        <input required minLength={4} maxLength={160} value={f.tema} placeholder="Ej. Dónde fotografiar las luciérnagas de Tlaxcala" onChange={campo("tema")} />
      </label>
      <div className="fx-sugerir-fila">
        <label>¿De qué tipo es?
          <select value={f.tipo} onChange={campo("tipo")}>
            {tipos.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        <label>¿Dónde? (opcional)
          <input maxLength={120} value={f.donde} placeholder="Ciudad, estado o «todo México»" onChange={campo("donde")} />
        </label>
      </div>
      <label>Cuéntanos más (opcional)
        <textarea maxLength={3000} rows={4} value={f.detalle} placeholder="Qué te gustaría saber, o qué sabes tú que pueda ayudar a otros" onChange={campo("detalle")} />
      </label>
      <label className="fx-sugerir-check">
        <input type="checkbox" checked={f.escribe} onChange={(e) => setF({ ...f, escribe: e.target.checked })} />
        Yo puedo armar el borrador (lo revisamos juntos y sale con tu crédito)
      </label>
      <div className="fx-sugerir-fila">
        <label>Tu nombre, para darte crédito (opcional)
          <input maxLength={80} value={f.credito} onChange={campo("credito")} />
        </label>
        <label>Instagram o correo, si quieres que te avisemos (opcional)
          <input maxLength={160} value={f.contacto} onChange={campo("contacto")} />
        </label>
      </div>
      <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" className="fx-trampa" aria-hidden="true" value={f.sitio_web} onChange={campo("sitio_web")} />
      <button type="submit" className="fx-btn fx-btn-accent" disabled={estado === "enviando"}>{estado === "enviando" ? "Enviando…" : "Sugerir tema"}</button>
      {estado === "limite" && <p className="fx-muted" role="alert">Ya recibimos varias sugerencias desde tu conexión. Intenta de nuevo en una hora.</p>}
      {estado === "error" && <p className="fx-muted" role="alert">No se pudo enviar. Intenta de nuevo en un rato.</p>}
    </form>
  );
}
