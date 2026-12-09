"use client";
// Pone la portada que el admin subió a cada tarjeta del índice de rutas (las que no tienen, se quedan con el degradado).
import { useEffect, useRef } from "react";

export default function PortadasRutas({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    fetch("/api/rutas.php").then((r) => r.json()).then((j) => {
      Object.entries((j?.portadas ?? {}) as Record<string, { url: string }>).forEach(([slug, f]) => {
        const caja = ref.current?.querySelector(`[data-ruta="${slug}"] .fx-rc-tarjeta-foto`);
        if (caja) caja.innerHTML = `<img src="${f.url.replace(/"/g, "")}" alt="" loading="lazy">`;
      });
    }).catch(() => {});
  }, []);
  return <div ref={ref} className="fx-rc-indice">{children}</div>;
}
