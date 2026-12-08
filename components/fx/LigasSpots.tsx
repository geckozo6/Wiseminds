import Link from "next/link";
import { categorias, entidades, slugDe } from "@/lib/spots";

// Ligas a todas las páginas de estado y de tipo: ayudan a recorrer el mapa y a que Google las encuentre.
export default function LigasSpots({ actual = "" }: { actual?: string }) {
  return (
    <nav className="fx-ligas-spots" aria-label="Explorar spots">
      <div>
        <h2 className="fx-h4">Spots por estado</h2>
        <ul>{entidades.map((e) => <li key={e}>{actual === e ? <span>{e}</span> : <Link href={`/fotografos/spots/en/${slugDe(e)}/`}>{e}</Link>}</li>)}</ul>
      </div>
      <div>
        <h2 className="fx-h4">Spots por tipo</h2>
        <ul>{Object.entries(categorias).filter(([k]) => k !== "otro").map(([k, v]) => <li key={k}>{actual === k ? <span>{v}</span> : <Link href={`/fotografos/spots/tipo/${k}/`}>{v}</Link>}</li>)}</ul>
      </div>
    </nav>
  );
}
