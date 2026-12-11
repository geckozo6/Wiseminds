"use client";

import { useEffect, useMemo, useState } from "react";
import SpotsBo from "./SpotsBo";
import HeroBo from "./HeroBo";
import CalendarioBo from "./CalendarioBo";
import GuiasBo from "./GuiasBo";
import VistasBo from "./VistasBo";
import ExperienciasBo from "./ExperienciasBo";
import MaterialEstudio, { type Pieza } from "./MaterialEstudio";
import { guardarDestacado } from "./DestacadoBo";
import DestacadoBo from "./DestacadoBo";
import CompletarBo from "./CompletarBo";
import VentaBo from "./VentaBo";
import RutasBo from "./RutasBo";
import EquipoBo from "./EquipoBo";
import AgenteBo from "./AgenteBo";
import Avisos from "./Avisos";
import HoyBo, { cargarResumen, type Resumen } from "./HoyBo";
import { cargarYo, type Yo } from "./SelectorAutor";

type Cliente = { id: number; sector: string; estado: string; nombre: string | null; correo: string; whatsapp: string | null; ciudad: string | null; slug: string | null; creado: string; actualizado: string; envios: number; fotos: number; listo?: string | null };
type Detalle = { cliente: Cliente & { datos: Record<string, string>; notas: string | null }; eventos: { tipo: string; detalle: string | null; creado: string }[]; fotos: { id: number; mini: string; portada: boolean }[] };

const api = (ruta: string, init?: RequestInit) => fetch(`/api/admin/${ruta}`, { credentials: "same-origin", ...init });
const post = (ruta: string, body: unknown) => api(ruta, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const sectores: Record<string, string> = { fotografos: "Fotógrafos", locaciones: "Espacios en renta", comunidad: "Comunidad", consultorio: "Salud", legal: "Legal" };
const CONTRATO: Record<string, string> = { fotografos: "Sitio de fotógrafo", locaciones: "Espacio en renta", comunidad: "Miembro de la comunidad", consultorio: "Sitio de consultorio", legal: "Sitio legal" };
// Los estados internos en palabras de qué tiene el cliente y qué sigue.
const ETIQUETA: Record<string, string> = {
  nuevo: "Pidió info", contactado: "En plática", pago: "Pagó · falta armar su sitio", configurando: "Armando su sitio",
  publicado: "Sitio publicado", activo: "Activo", cancelado: "Canceló",
};
// Un miembro de la comunidad no es un prospecto: no cuenta como «pidió info».
const estadoDe = (c: { sector: string; estado: string }) => (c.sector === "comunidad" && c.estado === "nuevo" ? "miembro" : c.estado);
const fecha = (s: string) => new Date(s.replace(" ", "T")).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// Quién entra decide qué ve: el admin todo; el moderador, spots, rutas y vistas (revisar, aprobar, alta, edición y ocultar).
export default function Backoffice() {
  const [yo, setYo] = useState<Yo | null | undefined>(undefined);
  useEffect(() => { cargarYo(true).then(setYo); }, []);
  if (yo === undefined) return <p className="sl-muted">Cargando…</p>;
  if (yo === null) return <Entrar />;
  return <Tablero yo={yo} salir={async () => { await post("salir.php", {}); setYo(null); }} />;
}

function ClientesBo() {
  const [datos, setDatos] = useState<{ admin: string; estados: string[]; clientes: Cliente[] } | null>(null);
  const cargar = async () => {
    const r = await api("clientes.php").catch(() => null);
    setDatos(r?.ok ? await r.json() : { admin: "", estados: [], clientes: [] });
  };
  useEffect(() => { cargar(); }, []);
  if (!datos) return <p className="sl-muted">Cargando…</p>;
  return <Clientes {...datos} recargar={cargar} />;
}

function Entrar() {
  const [correo, setCorreo] = useState("");
  const [listo, setListo] = useState(false);
  const vencido = typeof location !== "undefined" && location.search.includes("error=enlace");
  return (
    <div className="bo-login sl-card">
      <h1 className="sl-h2">Backoffice</h1>
      {listo ? (
        <p role="status">Si el correo tiene acceso, te llegó un enlace. Vence en 15 minutos.</p>
      ) : (
        <form onSubmit={async (e) => { e.preventDefault(); const r = await post("acceso.php", { correo }).catch(() => null); if (r?.ok) setListo(true); }}>
          {vencido && <p className="q-alert">El enlace venció o ya se usó.</p>}
          <label>Correo<input type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} /></label>
          <button className="sl-btn sl-btn-primary" type="submit">Enviarme el enlace</button>
        </form>
      )}
    </div>
  );
}

