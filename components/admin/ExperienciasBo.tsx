"use client";
// Back office › Talleres: lo que publican los miembros (salidas, talleres, workshops, cursos). Arriba la cola de revisión;
// abajo todo lo demás con filtros, lo vendido y la comisión (las ventas solo las ve el admin).
import { useEffect, useMemo, useState } from "react";
import MaterialEstudio, { type Pieza } from "./MaterialEstudio";
import { guardarDestacado } from "./DestacadoBo";
import { diaCorto, pesos, type Experiencia } from "@/components/fx/experiencias";

type Exp = Experiencia & { estado: string; motivo: string; actualizado: string; correo: string; inscripciones: number; lugaresVendidos: number; vendido?: number; comisionGanada?: number };
type Venta = { titulo: string; nombre: string; lugares: number; total: number; comision: number; pago: string; ref: string; fecha: string; creado: string };
type Datos = { experiencias: Exp[]; comision: number; ventas: { inscripciones: number; lugares: number; total: number; comision: number } | null; ultimas: Venta[] };
const api = (init?: RequestInit) => fetch("/api/admin/experiencias.php", { credentials: "same-origin", ...init }).then((r) => r.json()).catch(() => null);
const post = (b: object) => api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
const ESTADOS: Record<string, string> = { revision: "Por revisar", publicada: "Publicada", pausada: "Pausada", rechazada: "Rechazada", borrador: "Borrador" };

