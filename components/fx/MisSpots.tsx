"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Spot, SpotFoto } from "@/lib/spots";
import AgregarSpot from "./AgregarSpot";

const etiqueta: Record<string, string> = { pendiente: "En revisión", publicado: "Publicado", rechazado: "No publicado", oculto: "Oculto", publicada: "Publicada", rechazada: "No publicada" };

// Pestaña del panel: los spots que propuso la persona y las fotos que sumó a spots de otros.
export default function MisSpots({ abrirForm = false }: { abrirForm?: boolean }) {
  type MiFoto = { id: number; mini: string; estado: string; spot: string; slug: string };
  const [datos, setDatos] = useState<{ spots: Spot[]; fotos: MiFoto[] } | null>(null);
  const [form, setForm] = useState(abrirForm);
  const [aviso, setAviso] = useState("");
  const cargar = async () => {
    const r = await fetch("/api/mis-spots.php", { credentials: "same-origin" }).catch(() => null);
    setDatos(r?.ok ? await r.json() : { spots: [], fotos: [] });
  };
  useEffect(() => { cargar(); }, []);
  const pedirBorrar = async (s: Spot) => {
    const motivo = prompt(`¿Por qué quieres quitar «${s.nombre}»? Lo revisamos: si otras personas ya subieron fotos, puede que se quede en el mapa.`);
    if (motivo === null) return;
    const f = new FormData(); f.append("accion", "pedir_borrar"); f.append("spot", String(s.id)); f.append("motivo", motivo);
    const r = await fetch("/api/mis-spots.php", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
    if (r?.ok) { setDatos(await r.json()); setAviso("Recibimos tu solicitud. Te avisamos por correo lo que decidamos."); } else alert("No se pudo enviar.");
  };
  const borrar = async (id: number) => {
    if (!confirm("¿Borrar esta foto? Se quita del spot y no se puede recuperar.")) return;
    const f = new FormData(); f.append("accion", "borrar_foto"); f.append("id", String(id));
    const r = await fetch("/api/mis-spots.php", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
    if (r?.ok) setDatos(await r.json()); else alert("No se pudo borrar.");
  };
  if (!datos) return <p className="fx-muted">Cargando…</p>;

  if (form) return (
    <div className="fx-mis-spots">
      <div className="fx-fila-entre"><h2 className="fx-h3">Proponer un spot</h2><button className="fx-btn fx-btn-ghost" onClick={() => setForm(false)}>Cancelar</button></div>
      <AgregarSpot alTerminar={() => { setForm(false); setAviso("¡Gracias! Lo revisamos y te avisamos por correo cuando esté en el mapa."); cargar(); }} />
    </div>
  );

  return (
    <div className="fx-mis-spots">
      <div className="fx-fila-entre">
        <div>
          <h2 className="fx-h3">Tus spots</h2>
          <p className="fx-muted">Comparte lugares buenos para fotografiar. Salen en el <Link href="/fotografos/spots/">mapa de spots</Link> con tu nombre y tus fotos.</p>
        </div>
        <button className="fx-btn fx-btn-accent" onClick={() => setForm(true)}>+ Proponer un spot</button>
      </div>
      {aviso && <p className="fx-ok" role="status">{aviso}</p>}
      {datos.spots.length === 0 ? (
        <p className="fx-empty">Todavía no propones ninguno.</p>
      ) : (
        <ul className="fx-spot-lista">
          {datos.spots.map((s) => {
            const fotos = (s.fotos as SpotFoto[]) ?? [];
            return (
              <li key={s.id}>
                {fotos[0] ? <img src={fotos[0].mini} alt="" width={96} height={72} /> : <span className="fx-spot-sinfoto" />}
                <div>
                  <b>{s.estado === "publicado" ? <Link href={`/fotografos/spots/${s.slug}/`}>{s.nombre}</Link> : s.nombre}</b>
                  <span className="fx-muted fx-small">{[s.ciudad, s.entidad].filter(Boolean).join(", ")} · {fotos.length} foto(s)</span>
                  {s.estado === "rechazado" && s.motivo && <span className="fx-small">Motivo: {s.motivo}</span>}
                </div>
                <div className="fx-spot-acciones">
                  <span className={`fx-estado fx-estado-${s.estado}`}>{etiqueta[s.estado] ?? s.estado}</span>
                  {s.borrarPedido ? <span className="fx-small fx-muted">Pediste borrarlo · en revisión</span>
                    : ["publicado", "pendiente"].includes(s.estado) && <button className="fx-link" onClick={() => pedirBorrar(s)}>Pedir que se borre</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <h3 className="fx-h4">Tus fotos ({datos.fotos.length})</h3>
      <p className="fx-muted fx-small">Todas las que has subido, en tus spots y en los de otros. Solo tú (y nosotros, si algo no cumple) puedes borrarlas; las de otras personas no las puedes tocar.</p>
      {datos.fotos.length === 0 ? <p className="fx-empty">Todavía no subes fotos.</p> : (
        <ul className="fx-mis-fotos">
          {datos.fotos.map((f) => (
            <li key={f.id}>
              <img src={f.mini} alt="" loading="lazy" />
              <span className="fx-small">{f.slug ? <Link href={`/fotografos/spots/${f.slug}/`}>{f.spot}</Link> : f.spot}</span>
              <span className={`fx-estado fx-estado-${f.estado}`}>{etiqueta[f.estado] ?? f.estado}</span>
              <button className="fx-btn fx-btn-ghost" onClick={() => borrar(f.id)}>Borrar</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
