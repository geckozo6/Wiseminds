"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Spot } from "@/lib/spots";
import { TopMini } from "./TopComunidad";

const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="fx-mapa fx-mapa-carga" style={{ height: 460 }} /> });

// Adelanto del mapa de spots en la portada.
export default function SpotsPortada() {
  const [spots, setSpots] = useState<Spot[]>([]);
  useEffect(() => { fetch("/api/spots.php").then((r) => r.json()).then((j) => j.ok && setSpots(j.spots)).catch(() => {}); }, []);
  const estados = new Set(spots.map((s) => s.entidad).filter(Boolean)).size;
  const destacado = spots.find((s) => s.destacado);
  return (
    <div className="fx-spots-portada">
      <Mapa alto={460} puntos={spots.map((s) => ({ id: String(s.id), lat: s.lat!, lng: s.lng!, tipo: "libre", titulo: s.nombre, sub: [s.ciudad, s.entidad].filter(Boolean).join(", "), href: `/fotografos/spots/${s.slug}/`, mini: s.mini }))} />
      <div className="fx-spots-portada-pie">
        <p>{spots.length > 0 ? <><b>{spots.length} spots</b>{estados > 0 && <> en {estados} estados</>}, y contando.</> : "El mapa que arma la comunidad."}</p>
        {destacado && (
          <Link href={`/fotografos/spots/${destacado.slug}/`} className="fx-destacado">
            {destacado.mini && <img src={destacado.mini} alt="" loading="lazy" />}
            <span><small>Spot destacado</small><b>{destacado.nombre}</b><span className="fx-muted fx-small">{[destacado.ciudad, destacado.entidad].filter(Boolean).join(", ")}</span></span>
          </Link>
        )}
        <div className="fx-actions">
          <Link href="/fotografos/spots/" className="fx-btn fx-btn-accent">Abrir el mapa</Link>
          <Link href="/fotografos/spots/agregar/" className="fx-btn fx-btn-ghost">Comparte un spot</Link>
        </div>
      </div>
      <TopMini />
    </div>
  );
}
