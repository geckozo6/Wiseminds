"use client";
// «Su mirada»: la misma rejilla en el perfil público y en el editor de «Perfil y redes». Las proporciones de cada
// foto salen del ancho de la rejilla (no de la pantalla), así lo que acomodas en el editor es lo que se ve en tu perfil.
import Link from "next/link";
import ImgEncuadre from "./ImgEncuadre";
import { textoAcomodo, type Acomodo } from "./useAcomodo";

export type FotoMirada = { id: number; url?: string; mini: string; encuadre?: string | null; spot?: string; slug?: string };

type Editar = {
  activa: number | null; acomodo: Acomodo | null;
  alTocar: (id: number, el: HTMLElement) => void;
  manejadores: Record<string, (e: React.PointerEvent<HTMLElement>) => void>;
};

export default function GaleriaMirada({ fotos, nombre, editar }: { fotos: FotoMirada[]; nombre?: string; editar?: Editar }) {
  const n = Math.min(fotos.length, 7);
  return (
    <div className="fx-pp-galeria-caja">
      <ul className={`fx-pp-galeria fx-pp-galeria-${n}${editar ? " is-editar" : ""}`}>
        {fotos.slice(0, 7).map((f) => {
          const activa = editar?.activa === f.id && editar.acomodo;
          const img = <ImgEncuadre src={f.url || f.mini} encuadre={activa ? textoAcomodo(editar!.acomodo!) : f.encuadre} alt={nombre ? `${f.spot}, foto de ${nombre}` : ""} loading="lazy" draggable={false} onContextMenu={(e) => e.preventDefault()} />;
          if (!editar) return <li key={f.id}><Link href={`/fotografos/spots/${f.slug}/`}>{img}<span>{f.spot}</span></Link></li>;
          return (
            <li key={f.id} data-foto={f.id} className={activa ? "is-acomodando" : ""}>
              <div className="fx-pp-galeria-marco" {...(activa ? editar.manejadores : {})}
                role={activa ? undefined : "button"} tabIndex={activa ? undefined : 0} aria-label={activa ? undefined : "Acomodar esta foto"}
                onClick={(e) => { if (!activa) editar.alTocar(f.id, e.currentTarget); }}
                onKeyDown={(e) => { if (!activa && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); editar.alTocar(f.id, e.currentTarget); } }}>
                {img}
                <span>{activa ? "✥ Arrastra para acomodar" : "✥ Acomodar"}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
