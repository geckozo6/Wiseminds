import Link from "next/link";
import SiguienteConvocatoria from "./SiguienteConvocatoria";
import { diaMes, mesAnio, type Edicion, type Ganador } from "@/lib/ganadores";

// Tarjetas de mexicanos premiados (portada de Ganadores y página de cada edición).
export function HechoEnMexico({ lista }: { lista: (Ganador & { c: Edicion })[] }) {
  if (!lista.length) return null;
  return (
    <section className="fx-guia-seccion">
      <h2>Hecho en México. <em>La que sigue puede ser tuya.</em></h2>
      <ul className="fx-gana-mx">
        {lista.map((g) => (
          <li key={g.c.id + g.nombre} data-externo>
            <small>{g.c.concurso} {g.c.edicion}</small>
            <b>{g.nombre}</b>
            <span className="fx-gana-premio">{g.premio}</span>
            {g.obra && <em>«{g.obra}»</em>}
            {g.nota && <p>{g.nota}</p>}
            <a href={g.liga || g.c.liga} target="_blank" rel="noopener nofollow">Ver la foto en el sitio oficial ↗</a>
            <SiguienteConvocatoria concurso={g.c.concurso} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// Una edición de un concurso. Con `limite`, muestra los primeros y liga a la página completa de la edición.
export function EdicionConcurso({ c, limite, titulo = "h2" }: { c: Edicion; limite?: number; titulo?: "h2" | "h1" }) {
  const lista = limite ? c.ganadores.slice(0, limite) : c.ganadores;
  const Titulo = titulo;
  return (
    <section className="fx-guia-seccion fx-gana-concurso">
      {titulo === "h2" && <Titulo>{limite ? <Link href={`/fotografos/ganadores/${c.id}/`}>{c.concurso} {c.edicion}</Link> : `${c.concurso} ${c.edicion}`}</Titulo>}
      <p className="fx-muted fx-small">{c.organiza} · resultados de {mesAnio(c.anunciado)}{c.verificado && <> · ✓ verificado {diaMes(c.verificado)}</>} · <a href={c.liga} target="_blank" rel="noopener nofollow">galería oficial ↗</a></p>
      <ol className="fx-gana-lista">
        {lista.map((g) => (
          <li key={g.nombre + g.premio} data-externo data-mx={g.mexicano || undefined}>
            <span className="fx-gana-premio">{g.premio}</span>
            <b>{g.liga ? <a href={g.liga} target="_blank" rel="noopener nofollow">{g.nombre} ↗</a> : g.nombre}</b>{g.pais && <span className="fx-muted"> · {g.pais}</span>}
            {g.obra && <em> «{g.obra}»</em>}
            {g.nota && <p className="fx-muted fx-small">{g.nota}</p>}
          </li>
        ))}
      </ol>
      {limite && c.ganadores.length > limite && <p className="fx-small"><Link href={`/fotografos/ganadores/${c.id}/`}>Ver los {c.ganadores.length} premiados de {c.concurso} {c.edicion} →</Link></p>}
    </section>
  );
}

// Histórico: ediciones anteriores agrupadas por año.
export function Anteriores({ lista, aqui }: { lista: Edicion[]; aqui?: string }) {
  const otras = lista.filter((c) => c.id !== aqui);
  if (!otras.length) return null;
  const anios = [...new Set(otras.map((c) => c.anunciado.slice(0, 4)))];
  return (
    <section className="fx-guia-seccion fx-gana-archivo">
      <h2>Ediciones anteriores</h2>
      {anios.map((y) => (
        <div key={y}>
          <h3>{y}</h3>
          <ul>{otras.filter((c) => c.anunciado.startsWith(y)).map((c) => <li key={c.id}><Link href={`/fotografos/ganadores/${c.id}/`}>{c.concurso} {c.edicion}</Link> <span className="fx-muted fx-small">· {mesAnio(c.anunciado)}</span></li>)}</ul>
        </div>
      ))}
    </section>
  );
}
