"use client";
import dynamic from "next/dynamic";
import type { ParadaCurada } from "@/lib/rutasCuradas";

const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="fx-mapa fx-mapa-carga" style={{ height: "100%" }} /> });

// Mapa de una ruta armada a mano: paradas numeradas y unidas en orden. Las que son spot ligan a su ficha.
export default function MapaRutaCurada({ paradas }: { paradas: ParadaCurada[] }) {
  const puntos = paradas.map((p, i) => ({ id: `${i}`, lat: p.lat, lng: p.lng, tipo: "libre" as const, titulo: `${i + 1}. ${p.nombre}`, href: p.spot ? `/fotografos/spots/${p.spot}/` : `#parada-${i + 1}`, num: i + 1 }));
  return <Mapa puntos={puntos} ruta alto="100%" />;
}
