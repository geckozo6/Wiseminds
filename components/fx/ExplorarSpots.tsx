"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { categorias, type Spot } from "@/lib/spots";
import type { Punto } from "./Mapa";

const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="fx-mapa fx-mapa-carga" style={{ height: "68vh" }} /> });

export type Renta = { slug: string; name: string; zona: string; lat: number; lng: number; img: string };

// Mapa de spots: los de la comunidad (desde la base) y los espacios en renta (de la página).
export default function ExplorarSpots({ rentas, inicial = {} }: { rentas: Renta[]; inicial?: { entidad?: string; cat?: string } }) {
  const [spots, setSpots] = useState<Spot[] | null>(null);
  const [tipo, setTipo] = useState<"todos" | "libre" | "renta">("todos");
  const [entidad, setEntidad] = useState(inicial.entidad ?? "");
  const [cat, setCat] = useState(inicial.cat ?? "");
  const [q, setQ] = useState("");
  useEffect(() => {
    fetch("/api/spots.php").then((r) => r.json()).then((j) => setSpots(j.ok ? j.spots : [])).catch(() => setSpots([]));
  }, []);

  const libres = useMemo(() => (spots ?? []).filter((s) =>
    (!entidad || s.entidad === entidad) && (!cat || s.categoria === cat) &&
    (!q || `${s.nombre} ${s.ciudad} ${s.entidad}`.toLowerCase().includes(q.toLowerCase()))), [spots, entidad, cat, q]);
  const enRenta = useMemo(() => rentas.filter((r) => !cat && (!entidad || r.zona.includes(entidad)) && (!q || `${r.name} ${r.zona}`.toLowerCase().includes(q.toLowerCase()))), [rentas, entidad, cat, q]);
  const puntos: Punto[] = useMemo(() => [
    ...(tipo !== "renta" ? libres.map((s) => ({ id: `s${s.id}`, lat: s.lat!, lng: s.lng!, tipo: "libre" as const, titulo: s.nombre, sub: [s.ciudad, s.entidad].filter(Boolean).join(", "), href: `/fotografos/spots/${s.slug}/`, mini: s.mini })) : []),
    ...(tipo !== "libre" ? enRenta.map((r) => ({ id: `r${r.slug}`, lat: r.lat, lng: r.lng, tipo: "renta" as const, titulo: r.name, sub: r.zona, href: `/fotografos/locaciones/${r.slug}/`, mini: r.img })) : []),
  ], [libres, enRenta, tipo]);
  const destacado = inicial.entidad || inicial.cat ? undefined : spots?.find((s) => s.destacado);
  // Una página de estado o tipo sin spots no debe aparecer en Google (contenido vacío).
  const vacia = spots !== null && (inicial.entidad || inicial.cat) && !spots.some((s) => (!inicial.entidad || s.entidad === inicial.entidad) && (!inicial.cat || s.categoria === inicial.cat));
  useEffect(() => {
    if (!vacia) return;
    const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex"; document.head.appendChild(m);
    return () => m.remove();
  }, [vacia]);
  const usadas = useMemo(() => [...new Set([...(spots ?? []).map((s) => s.entidad), inicial.entidad ?? ""].filter(Boolean))].sort(), [spots, inicial.entidad]);

  return (
    <>
      <div className="fx-spots-filtros">
        <div className="fx-tabs" role="tablist" aria-label="Tipo de spot">
          <button role="tab" aria-selected={tipo === "todos"} onClick={() => setTipo("todos")}>Todos <span>{libres.length + enRenta.length}</span></button>
          <button role="tab" aria-selected={tipo === "libre"} onClick={() => setTipo("libre")}><i className="fx-dot fx-dot-libre" />Spots libres <span>{libres.length}</span></button>
          <button role="tab" aria-selected={tipo === "renta"} onClick={() => setTipo("renta")}><i className="fx-dot fx-dot-renta" />En renta <span>{enRenta.length}</span></button>
        </div>
        <select value={entidad} onChange={(e) => setEntidad(e.target.value)} aria-label="Estado"><option value="">Todo México</option>{usadas.map((x) => <option key={x}>{x}</option>)}</select>
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Tipo de lugar"><option value="">Todo tipo de lugar</option>{Object.entries(categorias).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input type="search" placeholder="Buscar spot o ciudad" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
      </div>
      {destacado && !entidad && !cat && !q && (
        <Link href={`/fotografos/spots/${destacado.slug}/`} className="fx-destacado fx-destacado-ancho">
          {destacado.mini && <img src={destacado.mini} alt="" loading="lazy" />}
          <span><small>Spot destacado</small><b>{destacado.nombre}</b><span className="fx-muted fx-small">{[destacado.ciudad, destacado.entidad].filter(Boolean).join(", ")}</span></span>
        </Link>
      )}
      <Mapa puntos={puntos} alto="68vh" />
      {spots === null ? <p className="fx-muted">Cargando spots…</p> : puntos.length === 0 ? (
        <p className="fx-empty">No hay spots con esos filtros.</p>
      ) : (
        <div className="fx-spot-grid">
          {puntos.slice(0, 60).map((p) => (
            <article key={p.id} className={`fx-spot-card fx-spot-${p.tipo}`}>
              {p.mini ? <img src={p.mini} alt="" loading="lazy" width={320} height={220} /> : <span className="fx-spot-sinfoto">Sin fotos todavía</span>}
              <div>
                <span className="fx-spot-tipo">{p.tipo === "renta" ? "En renta" : "Spot libre"}</span>
                <h3><Link href={p.href} className="fx-stretch">{p.titulo}</Link></h3>
                {p.sub && <p className="fx-muted fx-small">{p.sub}</p>}
              </div>
            </article>
          ))}
        </div>
      )}
      {puntos.length > 60 && <p className="fx-muted fx-small">Se muestran 60 de {puntos.length}. Usa los filtros o el mapa para encontrar más.</p>}
    </>
  );
}
