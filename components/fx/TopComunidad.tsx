"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Contribuidor } from "@/lib/spots";

type Top = { mes: Contribuidor[]; siempre: Contribuidor[] };
function useTop() {
  const [t, setT] = useState<Top | null>(null);
  useEffect(() => { fetch("/api/top.php").then((r) => r.json()).then((j) => setT(j.ok ? j : { mes: [], siempre: [] })).catch(() => setT({ mes: [], siempre: [] })); }, []);
  return t;
}

const Nombre = ({ c }: { c: Contribuidor }) => (c.url ? <Link href={c.url}>{c.nombre}</Link> : <>{c.nombre}</>);

// Tabla completa del top: este mes y de siempre.
export default function TopComunidad() {
  const t = useTop();
  const [vista, setVista] = useState<"mes" | "siempre">("mes");
  if (!t) return <p className="fx-muted">Cargando…</p>;
  const lista = t[vista];
  const mes = new Date().toLocaleDateString("es-MX", { month: "long" });
  return (
    <>
      <div className="fx-tabs" role="tablist" aria-label="Periodo">
        <button role="tab" aria-selected={vista === "mes"} onClick={() => setVista("mes")}>En {mes}</button>
        <button role="tab" aria-selected={vista === "siempre"} onClick={() => setVista("siempre")}>De siempre</button>
      </div>
      {lista.length === 0 ? (
        <p className="fx-empty">{vista === "mes" ? "Nadie ha aportado este mes todavía. El primer spot te pone hasta arriba." : "Todavía no hay aportes."}</p>
      ) : (
        <ol className="fx-top">
          {lista.map((c, i) => (
            <li key={c.id}>
              <span className="fx-top-lugar">{i + 1}</span>
              <div>
                <b><Nombre c={c} /></b>
                <span className="fx-muted fx-small">{[c.spots && `${c.spots} ${c.spots === 1 ? "spot" : "spots"}`, c.fotos && `${c.fotos} ${c.fotos === 1 ? "foto" : "fotos"}`, c.datos && `datos en ${c.datos} ${c.datos === 1 ? "spot" : "spots"}`].filter(Boolean).join(" · ")}</span>
                {c.insignias.length > 0 && <ul className="fx-insignias">{c.insignias.map((x) => <li key={x.nombre} title={x.detalle} className={`fx-insignia-${x.id}`}>{x.nombre}</li>)}</ul>}
              </div>
              <span className="fx-top-puntos">{c.puntos}<small>pts</small></span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

// Versión corta para la portada: solo aparece cuando ya hay al menos 3 personas aportando.
export function TopMini() {
  const t = useTop();
  if (!t || t.siempre.length < 3) return null;
  return (
    <div className="fx-top-mini">
      <p className="fx-eyebrow">Quienes más aportan al mapa</p>
      <ol>{t.siempre.slice(0, 5).map((c) => <li key={c.id}><Nombre c={c} /> <span className="fx-muted fx-small">{c.puntos} pts</span></li>)}</ol>
      <Link href="/fotografos/spots/top/" className="fx-link-flecha">Ver el top completo →</Link>
    </div>
  );
}
