"use client";
// Completar un spot: dice qué le falta (foto, tips, acceso) y deja proponer los datos. No se publica directo: queda en
// revisión (un revisor automático prepara una sugerencia y el admin aprueba). Las fotos se suben en «Sube tu foto».
import Link from "next/link";
import { useEffect, useState } from "react";
import { accesos, luces } from "@/lib/spots";

type Mia = { descripcion: string; acceso: string; costo: string; luz: string; estado: string; motivo: string } | null;
export const nombresFalta: Record<string, string> = { foto: "una foto", descripcion: "tips para fotografiar", acceso: "cómo es el acceso" };
const errores: Record<string, string> = {
  descripcion: "Los tips necesitan al menos 40 caracteres: qué fotografiar, a qué hora, cómo llegar.",
  vacia: "Llena al menos un dato.", sesion: "Entra a tu cuenta para proponer.", limite: "Demasiados intentos; prueba más tarde.",
};

// enPanel: dentro de «Mis spots» del panel; el formulario sale abierto y sin el título de la ficha.
export default function CompletarSpot({ spot, sesion, enPanel = false }: { spot: number; sesion: boolean; enPanel?: boolean }) {
  const [faltan, setFaltan] = useState<string[]>([]);
  const [mia, setMia] = useState<Mia>(null);
  const [abierto, setAbierto] = useState(false);
  const [f, setF] = useState({ descripcion: "", acceso: "", costo: "", luz: "" });
  const [msg, setMsg] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [duenio, setDuenio] = useState(false);

  useEffect(() => {
    fetch(`/api/spot-propuesta.php?spot=${spot}`, { credentials: "same-origin" }).then((r) => r.json()).then((j) => {
      if (!j.ok) return;
      setFaltan(j.faltan ?? []); setMia(j.mia ?? null);
      setDuenio(!!j.duenio);
      const base = j.mia ?? j.actual; // a quien lo compartió le llenamos el formulario con lo que hoy dice el spot
      if (base) setF({ descripcion: base.descripcion, acceso: base.acceso, costo: base.costo, luz: base.luz });
      if (enPanel && j.duenio && j.mia?.estado !== "pendiente") setAbierto(true);
      if (location.hash === "#completar") setTimeout(() => document.getElementById("completar")?.scrollIntoView({ block: "start" }), 50);
    }).catch(() => {});
    const g = new URLSearchParams(location.search).get("g");
    if (g) sessionStorage.setItem("fx-grupo", g);
  }, [spot, enPanel]);

  if (!faltan.length && !mia && !duenio) return null;
  const pendiente = mia?.estado === "pendiente";
  const datos = faltan.filter((x) => x !== "foto");

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true); setMsg("");
    const fd = new FormData();
    fd.append("spot", String(spot));
    Object.entries(f).forEach(([k, v]) => fd.append(k, v));
    fd.append("grupo", sessionStorage.getItem("fx-grupo") ?? "");
    const r = await fetch("/api/spot-propuesta.php", { method: "POST", body: fd, credentials: "same-origin" }).then((x) => x.json()).catch(() => null);
    setEnviando(false);
    if (!r?.ok) return setMsg(errores[r?.error] ?? "No se pudo enviar. Intenta de nuevo.");
    setMia(r.mia); setAbierto(false);
    setMsg(duenio ? "Listo: revisamos tus cambios y te avisamos cuando se publiquen." : "¡Gracias! Lo revisamos y te avisamos por correo cuando se publique.");
  };

  return (
    <section id={enPanel ? undefined : "completar"} className={`fx-completar fx-ancla${enPanel ? " is-panel" : ""}`}>
      {!enPanel && <h2 className="fx-h3">{duenio ? "Tu spot: edita sus datos" : "Ayúdanos a completar este spot"}</h2>}
      {duenio && !enPanel && <p>Tú lo compartiste. Si cambió el acceso, el costo o tienes mejores tips, edítalos aquí: revisamos el cambio antes de publicarlo.{faltan.includes("foto") && " Aún no tiene foto publicada."}</p>}
      {!duenio && faltan.length > 0 && <p>Le falta {faltan.map((x) => nombresFalta[x]).join(", ").replace(/, ([^,]*)$/, " y $1")}. Si ya fuiste, tu aporte sale con tu nombre y, al publicarse, suma 4 puntos a tu nivel.</p>}
      {pendiente && <p className="fx-completar-estado">{duenio ? "Tus cambios están en revisión." : "Tu propuesta está en revisión."}{" "}{sesion && !abierto && <button type="button" className="fx-link-btn" onClick={() => setAbierto(true)}>Corregirla</button>}</p>}
      {mia?.estado === "rechazada" && mia.motivo && <p className="fx-completar-estado">Tu propuesta anterior no se publicó: {mia.motivo}</p>}
      {msg && <p className="fx-small" role="status">{msg}</p>}
      {!sesion ? (
        <p className="fx-small"><Link href="/fotografos/spots/agregar/">Crea tu cuenta</Link> o <Link href="/fotografos/cuenta/">entra</Link> para aportar.</p>
      ) : !abierto ? (
        <div className="fx-ru-botones">
          {!pendiente && duenio && <button type="button" className="fx-btn fx-btn-light" onClick={() => setAbierto(true)}>Editar datos del spot</button>}
          {!pendiente && !duenio && datos.length > 0 && <button type="button" className="fx-btn fx-btn-light" onClick={() => setAbierto(true)}>Completar datos</button>}
          {faltan.includes("foto") && !enPanel && <a href="#sube-tu-foto" className="fx-btn fx-btn-ghost">Subir una foto</a>}
        </div>
      ) : (
        <form className="fx-spot-form fx-completar-form" onSubmit={enviar}>
          <label>Tips para fotografiar <span className="fx-muted">(qué fotografiar, a qué hora conviene, cómo llegar; mínimo 40 caracteres)</span>
            <textarea rows={4} maxLength={1200} value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} />
          </label>
          <div className="fx-completar-fila">
            <label>Acceso
              <select value={f.acceso} onChange={(e) => setF({ ...f, acceso: e.target.value })}>
                <option value="">No sé</option>{Object.entries(accesos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Costo <span className="fx-muted">(si cobran)</span>
              <input value={f.costo} maxLength={120} placeholder="Ej. $90 MXN por persona" onChange={(e) => setF({ ...f, costo: e.target.value })} />
            </label>
            <label>Mejor luz
              <select value={f.luz} onChange={(e) => setF({ ...f, luz: e.target.value })}>
                <option value="">No sé</option>{Object.entries(luces).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
          <div className="fx-ru-botones">
            <button className="fx-btn fx-btn-light" disabled={enviando}>{enviando ? "Enviando…" : duenio ? "Guardar cambios" : "Enviar para revisión"}</button>
            {!enPanel && <button type="button" className="fx-btn fx-btn-ghost" onClick={() => setAbierto(false)}>Cancelar</button>}
          </div>
        </form>
      )}
    </section>
  );
}
