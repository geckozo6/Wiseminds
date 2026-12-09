import type { Metadata } from "next";
import Link from "next/link";
import PaginaGuia from "@/components/fx/PaginaGuia";
import Revision from "@/components/fx/Revision";
import datos from "@/lib/ganadores.json";
import { fx } from "@/lib/fotografos";

const description = "Quién ganó los grandes concursos de fotografía: World Press Photo, Sony World Photography Awards, Wildlife Photographer of the Year y más, con los fotógrafos mexicanos premiados primero.";
export const metadata: Metadata = {
  title: { absolute: `Ganadores de concursos de fotografía 2026: mexicanos premiados | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/ganadores/" }, openGraph: { title: "Ganadores de concursos de fotografía", description },
};

type Ganador = { premio: string; nombre: string; pais: string; obra: string; nota?: string; liga?: string; mexicano?: boolean };
type Concurso = { id: string; concurso: string; edicion: string; organiza: string; anunciado: string; verificado?: string; liga: string; ganadores: Ganador[] };
const concursos = (datos.concursos as Concurso[]).slice().sort((a, b) => b.anunciado.localeCompare(a.anunciado));
const mexicanos = concursos.flatMap((c) => c.ganadores.filter((g) => g.mexicano).map((g) => ({ ...g, c })));
const fecha = (f: string) => new Date(f + "T12:00:00").toLocaleDateString("es-MX", { month: "long", year: "numeric" });

export default function Page() {
  return (
    <PaginaGuia actual="/fotografos/ganadores/" ruta={[{ href: "/fotografos/calendario-fotografico/", nombre: "Escena" }, { nombre: "Ganadores" }]}
      eyebrow="Escena · Ganadores" titulo={<>Quién <em>ganó</em></>}
      lead="Los resultados de los grandes concursos de fotografía, con los mexicanos primero. Las fotos se ven en el sitio de cada concurso: son de sus autores.">
      <Revision fecha={datos.revisado} />
      {mexicanos.length > 0 && (
        <section className="fx-guia-seccion">
          <h2>Hecho en México</h2>
          <ul className="fx-gana-mx">
            {mexicanos.map((g) => (
              <li key={g.c.id + g.nombre} data-externo>
                <small>{g.c.concurso} {g.c.edicion}</small>
                <b>{g.nombre}</b>
                <span className="fx-gana-premio">{g.premio}</span>
                {g.obra && <em>«{g.obra}»</em>}
                {g.nota && <p>{g.nota}</p>}
                <a href={g.liga || g.c.liga} target="_blank" rel="noopener nofollow">Ver la foto en el sitio oficial ↗</a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {concursos.map((c) => (
        <section key={c.id} className="fx-guia-seccion fx-gana-concurso">
          <h2>{c.concurso} {c.edicion}</h2>
          <p className="fx-muted fx-small">{c.organiza} · resultados de {fecha(c.anunciado)}{c.verificado && <> · ✓ verificado {new Date(c.verificado + "T12:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "short" }).replace(".", "")}</>} · <a href={c.liga} target="_blank" rel="noopener nofollow">galería oficial ↗</a></p>
          <ol className="fx-gana-lista">
            {c.ganadores.map((g) => (
              <li key={g.nombre} data-externo data-mx={g.mexicano || undefined}>
                <span className="fx-gana-premio">{g.premio}</span>
                <b>{g.liga ? <a href={g.liga} target="_blank" rel="noopener nofollow">{g.nombre} ↗</a> : g.nombre}</b>{g.pais && <span className="fx-muted"> · {g.pais}</span>}
                {g.obra && <em> «{g.obra}»</em>}
                {g.nota && <p className="fx-muted fx-small">{g.nota}</p>}
              </li>
            ))}
          </ol>
        </section>
      ))}
      <p className="fx-fuentes">Fuentes: comunicados oficiales de cada concurso. ¿Ganaste o conoces a un mexicano premiado que falte? <Link href="/fotografos/guias/#sugerir">Avísanos</Link>.</p>
    </PaginaGuia>
  );
}