// El back en tres áreas, como se trabaja: atender clientes, cuidar el contenido del sitio y ver cómo va.
// «Hoy» va primero: junta lo pendiente de las tres. Cada pestaña lleva su contador de pendientes.
const PESTANAS = [
  { id: "hoy", nombre: "Hoy", mod: true, area: "" },
  { id: "clientes", nombre: "Clientes", mod: false, area: "clientes" }, { id: "reservas", nombre: "Reservas", mod: false, area: "clientes" },
  { id: "venta", nombre: "Fotos para vender", mod: false, area: "clientes" },
  { id: "experiencias", nombre: "Talleres", mod: true, area: "clientes" },
  { id: "spots", nombre: "Spots", mod: true, area: "contenido" }, { id: "completar", nombre: "Completar spots", mod: false, area: "contenido" },
  { id: "rutas", nombre: "Rutas", mod: true, area: "contenido" }, { id: "guias", nombre: "Guías", mod: false, area: "contenido" },
  { id: "portada", nombre: "Portada", mod: false, area: "contenido" }, { id: "calendario", nombre: "Calendario", mod: false, area: "contenido" },
  { id: "vistas", nombre: "Vistas", mod: true, area: "trafico" },
  { id: "material", nombre: "Material para pautar", mod: true, area: "trafico" },
  { id: "equipo", nombre: "Equipo y accesos", mod: true, area: "ajustes" },
  { id: "agente", nombre: "Revisor automático (IA)", mod: false, area: "ajustes" },
] as const;
type Vista = (typeof PESTANAS)[number]["id"];
const AREAS: { id: string; nombre: string; ayuda: string }[] = [
  { id: "clientes", nombre: "Atención", ayuda: "Clientes, reservas y lo que te piden" },
  { id: "trafico", nombre: "Tráfico", ayuda: "Qué se ve y qué jala" },
  { id: "contenido", nombre: "Contenido", ayuda: "Lo que se publica en el sitio" },
  { id: "ajustes", nombre: "Ajustes", ayuda: "" },
];

