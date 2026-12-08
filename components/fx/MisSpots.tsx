"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Spot, SpotFoto } from "@/lib/spots";
import AgregarSpot from "./AgregarSpot";

const etiqueta: Record<string, string> = { pendiente: "En revisión", publicado: "Publicado", rechazado: "No publicado", oculto: "Oculto", publicada: "Publicada", rechazada: "No publicada" };

// Pestaña del panel: los spots que propuso la persona y las fotos que sumó a spots de otros.
export default function MisSpots({ abrirForm = false }: { abrirForm?: boolean }) {
  const [datos, setDatos] = useState<{ spots: Spot[]; aportes: { estado: string; nombre: string; slug: string }[] } | null>(null);
  const [form, setForm] = useState(abrirForm);
  const [aviso, setAviso] = useState("");
  const cargar = async () => {
    const r = await fetch("/api/mis-spots.php", { credentials: "same-origin" }).catch(() => null);
    setDatos(r?.ok ? await r.json() : { spots: [], aportes: [] });
  };
  useEffect(() => { cargar(); }, []);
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
                <span className={`fx-estado fx-estado-${s.estado}`}>{etiqueta[s.estado] ?? s.estado}</span>
              </li>
            );
          })}
        </ul>
      )}
      {datos.aportes.length > 0 && (
        <>
          <h3 className="fx-h4">Fotos que sumaste a otros spots</h3>
          <ul className="fx-spot-lista fx-spot-lista-mini">
            {datos.aportes.map((a, i) => <li key={i}><Link href={`/fotografos/spots/${a.slug}/`}>{a.nombre}</Link><span className={`fx-estado fx-estado-${a.estado}`}>{etiqueta[a.estado] ?? a.estado}</span></li>)}
          </ul>
        </>
      )}
    </div>
  );
}
