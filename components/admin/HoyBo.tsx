"use client";
// «Hoy»: la primera pantalla del back, en las mismas tres áreas del menú y en su orden:
// Atención (clientes), Tráfico y Contenido. Cada área dice qué te espera y cómo va; todo lleva a donde se atiende.
import { useEffect, useState } from "react";

export type Pendiente = { area: string; tab: string; clave: string; cuantos: number; texto: string };
type Numero = { area: string; clave: string; texto: string; tab: string; ahora: number; antes: number };
type Liga = { nombre: string; href: string; n: number };
export type Resumen = {
  pendientes: Pendiente[]; numeros: Numero[]; embudo: { estado: string; texto: string; n: number }[];
  serie: { dia: string; n: number }[]; top: Liga[]; topRutas: Liga[]; totales: { texto: string; n: number; tab: string }[];
};

export const cargarResumen = (): Promise<Resumen | null> =>
  fetch("/api/admin/resumen.php", { credentials: "same-origin" }).then((r) => r.json()).then((j) => (j.ok ? j : null)).catch(() => null);

const fmt = (n: number) => n.toLocaleString("es-MX");

function Cambio({ ahora, antes }: { ahora: number; antes: number }) {
  if (!antes && !ahora) return <small className="bo-hoy-delta">sin movimiento</small>;
  if (!antes) return <small className="bo-hoy-delta is-sube">nuevo esta semana</small>;
  const p = Math.round(((ahora - antes) / antes) * 100);
  if (p === 0) return <small className="bo-hoy-delta">igual que la semana pasada</small>;
  return <small className={`bo-hoy-delta ${p > 0 ? "is-sube" : "is-baja"}`}>{p > 0 ? "↑" : "↓"} {Math.abs(p)}% vs. semana pasada</small>;
}

function Pendientes({ lista, ir, vacio }: { lista: Pendiente[]; ir: (t: string) => void; vacio: string }) {
  if (!lista.length) return <p className="bo-hoy-ok">✓ {vacio}</p>;
  return (
    <ul className="bo-hoy-lista">
      {lista.map((p) => (
        <li key={p.clave}><button type="button" onClick={() => ir(p.tab)}><b>{fmt(p.cuantos)}</b><span>{p.texto}</span><i aria-hidden>Atender →</i></button></li>
      ))}
    </ul>
  );
}

function Numeros({ lista, ir }: { lista: Numero[]; ir: (t: string) => void }) {
  if (!lista.length) return null;
  return (
    <ul className="bo-hoy-numeros">
      {lista.map((n) => <li key={n.clave}><button type="button" onClick={() => ir(n.tab)}><span>{n.texto}</span><b>{fmt(n.ahora)}</b><Cambio ahora={n.ahora} antes={n.antes} /></button></li>)}
    </ul>
  );
}

function Top({ titulo, lista }: { titulo: string; lista: Liga[] }) {
  return (
    <div className="bo-hoy-top">
      <h4>{titulo}</h4>
      {lista.length ? <ol>{lista.map((t) => <li key={t.href}><a href={t.href} target="_blank" rel="noopener">{t.nombre}</a><span>{fmt(t.n)}</span></li>)}</ol> : <p className="sl-muted">Sin vistas esta semana.</p>}
    </div>
  );
}