function Tablero({ yo, salir }: { yo: Yo; salir: () => void }) {
  const pestanas = PESTANAS.filter((p) => yo.rol === "admin" || p.mod);
  const [vista, setVistaE] = useState<Vista>(() => {
    const t = typeof location !== "undefined" ? new URLSearchParams(location.search).get("tab") : null;
    return (pestanas.find((p) => p.id === t)?.id ?? "hoy") as Vista;
  });
  const [resumen, setResumen] = useState<Resumen | null | undefined>(undefined);
  // «✦ Material» desde Vistas o Talleres abre la sección Material con ese contenido ya elegido.
  const [pieza, setPieza] = useState<Pieza | null>(null);
  // Los contadores se refrescan al cambiar de pestaña (lo que atendiste deja de contar).
  useEffect(() => { cargarResumen().then(setResumen); }, [vista]);
  const setVista = (v: Vista) => {
    setVistaE(v); const u = new URL(location.href); u.searchParams.set("tab", v); if (v !== "rutas") u.searchParams.delete("r"); history.replaceState(null, "", u);
    window.scrollTo({ top: 0 });
  };
  const pend = (id: string) => (resumen?.pendientes ?? []).filter((p) => p.tab === id).reduce((s, p) => s + p.cuantos, 0);
  const actual = PESTANAS.find((p) => p.id === vista)!;
  const area = AREAS.find((a) => a.id === actual.area);
  useEffect(() => { if (vista !== "hoy") document.title = `${actual.nombre} · Back office`; }, [vista, actual.nombre]);
  const nombre = yo.perfil?.nombre?.split(" ")[0] ?? "";

  return (
    <div className="bo bo-con-menu">
      <Avisos />
      <nav className="bo-menu" aria-label="Secciones del back office">
        <p className="bo-menu-marca">Hora Dorada<small>Back office</small></p>
        <button type="button" className={`bo-menu-hoy${vista === "hoy" ? " is-activo" : ""}`} aria-current={vista === "hoy" ? "page" : undefined} onClick={() => setVista("hoy")}>
          Hoy{resumen && resumen.pendientes.length > 0 && <span className="bo-menu-num">{resumen.pendientes.reduce((s, p) => s + p.cuantos, 0)}</span>}
        </button>
        {AREAS.map((a) => {
          const items = pestanas.filter((p) => p.area === a.id);
          if (!items.length) return null;
          return (
            <div key={a.id} className={`bo-menu-grupo bo-area-${a.id}${a.id === "ajustes" ? " is-ajustes" : ""}`}>
              {a.id !== "ajustes" && <p className="bo-menu-area"><i aria-hidden />{a.nombre}<small>{a.ayuda}</small></p>}
              {items.map((p) => (
                <button key={p.id} type="button" className={vista === p.id ? "is-activo" : ""} aria-current={vista === p.id ? "page" : undefined} onClick={() => setVista(p.id)}>
                  {p.nombre}{pend(p.id) > 0 && <span className="bo-menu-num">{pend(p.id)}</span>}
                </button>
              ))}
            </div>
          );
        })}
        <div className="bo-menu-pie">
          <a href="/fotografos/" target="_blank" rel="noopener">Ver sitio ↗</a>
          <span title={yo.correo}>{yo.correo}<small>{yo.dueno ? "dueño" : yo.rol}</small></span>
          <button type="button" onClick={salir}>Salir</button>
        </div>
      </nav>
      <main className="bo-principal">
        {vista !== "hoy" && (
          <header className="bo-principal-cabeza">
            <p className={`bo-migas bo-area-${area?.id ?? ""}`}>{area && area.id !== "ajustes" ? <><button type="button" onClick={() => setVista("hoy")}>Hoy</button> › {area.nombre}</> : <><button type="button" onClick={() => setVista("hoy")}>Hoy</button></>}</p>
            <h1>{actual.nombre}</h1>
          </header>
        )}
        {vista === "hoy" ? <HoyBo ir={(t) => setVista(t as Vista)} nombre={nombre} resumen={resumen} />
          : vista === "clientes" ? <ClientesBo /> : vista === "reservas" ? <ReservasBo /> : vista === "portada" ? <><DestacadoBo /><HeroBo /></> : vista === "guias" ? <GuiasBo /> : vista === "calendario" ? <CalendarioBo />
          : vista === "vistas" ? <VistasBo yo={yo} ir={(t) => setVista(t as Vista)} material={(x) => { setPieza(x); setVista("material"); }} />
          : vista === "material" ? <MaterialEstudio inline pieza={pieza} destacar={yo.rol === "admin" ? guardarDestacado : undefined} /> : vista === "completar" ? <CompletarBo /> : vista === "venta" ? <VentaBo /> : vista === "experiencias" ? <ExperienciasBo admin={yo.rol === "admin"} material={(x) => { setPieza(x); setVista("material"); }} /> : vista === "rutas" ? <RutasBo yo={yo} /> : vista === "equipo" ? <EquipoBo /> : vista === "agente" ? <AgenteBo /> : <SpotsBo yo={yo} />}
      </main>
    </div>
  );
}

