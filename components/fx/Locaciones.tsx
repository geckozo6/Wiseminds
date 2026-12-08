"use client";

import Link from "next/link";
import { useState } from "react";
import Guardar, { useGuardadas } from "./Guardar";
import { money } from "@/lib/site";
import type { Locacion } from "@/lib/fotografos";

// Rejilla de locaciones con pestañas "Todas" y "Guardadas".
export default function Locaciones({ items }: { items: Locacion[] }) {
  const { guardadas } = useGuardadas();
  const [vista, setVista] = useState<"todas" | "guardadas">("todas");
  const lista = vista === "todas" ? items : items.filter((l) => guardadas.includes(l.slug));
  return (
    <>
      <div className="fx-tabs" role="tablist" aria-label="Filtrar locaciones">
        <button role="tab" aria-selected={vista === "todas"} onClick={() => setVista("todas")}>Todas <span>{items.length}</span></button>
        <button role="tab" aria-selected={vista === "guardadas"} onClick={() => setVista("guardadas")}>Guardadas <span>{guardadas.length}</span></button>
      </div>
      {lista.length === 0 ? (
        <p className="fx-empty">Aún no guardas ninguna. Toca el corazón de una locación para tenerla a la mano.</p>
      ) : (
        <div className="fx-loc-grid">
          {lista.map((l) => (
            <article key={l.slug} className="fx-loc">
              <div className="fx-loc-img">
                <img src={l.img} alt={l.alt} loading="lazy" width={800} height={584} />
                <Guardar slug={l.slug} name={l.name} />
              </div>
              <div className="fx-loc-body">
                <p className="fx-eyebrow">{l.zona}</p>
                <h3><Link href={`/fotografos/locaciones/${l.slug}/`} className="fx-stretch">{l.name}</Link></h3>
                <p className="fx-loc-price"><b data-ejemplo="">{money(l.precioHora)}</b> / hora · mínimo {l.minHoras} h</p>
                <ul className="fx-tags">{l.etiquetas.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
