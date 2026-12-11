"use client";
// «Hoy»: la primera pantalla del back. Responde dos preguntas y nada más:
// ¿qué me está esperando? (cada pendiente lleva directo a donde se atiende) y ¿cómo va el sitio esta semana?
import { useEffect, useState } from "react";

export type Pendiente = { area: string; tab: string; clave: string; cuantos: number; texto: string };
type Numero = { clave: string; texto: string; tab: string; ahora: number; antes: number };
export type Resumen = { pendientes: Pendiente[]; numeros: Numero[]; top: { nombre: string; slug: string; n: number }[] };

export const cargarResumen = (): Promise<Resumen | null> =>
  fetch("/api/admin/resumen.php", { credentials: "same-origin" }).then((r) => r.json()).then((j) => (j.ok ? j : null)).catch(() => null);

const AREA: Record<string, string> = { clientes: "Clientes", contenido: "Contenido del sitio" };
const fmt = (n: number) => n.toLocaleString("es-MX");

function Cambio({ ahora, antes }: { ahora: number; antes: number }) {
  if (!antes && !ahora) return <small className="bo-hoy-delta">sin movimiento</small>;
  if (!antes) return <small className="bo-hoy-delta is-sube">nuevo esta semana</small>;
  const p = Math.round(((ahora - antes) / antes) * 100);
  if (p === 0) return <small className="bo-hoy-delta">igual que la semana pasada</small>;
  return <small className={`bo-hoy-delta ${p > 0 ? "is-sube" : "is-baja"}`}>{p > 0 ? "↑" : "↓"} {Math.abs(p)}% vs. semana pasada</small>;
}

export default function HoyBo({ ir, nombre, resumen }: { ir: (tab: string) => void; nombre: string; resumen: Resumen | null | undefined }) {
  const [hora] = useState(() => new Date().getHours());
  const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
  useEffect(() => { document.title = "Hoy · Back office"; }, []);
  if (resumen === undefined) return <p className="sl-muted">Cargando…</p>;
  if (!resumen) return <p className="q-alert">No se pudo cargar el resumen.</p>;
  const total = resumen.pendientes.reduce((s, p) => s + p.cuantos, 0);
  const areas = [...new Set(resumen.pendientes.map((p) => p.area))];

  return (
    <div className="bo-hoy">
      <header className="bo-hoy-cabeza">
        <p className="bo-hoy-fecha">{new Date().toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1>{saludo}{nombre ? `, ${nombre}` : ""}.</h1>
        <p className="bo-hoy-lead">{total ? <>Hay <b>{fmt(total)}</b> {total === 1 ? "cosa que te espera" : "cosas que te esperan"}. Empieza por arriba: va de lo que más urge a lo que menos.</> : "Todo al día. No hay nada esperándote."}</p>
      </header>

      <section className="bo-hoy-bloque" aria-labelledby="hoy-espera">
        <h2 id="hoy-espera">Te esperan</h2>
        {total === 0 ? (
          <p className="bo-hoy-vacio">✓ Bandeja en cero. Buen momento para mejorar contenido: <button type="button" onClick={() => ir("guias")}>Guías</button> · <button type="button" onClick={() => ir("portada")}>Portada</button> · <button type="button" onClick={() => ir("completar")}>Completar spots</button></p>
        ) : areas.map((a) => (
          <div key={a} className="bo-hoy-area">
            <h3>{AREA[a] ?? a}</h3>
            <ul className="bo-hoy-lista">
              {resumen.pendientes.filter((p) => p.area === a).map((p) => (
                <li key={p.clave}>
                  <button type="button" onClick={() => ir(p.tab)}>
                    <b>{fmt(p.cuantos)}</b><span>{p.texto}</span><i aria-hidden>Atender →</i>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="bo-hoy-bloque" aria-labelledby="hoy-semana">
        <h2 id="hoy-semana">Esta semana <small>últimos 7 días</small></h2>
        <ul className="bo-hoy-numeros">
          {resumen.numeros.map((n) => (
            <li key={n.clave}><button type="button" onClick={() => ir(n.tab)}><span>{n.texto}</span><b>{fmt(n.ahora)}</b><Cambio ahora={n.ahora} antes={n.antes} /></button></li>
          ))}
        </ul>
        {resumen.top.length > 0 && (
          <div className="bo-hoy-top">
            <h3>Lo más visto</h3>
            <ol>{resumen.top.map((t) => <li key={t.slug}><a href={`/fotografos/spots/${t.slug}/`} target="_blank" rel="noopener">{t.nombre}</a><span>{fmt(t.n)}</span></li>)}</ol>
          </div>
        )}
      </section>
    </div>
  );
}