function Clientes({ estados, clientes, recargar }: { estados: string[]; clientes: Cliente[]; recargar: () => void }) {
  const [estado, setEstado] = useState("");
  const [sector, setSector] = useState("");
  const [buscar, setBuscar] = useState("");
  const [abierto, setAbierto] = useState<number | null>(null);
  const conteo = (e: string) => clientes.filter((c) => estadoDe(c) === e && (!sector || c.sector === sector)).length;
  const lista = useMemo(() => clientes.filter((c) =>
    (!estado || estadoDe(c) === estado) && (!sector || c.sector === sector) &&
    (!buscar || `${c.nombre} ${c.correo} ${c.ciudad}`.toLowerCase().includes(buscar.toLowerCase()))), [clientes, estado, sector, buscar]);

  return (
    <div>
      <div className="bo-filtros">
        <button className={!estado ? "is-on" : ""} onClick={() => setEstado("")}>Todos <b>{clientes.filter((c) => !sector || c.sector === sector).length}</b></button>
        {estados.map((e) => <button key={e} className={estado === e ? "is-on" : ""} onClick={() => setEstado(e)}>{ETIQUETA[e] ?? e} <b>{conteo(e)}</b></button>)}
      </div>
      <div className="bo-filtros">
        <select value={sector} onChange={(e) => setSector(e.target.value)}>
          <option value="">Todos los sectores</option>
          {Object.entries(sectores).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input placeholder="Buscar nombre, correo o ciudad" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
      </div>
      <div className={`bo-cuerpo ${abierto ? "con-detalle" : ""}`}>
        <table className="bo-tabla">
          <thead><tr><th>Quién</th><th>Qué contrató</th><th>Dónde va</th><th>Ciudad</th><th>Último movimiento</th></tr></thead>
          <tbody>
            {lista.map((c) => (
              <tr key={c.id} className={abierto === c.id ? "is-on" : ""} onClick={() => setAbierto(c.id)}>
                <td><b>{c.nombre || "Sin nombre"}</b>{c.listo && !["publicado", "activo"].includes(c.estado) && <span className="bo-listo">pide publicar</span>}<small>{c.correo}</small></td>
                <td>{CONTRATO[c.sector] ?? sectores[c.sector] ?? c.sector}</td>
                <td><span className={`bo-estado bo-${c.sector === "comunidad" && c.estado === "nuevo" ? "activo" : c.estado}`}>{c.sector === "comunidad" && c.estado === "nuevo" ? "Miembro" : ETIQUETA[c.estado] ?? c.estado}</span></td>
                <td>{c.ciudad ?? "—"}</td>
                <td>{fecha(c.actualizado)}</td>
              </tr>
            ))}
            {lista.length === 0 && <tr><td colSpan={5} className="sl-muted">Sin resultados.</td></tr>}
          </tbody>
        </table>
        {abierto && <Ficha id={abierto} estados={estados} cerrar={() => setAbierto(null)} cambio={recargar} />}
      </div>
    </div>
  );
}

function Ficha({ id, estados, cerrar, cambio }: { id: number; estados: string[]; cerrar: () => void; cambio: () => void }) {
  const [d, setD] = useState<Detalle | null>(null);
  const [notas, setNotas] = useState("");
  const [avisar, setAvisar] = useState(true);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    setD(null); setMsg("");
    api(`cliente.php?id=${id}`).then((r) => r.json()).then((j: Detalle) => { setD(j); setNotas(j.cliente.notas ?? ""); });
  }, [id]);
  if (!d) return <aside className="bo-ficha sl-card">Cargando…</aside>;
  const c = d.cliente;
  const guardar = async (body: Record<string, unknown>, texto: string) => {
    const r = await post("cliente.php", { id, ...body });
    if (r.ok) { setD(await r.json()); setMsg(texto); cambio(); } else setMsg("No se pudo guardar.");
  };
  const wa = (c.whatsapp ?? "").replace(/\D/g, "");
  return (
    <aside className="bo-ficha sl-card">
      <button className="bo-cerrar" onClick={cerrar} aria-label="Cerrar">×</button>
      <p className="sl-label">{sectores[c.sector] ?? c.sector} · #{c.id}</p>
      <h2>{c.nombre || "Sin nombre"}</h2>
      <p className="bo-links">
        <a href={`mailto:${c.correo}`}>{c.correo}</a>
        {wa && <a href={`https://wa.me/52${wa.slice(-10)}`} target="_blank" rel="noopener">WhatsApp</a>}
        {c.slug && <a href={`/fotografos/perfil/?u=${c.slug}`} target="_blank">Ver página</a>}
      </p>

      <div className="bo-bloque">
        <label>Estado
          <select value={c.estado} onChange={(e) => guardar({ estado: e.target.value, avisar }, `Estado: ${e.target.value}`)}>
            {estados.map((e) => <option key={e}>{e}</option>)}
          </select>
        </label>
        {c.sector === "fotografos" && (
          <label className="bo-check"><input type="checkbox" checked={avisar} onChange={(e) => setAvisar(e.target.checked)} /> Avisarle por correo: invitación a su panel al pasar a «pago» y su enlace al pasar a «publicado»</label>
        )}
        {msg && <p className="sl-muted" role="status">{msg}</p>}
      </div>

      <div className="bo-bloque">
        <label>Notas internas<textarea rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} /></label>
        <button className="sl-btn sl-btn-ghost" onClick={() => guardar({ notas }, "Notas guardadas")}>Guardar notas</button>
      </div>

      <h3>Respuestas del cuestionario</h3>
      <dl className="bo-datos">
        {Object.entries(c.datos).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>

      {d.fotos.length > 0 && (<><h3>Fotos ({d.fotos.length})</h3><div className="bo-fotos">{d.fotos.map((f) => <img key={f.id} src={f.mini} alt="" />)}</div></>)}

      <h3>Historial</h3>
      <ol className="bo-eventos">
        {d.eventos.map((e, i) => <li key={i}><span>{fecha(e.creado)}</span> {e.tipo}{e.detalle ? `: ${e.detalle}` : ""}</li>)}
      </ol>
    </aside>
  );
}

