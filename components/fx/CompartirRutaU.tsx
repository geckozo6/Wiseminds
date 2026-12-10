"use client";
// Botón de compartir de una ruta de la comunidad: el mismo en su página y en «Mis rutas».
// Si la ruta llega sin paradas (como en la lista del panel), las pide al montarse.
import { useEffect, useState } from "react";
import Compartir from "./Compartir";
import { medirParadas, type RutaU } from "@/lib/rutasUsuario";
import { kmTexto } from "@/lib/rutas";

export default function CompartirRutaU({ ruta, clase }: { ruta: RutaU; clase?: string }) {
  const [r, setR] = useState<RutaU | null>(ruta.paradas ? ruta : null);
  useEffect(() => {
    if (ruta.paradas) return setR(ruta);
    let vivo = true;
    fetch(`/api/rutas-usuario.php?c=${ruta.codigo}`, { credentials: "same-origin" }).then((x) => x.json()).then((j) => vivo && j.ok && setR(j.ruta)).catch(() => {});
    return () => { vivo = false; };
  }, [ruta]);
  if (!r) return null;
  const p = r.paradas ?? [];
  const { km, modo } = medirParadas(p);
  const fotos = p.flatMap((x) => (x.mini ? [x.mini.replace("&t=1", "").replace("t=1&", "")] : [])).slice(0, 3);
  return <Compartir url={`/fotografos/rutas/u/${r.codigo}/`} corto={`/r/${r.codigo}`} frase={r.mia ? "Mi ruta" : "Una ruta para fotografiar"} titulo={r.titulo}
    sub={`${p.length} paradas · ${kmTexto(km)} ${modo}${p[0] ? ` · ${p[0].ciudad || p[0].entidad}` : ""}`} fotos={fotos} puntos={p} geo={p[0]} autor={r.autor.nombre}
    clase={clase ?? "fx-btn fx-btn-light fx-compartir-btn"} />;
}
