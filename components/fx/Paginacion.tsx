"use client";
// Paginación con números (1 2 3 … 10), anterior/siguiente y cuántos ver por página. La página vive en la URL
// (la pone quien la usa), así que al abrir un resultado y regresar se vuelve a la misma página.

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

export default function Paginacion({ total, pagina, porPagina, alCambiar, alCambiarTam, cosa = "lugares" }: {
  total: number; pagina: number; porPagina: number; alCambiar: (p: number) => void; alCambiarTam: (n: number) => void; cosa?: string;
}) {
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  if (total <= TAMANOS[0]) return null;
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