type ReservaBo = { id: number; tipo: string; que: string; estado: string; nombre: string; correo: string; whatsapp: string | null; fecha: string; hora: string; horas: number; personas: number | null; sesion: string | null; mensaje: string | null; total: number | null; respuesta: string | null; creado: string };

// Todas las reservas. Las de locaciones se responden aquí (los dueños aún no tienen panel); las de sesión, normalmente el fotógrafo.
function ReservasBo() {
  const [d, setD] = useState<{ estados: string[]; reservas: ReservaBo[] } | null>(null);
  const [filtro, setFiltro] = useState("nueva");
  const [tipo, setTipo] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => { api("reservas.php").then((r) => r.json()).then(setD); }, []);
  if (!d) return <p className="sl-muted">Cargando…</p>;
  const responder = async (r: ReservaBo, estado: string) => {
    const mensaje = prompt(`Mensaje para ${r.nombre} (opcional; le llega por correo)`);
    if (mensaje === null) return;
    const res = await post("reservas.php", { id: r.id, estado, mensaje });
    if (res.ok) { setD(await res.json()); setMsg(`#${r.id}: ${estado}. Se le avisó por correo.`); } else setMsg("No se pudo guardar.");
  };
  const lista = d.reservas.filter((r) => (!filtro || r.estado === filtro) && (!tipo || r.tipo === tipo));
  return (
    <div>
      <div className="bo-filtros">
        <button className={!filtro ? "is-on" : ""} onClick={() => setFiltro("")}>Todas <b>{d.reservas.length}</b></button>
        {d.estados.map((e) => <button key={e} className={filtro === e ? "is-on" : ""} onClick={() => setFiltro(e)}>{e} <b>{d.reservas.filter((r) => r.estado === e).length}</b></button>)}
        <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Locaciones y sesiones</option>
          <option value="locacion">Locaciones</option>
          <option value="sesion">Sesiones</option>
        </select>
      </div>
      {msg && <p className="sl-muted" role="status">{msg}</p>}
      <table className="bo-tabla">
        <thead><tr><th>Fecha</th><th>Qué</th><th>Quién</th><th>Total</th><th>Estado</th><th></th></tr></thead>
        <tbody>
          {lista.map((r) => (
            <tr key={r.id}>
              <td><b>{new Date(`${r.fecha}T12:00:00`).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" })}</b><small>{r.hora} · {r.horas} h{r.personas ? ` · ${r.personas} pers.` : ""}</small></td>
              <td>{r.que}{r.sesion && <small>{r.sesion}</small>}</td>
              <td>{r.nombre}<small>{r.correo}{r.whatsapp ? ` · ${r.whatsapp}` : ""}</small>{r.mensaje && <small>“{r.mensaje}”</small>}</td>
              <td>{r.total ? `$${r.total.toLocaleString("es-MX")}` : "—"}</td>
              <td><span className={`bo-estado bo-r-${r.estado}`}>{r.estado}</span></td>
              <td className="bo-acciones">
                {r.estado === "nueva" && <><button className="sl-btn sl-btn-primary" onClick={() => responder(r, "confirmada")}>Confirmar</button><button className="sl-btn sl-btn-ghost" onClick={() => responder(r, "rechazada")}>Rechazar</button></>}
                {r.estado === "confirmada" && <button className="sl-btn sl-btn-ghost" onClick={() => confirm("¿Cancelar? Se le avisa por correo.") && responder(r, "cancelada")}>Cancelar</button>}
              </td>
            </tr>
          ))}
          {lista.length === 0 && <tr><td colSpan={6} className="sl-muted">Sin reservas aquí.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