// Barras de vistas por día: se lee de un vistazo si la semana va arriba o abajo.
function Serie({ datos }: { datos: Resumen["serie"] }) {
  if (!datos.length) return null;
  const max = Math.max(1, ...datos.map((d) => d.n));
  const dia = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString("es-MX", { weekday: "narrow" });
  return (
    <figure className="bo-hoy-serie" aria-label="Vistas de spots y rutas por día, últimas dos semanas">
      <div>{datos.map((d, i) => (
        <span key={d.dia} className={i >= 7 ? "is-actual" : ""} title={`${new Date(`${d.dia}T12:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "short" })}: ${fmt(d.n)} vistas`}>
          <i style={{ height: `${Math.max(3, (d.n / max) * 100)}%` }} /><small>{dia(d.dia)}</small>
        </span>
      ))}</div>
      <figcaption><span className="is-antes">Semana pasada</span><span className="is-actual">Esta semana</span></figcaption>
    </figure>
  );
}

export default function HoyBo({ ir, nombre, resumen }: { ir: (tab: string) => void; nombre: string; resumen: Resumen | null | undefined }) {
  const [hora] = useState(() => new Date().getHours());
  const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
  useEffect(() => { document.title = "Hoy · Back office"; }, []);
  if (resumen === undefined) return <p className="sl-muted">Cargando…</p>;
  if (!resumen) return <p className="q-alert">No se pudo cargar el resumen.</p>;
  const pend = (a: string) => resumen.pendientes.filter((p) => p.area === a);
  const nums = (a: string) => resumen.numeros.filter((n) => n.area === a);
  const suma = (l: Pendiente[]) => l.reduce((s, p) => s + p.cuantos, 0);
  const total = suma(resumen.pendientes);
  const conClientes = resumen.embudo.length > 0;
  const cuenta = (a: string) => { const n = suma(pend(a)); return n ? <span className="bo-hoy-cuenta">{fmt(n)} {n === 1 ? "pendiente" : "pendientes"}</span> : <span className="bo-hoy-cuenta is-cero">al día</span>; };

  return (
    <div className="bo-hoy">
      <header className="bo-hoy-cabeza">
        <p className="bo-hoy-fecha">{new Date().toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1>{saludo}{nombre ? `, ${nombre}` : ""}.</h1>
        <p className="bo-hoy-lead">{total ? <>Hay <b>{fmt(total)}</b> {total === 1 ? "cosa que te espera" : "cosas que te esperan"}. Abajo, por área y de lo que más urge a lo que menos.</> : "Todo al día. No hay nada esperándote."}</p>
      </header>

      {conClientes && (
        <section className="bo-hoy-seccion bo-area-clientes" aria-labelledby="hoy-clientes">
          <header><h2 id="hoy-clientes"><i aria-hidden />Atención a clientes</h2>{cuenta("clientes")}</header>
          <Pendientes lista={pend("clientes")} ir={ir} vacio="Nadie esperando respuesta." />
          <h3>Dónde va cada cliente</h3>
          <ol className="bo-hoy-embudo">
            {resumen.embudo.map((e) => <li key={e.estado}><button type="button" onClick={() => ir("clientes")}><b>{fmt(e.n)}</b><span>{e.texto}</span></button></li>)}
          </ol>
          <h3>Esta semana</h3>
          <Numeros lista={nums("clientes")} ir={ir} />
        </section>
      )}

      <section className="bo-hoy-seccion bo-area-trafico" aria-labelledby="hoy-trafico">
        <header><h2 id="hoy-trafico"><i aria-hidden />Tráfico</h2><span className="bo-hoy-cuenta is-cero">últimos 7 días</span></header>
        <Numeros lista={nums("trafico")} ir={ir} />
        <Serie datos={resumen.serie} />
        <div className="bo-hoy-tops">
          <Top titulo="Spots más vistos" lista={resumen.top} />
          <Top titulo="Rutas más vistas" lista={resumen.topRutas} />
        </div>
      </section>

      <section className="bo-hoy-seccion bo-area-contenido" aria-labelledby="hoy-contenido">
        <header><h2 id="hoy-contenido"><i aria-hidden />Contenido</h2>{cuenta("contenido")}</header>
        <Pendientes lista={pend("contenido")} ir={ir} vacio="Nada por revisar. Buen momento para mejorar guías o completar spots." />
        <h3>Lo que hay publicado</h3>
        <ul className="bo-hoy-totales">
          {resumen.totales.map((t) => <li key={t.texto}><button type="button" onClick={() => ir(t.tab)}><b>{fmt(t.n)}</b><span>{t.texto}</span></button></li>)}
        </ul>
        <h3>Esta semana</h3>
        <Numeros lista={nums("contenido")} ir={ir} />
      </section>
    </div>
  );
}