export default function ExperienciasBo({ admin }: { admin: boolean }) {
  const [d, setD] = useState<Datos | null>(null);
  const [filtro, setFiltro] = useState("todas");
  const [buscar, setBuscar] = useState("");
  const [pct, setPct] = useState("");
  const [material, setMaterial] = useState<Pieza | null>(null);
  const [abierta, setAbierta] = useState("");
  const tomar = (j: (Datos & { ok?: boolean }) | null) => { if (j?.ok) { setD(j); setPct(String(j.comision)); } else alert("No se pudo."); };
  useEffect(() => { api().then(tomar); }, []);
  const lista = useMemo(() => {
    if (!d) return [];
    const b = buscar.trim().toLowerCase();
    return d.experiencias.filter((e) => e.estado !== "revision" && (filtro === "todas" || e.estado === filtro) && (!b || `${e.titulo} ${e.quien.nombre} ${e.ciudad}`.toLowerCase().includes(b)));
  }, [d, filtro, buscar]);
  if (!d) return <p className="sl-muted">Cargando…</p>;

  const cola = d.experiencias.filter((e) => e.estado === "revision");
  const decidir = async (e: Exp, accion: "aprobar" | "rechazar" | "pausar") => {
    const motivo = accion === "aprobar" ? "" : prompt(accion === "rechazar" ? "¿Qué le falta? (le llega por correo)" : "¿Por qué se pausa? (lo ve quien organiza)", "");
    if (motivo === null || (accion === "rechazar" && !motivo.trim())) return;
    tomar(await post({ accion, codigo: e.codigo, motivo }));
  };
  const pieza = (e: Exp): Pieza => ({ tipo: e.tipoTexto, titulo: e.titulo, sub: [e.fechas[0] ? diaCorto(e.fechas[0].fecha) : "", e.ciudad || (e.modalidad === "en_linea" ? "En línea" : ""), e.precio ? pesos(e.precio) : ""].filter(Boolean).join(" · "), foto: e.foto, href: `/fotografos/experiencias/ver/?c=${e.codigo}`, boton: "Aparta tu lugar", ref: { tipo: "experiencia", id: e.codigo } });
  const conteo = (k: string) => d.experiencias.filter((e) => k === "todas" ? e.estado !== "revision" : e.estado === k).length;

  const Tarjeta = ({ e, cola }: { e: Exp; cola?: boolean }) => (
    <li className={`bo-exp${cola ? " is-cola" : ""}`}>
      {e.foto ? <img src={e.foto} alt="" /> : <i />}
      <div className="bo-exp-txt">
        <span className={`bo-estado is-${e.estado}`}>{ESTADOS[e.estado] ?? e.estado}</span>
        <b>{e.titulo}</b>
        <small>{e.tipoTexto} · {e.modalidad === "en_linea" ? "En línea" : [e.lugar, e.ciudad, e.entidad].filter(Boolean).join(", ")} · {pesos(e.precio)} · cupo {e.cupo}</small>
        <small>{e.quien.nombre}{e.correo && ` · ${e.correo}`} · {e.fechas.length ? `${e.fechas.length} fecha${e.fechas.length > 1 ? "s" : ""}, próxima ${diaCorto(e.fechas[0].fecha)}` : "sin fechas futuras"}</small>
        {e.motivo && e.estado !== "publicada" && <small className="bo-exp-motivo">{e.motivo}</small>}
        {(cola || abierta === e.codigo) && (
          <div className="bo-exp-detalle">
            <p>{e.descripcion}</p>
            {e.incluye && <p><b>Incluye:</b> {e.incluye.split("\n").filter(Boolean).join(" · ")}</p>}
            {e.duracion && <p><b>Duración:</b> {e.duracion} · <b>Nivel:</b> {e.nivelTexto}</p>}
          </div>
        )}
      </div>
      <div className="bo-exp-num"><b>{e.lugaresVendidos}</b><small>lugares</small>{admin && e.vendido ? <small>{pesos(e.vendido)}</small> : null}</div>
      <div className="bo-exp-acciones">
        {e.estado !== "publicada" && <button className="sl-btn sl-btn-primary" onClick={() => decidir(e, "aprobar")}>Aprobar</button>}
        {["revision", "borrador"].includes(e.estado) && <button className="sl-btn sl-btn-ghost" onClick={() => decidir(e, "rechazar")}>Pedir cambios</button>}
        {e.estado === "publicada" && <button className="sl-btn sl-btn-ghost" onClick={() => decidir(e, "pausar")}>Pausar</button>}
        <a className="bo-link" href={`/fotografos/experiencias/ver/?c=${e.codigo}`} target="_blank">Ver ↗</a>
        {!cola && <button className="bo-link" onClick={() => setAbierta(abierta === e.codigo ? "" : e.codigo)}>{abierta === e.codigo ? "Menos" : "Detalle"}</button>}
        {e.estado === "publicada" && <button className="bo-vt-crear" onClick={() => setMaterial(pieza(e))}>✦ Material</button>}
      </div>
    </li>
  );

  return (
    <div className="bo-exps">
      {admin && d.ventas && (
        <div className="bo-vt-kpis">
          <div><small>Inscripciones</small><b>{d.ventas.inscripciones}</b><span className="bo-vt-cambio">{d.ventas.lugares} lugares</span></div>
          <div><small>Vendido</small><b>{pesos(d.ventas.total)}</b><span className="bo-vt-cambio">modo prueba: aún sin cobro real</span></div>
          <div><small>Tu comisión</small><b>{pesos(d.ventas.comision)}</b><span className="bo-vt-cambio">lo que se queda Hora Dorada</span></div>
          <div><small>Comisión vigente</small>
            <b className="bo-exp-pct"><input type="number" min={0} max={50} step={0.5} value={pct} onChange={(e) => setPct(e.target.value)} />%</b>
            <button className="bo-link" disabled={Number(pct) === d.comision} onClick={async () => tomar(await post({ accion: "comision", pct: Number(pct) }))}>Guardar</button></div>
        </div>
      )}

      <section className="bo-vt-panel">
        <header className="bo-exp-cab"><h3>Por revisar</h3><small className="sl-muted">{cola.length ? `${cola.length} esperando` : "Nada pendiente ✓"}</small></header>
        {cola.length > 0 && <ul className="bo-exp-lista">{cola.map((e) => <Tarjeta key={e.codigo} e={e} cola />)}</ul>}
      </section>

      <section className="bo-vt-panel">
        <header className="bo-exp-cab">
          <h3>Todas</h3>
          <input className="bo-buscar" value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar título, organizador o ciudad" />
        </header>
        <div className="bo-vt-tipos" role="group" aria-label="Estado">
          {["todas", "publicada", "pausada", "rechazada", "borrador"].map((k) => (
            <button key={k} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{k === "todas" ? "Todas" : ESTADOS[k]} <b>{conteo(k)}</b></button>
          ))}
        </div>
        {lista.length ? <ul className="bo-exp-lista">{lista.map((e) => <Tarjeta key={e.codigo} e={e} />)}</ul> : <p className="sl-muted">Nada con ese filtro.</p>}
      </section>

      {admin && d.ultimas.length > 0 && (
        <section className="bo-vt-panel">
          <header className="bo-exp-cab"><h3>Últimas inscripciones</h3></header>
          <table className="bo-exp-tabla">
            <thead><tr><th>Cuándo</th><th>Experiencia</th><th>Quién</th><th>Lugares</th><th>Total</th><th>Comisión</th><th>Pago</th></tr></thead>
            <tbody>{d.ultimas.map((v) => (
              <tr key={v.ref}><td>{v.creado}</td><td>{v.titulo}<small> · {diaCorto(v.fecha)}</small></td><td>{v.nombre}</td><td>{v.lugares}</td><td>{pesos(v.total)}</td><td>{pesos(v.comision)}</td><td>{v.pago === "prueba" ? <span className="bo-estado">prueba</span> : v.pago}<small> {v.ref}</small></td></tr>
            ))}</tbody>
          </table>
        </section>
      )}
      {material && <MaterialEstudio pieza={material} cerrar={() => setMaterial(null)} destacar={admin ? guardarDestacado : undefined} />}
    </div>
  );
}
