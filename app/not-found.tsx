import Link from "next/link";
import { Encabezado, Pie } from "@/components/fx/Marco";

// 404 de horadorada.mx: no es callejón sin salida, ofrece lo que más se busca.
export default function NotFound() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail">
        <div className="fx-wrap fx-cu-pagina">
          <h1 className="fx-h2">Esta página no existe</h1>
          <p className="fx-muted">Quizá se movió. Lo más visitado está aquí:</p>
          <div className="fx-cu-acc">
            <Link className="fx-btn fx-btn-accent" href="/spots/">Ver spots</Link>
            <Link className="fx-btn fx-btn-ghost" href="/rutas/">Rutas</Link>
            <Link className="fx-btn fx-btn-ghost" href="/">Inicio</Link>
          </div>
        </div>
      </main>
      <Pie />
    </div>
  );
}
