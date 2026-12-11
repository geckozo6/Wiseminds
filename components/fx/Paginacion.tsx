"use client";
// Paginación con números (1 2 3 … 10), anterior/siguiente y cuántos ver por página. La página vive en la URL
// (la pone quien la usa), así que al abrir un resultado y regresar se vuelve a la misma página.
// En el celular los números quedan chiquitos: ahí es un botón «Ver más» que va sumando debajo (acumula = true;
// quien la usa muestra de 0 a pagina × porPagina). useCelular dice en cuál de los dos modos estamos.
import { useEffect, useState } from "react";

export function useCelular(): boolean {
  const [cel, setCel] = useState(false);
  useEffect(() => {
    const m = matchMedia("(max-width: 700px)");
    const ver = () => setCel(m.matches);
    ver();
    m.addEventListener("change", ver);
    return () => m.removeEventListener("change", ver);
  }, []);
  return cel;
}

export const TAMANOS = [12, 24, 48, 96];

// Las páginas a mostrar: la primera, la última y dos a cada lado de la actual; «…» donde se salta.
function numeros(actual: number, total: number): (number | "…")[] {
  const r: (number | "…")[] = [];
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - actual) <= 2) r.push(i);
    else if (r[r.length - 1] !== "…") r.push("…");
  }
  return r;
}

export default function Paginacion({ total, pagina, porPagina, alCambiar, alCambiarTam, cosa = "lugares", acumula = false }: {
  total: number; pagina: number; porPagina: number; alCambiar: (p: number) => void; alCambiarTam: (n: number) => void; cosa?: string; acumula?: boolean;
}) {
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  if (total <= TAMANOS[0]) return null;
  if (acumula) {
    const vistos = Math.min(total, pagina * porPagina), quedan = total - vistos;
    return (
      <nav className="fx-paginas fx-paginas-mas" aria-label="Más resultados">
        <p className="fx-muted fx-small">Ves {vistos} de {total} {cosa}</p>
        {quedan > 0 && <button type="button" className="fx-btn fx-btn-ghost" onClick={() => alCambiar(pagina + 1)}>Ver {Math.min(quedan, porPagina)} más</button>}
      </nav>
    );
  }
  const desde = (pagina - 1) * porPagina + 1, hasta = Math.min(total, pagina * porPagina);
  return (
    <nav className="fx-paginas" aria-label="Páginas">
      <p className="fx-muted fx-small">{desde}–{hasta} de {total} {cosa}</p>
      {paginas > 1 && (
        <div className="fx-paginas-num">
          <button type="button" disabled={pagina === 1} onClick={() => alCambiar(pagina - 1)} aria-label="Página anterior">‹</button>
          {numeros(pagina, paginas).map((n, i) => n === "…"
            ? <span key={`e${i}`} aria-hidden="true">…</span>
            : <button key={n} type="button" aria-current={n === pagina ? "page" : undefined} onClick={() => alCambiar(n)}>{n}</button>)}
          <button type="button" disabled={pagina === paginas} onClick={() => alCambiar(pagina + 1)} aria-label="Página siguiente">›</button>
        </div>
      )}
      <label className="fx-small fx-paginas-tam">Ver
        <select value={porPagina} onChange={(e) => alCambiarTam(+e.target.value)}>{TAMANOS.map((t) => <option key={t} value={t}>{t}</option>)}</select>
        por página
      </label>
    </nav>
  );
}
