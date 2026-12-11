"use client";
// Tráfico › Vistas: tablero para ver qué jala, qué sube, qué se comparte y qué conviene corregir o pautar.
// Desde cada contenido: verlo, editarlo o «Crear material» (piezas para pautar en cualquier plataforma, o destacarlo en la portada).
// Aprobar rutas de la comunidad vive en Contenido › Rutas; aquí solo se mide.
import { useEffect, useMemo, useState } from "react";
import { cargarRutasCuradas, rutasSemilla, type RutaCurada } from "@/lib/rutasCuradas";
import MaterialEstudio, { type Pieza } from "./MaterialEstudio";
import { EditorSpot } from "./SpotsBo";
import { guardarDestacado } from "./DestacadoBo";
import type { Yo } from "./SelectorAutor";

type V = { v7: number; p7: number; v30: number; total: number };
type SpotV = V & { id: number; slug: string; nombre: string; estado: string; lugar: string; categoria: string; fotos: number; foto: string };
type RutaV = V & { codigo: string; titulo: string; estado: string; descripcion: string; motivo: string; paradas: number; autor: string; correo: string; actualizado: string };
type Dia = { dia: string; spot: number; oficial: number; comunidad: number };
type Datos = { spots: SpotV[]; curadas: Record<string, V>; usuario: RutaV[]; serie: Dia[]; compartidos: Record<string, number> };
type Tipo = "spot" | "oficial" | "comunidad";
type Fila = V & { clave: string; tipo: Tipo; nombre: string; detalle: string; estado: string; publico: boolean; href: string; foto: string; fotos: number; comp: number; slug: string; entidad: string; categoria: string };

const api = (init?: RequestInit) => fetch("/api/admin/rutas.php", { credentials: "same-origin", ...init });
const CERO: V = { v7: 0, p7: 0, v30: 0, total: 0 };
const TIPOS: Record<Tipo, { texto: string; color: string }> = {
  spot: { texto: "Spots", color: "#2563eb" },
  oficial: { texto: "Rutas oficiales", color: "#e8a35c" },
  comunidad: { texto: "Rutas de la comunidad", color: "#7c3aed" },
};
const UNO: Record<Tipo, string> = { spot: "Spot", oficial: "Ruta oficial", comunidad: "Ruta de la comunidad" };
const estadoRuta: Record<string, string> = { link: "Por link", solicitada: "Pide ser oficial", oficial: "Oficial" };
const fmtDia = (d: string, largo = false) => new Date(`${d}T12:00:00`).toLocaleDateString("es-MX", largo ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" });

function Cambio({ ahora, antes }: { ahora: number; antes: number }) {
  if (!antes && !ahora) return <span className="bo-vt-cambio">sin datos</span>;
  if (!antes) return <span className="bo-vt-cambio is-sube">nuevo</span>;
  const d = Math.round(((ahora - antes) / antes) * 100);
  return <span className={`bo-vt-cambio ${d > 0 ? "is-sube" : d < 0 ? "is-baja" : ""}`}>{d > 0 ? "▲" : d < 0 ? "▼" : "="} {Math.abs(d)}% <em>vs. periodo anterior</em></span>;
}

export default function VistasBo({ yo, ir }: { yo: Yo; ir: (tab: string) => void }) {
  const [d, setD] = useState<Datos | null>(null);
  const [curadas, setCuradas] = useState<RutaCurada[]>(rutasSemilla);
  const [portadas, setPortadas] = useState<Record<string, { url: string }>>({});
  useEffect(() => { cargarRutasCuradas().then((x) => { setCuradas(x.rutas); setPortadas(x.portadas); }); }, []);
  const [tipos, setTipos] = useState<Tipo[]>([]);
  const [dias, setDias] = useState<7 | 30>(30);
  const [orden, setOrden] = useState<"periodo" | "sube" | "total" | "comp">("periodo");
  const [buscar, setBuscar] = useState("");
  // Filtros de la tabla «Todo el contenido» (independientes de los chips de tipo de arriba, que también aplican).
  const FILTROS0 = { pub: "", entidad: "", categoria: "", fotos: "", vistas: "", comp: "" };
  const [fil, setFil] = useState(FILTROS0);
  const [material, setMaterial] = useState<Pieza | null>(null);
  const [nuevo, setNuevo] = useState(false);
  const [spotAbierto, setSpotAbierto] = useState<string | null>(null);
  const [ver, setVer] = useState(25);
  const vacio: Datos = { spots: [], curadas: {}, usuario: [], serie: [], compartidos: {} };
  useEffect(() => { api().then((r) => r.json()).then((j) => setD(j.ok ? { ...vacio, ...j } : vacio)).catch(() => setD(vacio)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!spotAbierto) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setSpotAbierto(null); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [spotAbierto]);

  const filas = useMemo<Fila[]>(() => {
    if (!d) return [];
    const comp = (h: string) => d.compartidos[h] ?? 0;
    return [
      ...d.spots.map((s) => { const href = `/fotografos/spots/${s.slug}/`; return { ...s, entidad: (s.lugar.split(",").pop() ?? "").trim(), categoria: s.categoria || "", clave: `s${s.id}`, tipo: "spot" as Tipo, detalle: [s.lugar, s.fotos ? `${s.fotos} foto${s.fotos > 1 ? "s" : ""}` : "sin fotos"].filter(Boolean).join(" · "), publico: s.estado === "publicado", href, comp: comp(href) }; }),
      ...curadas.map((r) => { const href = `/fotografos/rutas/${r.slug}/`; return { ...CERO, ...d.curadas[r.slug], clave: `c${r.slug}`, slug: r.slug, entidad: (r.lugar.split(",").pop() ?? "").trim(), categoria: "", tipo: "oficial" as Tipo, nombre: r.titulo, detalle: `${r.lugar} · ${r.paradas.length} paradas`, estado: r.estado ?? "publicada", publico: (r.estado ?? "publicada") === "publicada", href, foto: portadas[r.slug]?.url ?? "", fotos: portadas[r.slug] ? 1 : 0, comp: comp(href) }; }),
      ...d.usuario.map((r) => { const href = `/fotografos/rutas/u/${r.codigo}/`; return { ...r, clave: `u${r.codigo}`, slug: r.codigo, entidad: "", categoria: "", tipo: "comunidad" as Tipo, nombre: r.titulo, detalle: `${r.autor || "Miembro"} · ${r.paradas} paradas`, estado: estadoRuta[r.estado] ?? r.estado, publico: true, href, foto: "", fotos: 1, comp: comp(href) }; }),
    ];
  }, [d, curadas, portadas]);
  if (!d) return <p className="sl-muted">Cargando…</p>;

  const activo = (t: Tipo) => !tipos.length || tipos.includes(t);
  const alternar = (t: Tipo) => setTipos((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]));
  const enTipo = filas.filter((f) => activo(f.tipo));
  const per = (f: V) => (dias === 7 ? f.v7 : f.v30);
  // Totales del periodo y del anterior, desde la serie diaria (60 días).
  const suma = (xs: Dia[]) => xs.reduce((a, x) => a + (activo("spot") ? x.spot : 0) + (activo("oficial") ? x.oficial : 0) + (activo("comunidad") ? x.comunidad : 0), 0);
  const serie = d.serie.slice(-dias), previa = d.serie.slice(-2 * dias, -dias);
  const total = suma(serie), antes = suma(previa);
  const conVistas = enTipo.filter((f) => per(f) > 0).length;
  const compartidas = enTipo.reduce((a, f) => a + f.comp, 0);
  const max = Math.max(1, ...serie.map((x) => (activo("spot") ? x.spot : 0) + (activo("oficial") ? x.oficial : 0) + (activo("comunidad") ? x.comunidad : 0)));
  const mejorDia = serie.reduce((m, x) => { const n = suma([x]); return n > m.n ? { dia: x.dia, n } : m; }, { dia: "", n: 0 });

  const top = [...enTipo].filter((f) => per(f) > 0).sort((a, b) => per(b) - per(a)).slice(0, 6);
  const sube = [...enTipo].map((f) => ({ f, delta: f.v7 - f.p7 })).filter((x) => x.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 5);
  const sinFoto = enTipo.filter((f) => f.tipo === "spot" && f.publico && f.fotos === 0 && per(f) > 0).sort((a, b) => per(b) - per(a));
  const ocultos = enTipo.filter((f) => !f.publico && per(f) > 0);

  const t = buscar.trim().toLowerCase();
  const clave = (f: Fila) => (orden === "periodo" ? per(f) : orden === "sube" ? f.v7 - f.p7 : orden === "total" ? f.total : f.comp);
  const pasa = (f: Fila) =>
    (!t || `${f.nombre} ${f.detalle}`.toLowerCase().includes(t)) &&
    (!fil.pub || (fil.pub === "si") === f.publico) &&
    (!fil.entidad || f.entidad === fil.entidad) &&
    (!fil.categoria || f.categoria === fil.categoria) &&
    (!fil.fotos || (fil.fotos === "con" ? f.fotos > 0 : f.fotos === 0)) &&
    (!fil.vistas || (fil.vistas === "con" ? per(f) > 0 : fil.vistas === "sin" ? per(f) === 0 : fil.vistas === "nunca" ? f.total === 0 : fil.vistas === "sube" ? f.v7 > f.p7 : f.v7 < f.p7)) &&
    (!fil.comp || (fil.comp === "si" ? f.comp > 0 : f.comp === 0));
  const lista = enTipo.filter(pasa).sort((a, b) => clave(b) - clave(a) || b.total - a.total);
  const opciones = (k: "entidad" | "categoria") => [...new Set(enTipo.map((f) => f[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  const nFil = Object.values(fil).filter(Boolean).length + (t ? 1 : 0);
  const setF = (k: keyof typeof FILTROS0) => (e: React.ChangeEvent<HTMLSelectElement>) => { setFil((x) => ({ ...x, [k]: e.target.value })); setVer(25); };

  const pieza = (f: Fila): Pieza => ({
    tipo: f.tipo === "spot" ? "Spot para fotos" : "Ruta fotográfica", titulo: f.nombre,
    sub: f.tipo === "spot" ? f.detalle.split(" · ")[0] : f.detalle.replace(/^[^·]*· /, f.tipo === "oficial" ? `${f.detalle.split(" · ")[0]} · ` : ""),
    foto: f.foto || undefined, href: f.href, boton: f.tipo === "spot" ? "Ver el spot" : "Ver la ruta",
    ref: { tipo: f.tipo === "spot" ? "spot" : f.tipo === "oficial" ? "ruta" : "ruta-u", id: f.tipo === "spot" ? f.slug : f.slug },
  });
  const editar = (f: Fila) => (f.tipo === "spot" ? setSpotAbierto(f.slug) : ir("rutas"));
  const Mini = ({ f }: { f: Fila }) => (f.foto ? <img src={f.foto} alt="" /> : <span className="bo-vt-sinfoto" style={{ background: TIPOS[f.tipo].color }} />);

  return (
    <div className="bo-vt">
      <div className="bo-vt-barra">
        <div className="bo-vt-tipos" role="group" aria-label="Tipo de contenido">
          {(Object.keys(TIPOS) as Tipo[]).map((k) => (
            <button key={k} aria-pressed={tipos.includes(k)} onClick={() => alternar(k)} style={{ "--c": TIPOS[k].color } as React.CSSProperties}>
              <i />{TIPOS[k].texto} <b>{filas.filter((f) => f.tipo === k).length}</b>
            </button>
          ))}
          {tipos.length > 0 && <button className="bo-vt-limpiar" onClick={() => setTipos([])}>Ver todo</button>}
        </div>
        <div className="bo-vt-dias" role="group" aria-label="Periodo">
          {([7, 30] as const).map((n) => <button key={n} aria-pressed={dias === n} onClick={() => setDias(n)}>{n} días</button>)}
        </div>
        <button className="sl-btn sl-btn-primary bo-vt-crear" onClick={() => { setMaterial(null); setNuevo(true); }}>✦ Crear material</button>
      </div>

      <div className="bo-vt-kpis">
        <div><small>Vistas</small><b>{total.toLocaleString("es-MX")}</b><Cambio ahora={total} antes={antes} /></div>
        <div><small>Promedio por día</small><b>{(total / dias).toFixed(total / dias < 10 ? 1 : 0)}</b><span className="bo-vt-cambio">{mejorDia.n ? `mejor día: ${fmtDia(mejorDia.dia, true)} (${mejorDia.n})` : "—"}</span></div>
        <div><small>Contenidos con vistas</small><b>{conVistas}<em> de {enTipo.length}</em></b><span className="bo-vt-cambio">{enTipo.length ? Math.round((conVistas / enTipo.length) * 100) : 0}% recibe tráfico</span></div>
        <div><small>Veces compartido</small><b>{compartidas}</b><span className="bo-vt-cambio">últimos 30 días · botón Compartir</span></div>
      </div>

      <section className="bo-vt-panel">
        <header><h3>Vistas por día</h3>
          <span className="bo-vt-leyenda">{(Object.keys(TIPOS) as Tipo[]).filter(activo).map((k) => <span key={k}><i style={{ background: TIPOS[k].color }} />{TIPOS[k].texto}</span>)}</span></header>
        <div className={`bo-vt-graf${dias === 7 ? " is-7" : ""}`}>
          {serie.map((x) => {
            const partes = (Object.keys(TIPOS) as Tipo[]).filter(activo).map((k) => ({ k, n: x[k] }));
            const n = partes.reduce((a, p) => a + p.n, 0);
            return (
              <div key={x.dia} title={`${fmtDia(x.dia, true)}: ${n} vistas`}>
                <span className="bo-vt-barra-n">{n || ""}</span>
                <span className="bo-vt-pila" style={{ height: `${(n / max) * 100}%` }}>
                  {partes.filter((p) => p.n).map((p) => <i key={p.k} style={{ flexGrow: p.n, background: TIPOS[p.k].color }} />)}
                </span>
                <small>{fmtDia(x.dia).replace(".", "")}</small>
              </div>
            );
          })}
        </div>
        {total < 30 && <p className="bo-vt-nota">Aún hay poco tráfico ({total} vistas en {dias} días): toma los porcentajes con calma, un par de visitas los mueve mucho.</p>}
      </section>

      <div className="bo-vt-dos">
        <section className="bo-vt-panel">
          <header><h3>Lo más visto</h3><small>{dias} días</small></header>
          {top.length ? (
            <ol className="bo-vt-top">
              {top.map((f, i) => (
                <li key={f.clave}>
                  <span className="bo-vt-pos">{i + 1}</span>
                  <Mini f={f} />
                  <div><b>{f.nombre}</b><small>{UNO[f.tipo]} · {f.detalle}</small>
                    <span className="bo-vt-medidor"><i style={{ width: `${(per(f) / per(top[0])) * 100}%`, background: TIPOS[f.tipo].color }} /></span></div>
                  <strong>{per(f)}</strong>
                  <button className="bo-vt-crear" onClick={() => setMaterial(pieza(f))} title="Crear material para compartir o pautar">✦ Material</button>
                </li>
              ))}
            </ol>
          ) : <p className="sl-muted">Sin vistas en este periodo.</p>}
        </section>
        <section className="bo-vt-panel">
          <header><h3>Subiendo</h3><small>esta semana vs. la anterior</small></header>
          {sube.length ? (
            <ul className="bo-vt-sube">
              {sube.map(({ f, delta }) => (
                <li key={f.clave}><Mini f={f} /><div><b>{f.nombre}</b><small>{f.p7} → {f.v7} vistas</small></div><strong className="is-sube">+{delta}</strong></li>
              ))}
            </ul>
          ) : <p className="sl-muted">Nada subió contra la semana pasada.</p>}
          <header className="bo-vt-sep"><h3>Para corregir</h3></header>
          <ul className="bo-vt-alertas">
            <li><b>{sinFoto.length}</b> spots con vistas y sin foto{sinFoto[0] && <> · el que más: <button className="bo-link" onClick={() => setSpotAbierto(sinFoto[0].slug)}>{sinFoto[0].nombre}</button></>}
              {sinFoto.length > 0 && <button className="bo-vt-ir" onClick={() => ir("completar")}>Completar →</button>}</li>
            <li><b>{ocultos.length}</b> contenidos sin publicar que reciben visitas{ocultos[0] && <> · <button className="bo-link" onClick={() => editar(ocultos[0])}>{ocultos[0].nombre}</button></>}</li>
            <li><b>{enTipo.filter((f) => f.publico && f.total === 0).length}</b> publicados que nunca han tenido una vista</li>
          </ul>
        </section>
      </div>

      <section className="bo-vt-panel">
        <header><h3>Todo el contenido</h3>
          <input className="bo-buscar" value={buscar} onChange={(e) => { setBuscar(e.target.value); setVer(25); }} placeholder="Buscar nombre o lugar" />
          <select value={orden} onChange={(e) => setOrden(e.target.value as typeof orden)} aria-label="Ordenar">
            <option value="periodo">Más vistas ({dias} días)</option><option value="sube">Lo que más sube</option><option value="comp">Más compartido</option><option value="total">Más vistas (siempre)</option>
          </select></header>
        <div className="bo-vt-filtros">
          <select className={fil.pub ? "is-on" : ""} value={fil.pub} onChange={setF("pub")} aria-label="Estado"><option value="">Publicado o no</option><option value="si">Publicado</option><option value="no">Sin publicar / oculto</option></select>
          <select className={fil.entidad ? "is-on" : ""} value={fil.entidad} onChange={setF("entidad")} aria-label="Estado de la república"><option value="">Todo México</option>{opciones("entidad").map((x) => <option key={x}>{x}</option>)}</select>
          {opciones("categoria").length > 0 && <select className={fil.categoria ? "is-on" : ""} value={fil.categoria} onChange={setF("categoria")} aria-label="Categoría"><option value="">Toda categoría</option>{opciones("categoria").map((x) => <option key={x}>{x}</option>)}</select>}
          <select className={fil.fotos ? "is-on" : ""} value={fil.fotos} onChange={setF("fotos")} aria-label="Fotos"><option value="">Con o sin foto</option><option value="con">Con foto</option><option value="sin">Sin foto</option></select>
          <select className={fil.vistas ? "is-on" : ""} value={fil.vistas} onChange={setF("vistas")} aria-label="Vistas"><option value="">Cualquier tráfico</option><option value="con">Con vistas ({dias} días)</option><option value="sin">Sin vistas ({dias} días)</option><option value="nunca">Nunca visto</option><option value="sube">Subiendo esta semana</option><option value="baja">Bajando esta semana</option></select>
          <select className={fil.comp ? "is-on" : ""} value={fil.comp} onChange={setF("comp")} aria-label="Compartido"><option value="">Compartido o no</option><option value="si">Compartido</option><option value="no">Nunca compartido</option></select>
          <span className="bo-vt-cuenta">{lista.length} de {enTipo.length}</span>
          {nFil > 0 && <button className="bo-link" onClick={() => { setFil(FILTROS0); setBuscar(""); setVer(25); }}>Quitar filtros</button>}
        </div>
        <table className="bo-tabla bo-vt-tabla">
          <thead><tr><th>Contenido</th><th>Estado</th><th className="bo-num">{dias} días</th><th className="bo-num">Cambio</th><th className="bo-num">Total</th><th className="bo-num">Compartido</th><th></th></tr></thead>
          <tbody>
            {lista.slice(0, ver).map((f) => (
              <tr key={f.clave}>
                <td><div className="bo-vt-celda"><Mini f={f} /><div><b>{f.nombre}</b><small><i className="bo-vt-punto" style={{ background: TIPOS[f.tipo].color }} />{f.detalle}</small></div></div></td>
                <td><span className={`bo-estado${f.publico ? "" : " is-apagado"}`}>{f.estado}</span></td>
                <td className="bo-num"><b>{per(f)}</b></td>
                <td className="bo-num">{f.v7 - f.p7 > 0 ? <span className="is-sube">+{f.v7 - f.p7}</span> : f.v7 - f.p7 < 0 ? <span className="is-baja">{f.v7 - f.p7}</span> : "—"}</td>
                <td className="bo-num">{f.total}</td>
                <td className="bo-num">{f.comp || "—"}</td>
                <td className="bo-acciones">
                  {f.publico && <a href={f.href} target="_blank" rel="noopener">Ver ↗</a>}
                  <button className="bo-link" onClick={() => editar(f)}>Editar</button>
                  <button className="bo-vt-crear" onClick={() => setMaterial(pieza(f))}>✦ Material</button>
                </td>
              </tr>
            ))}
            {!lista.length && <tr><td colSpan={7} className="sl-muted">Nada por aquí.</td></tr>}
          </tbody>
        </table>
        {lista.length > ver && <button className="sl-btn sl-btn-ghost bo-vt-mas" onClick={() => setVer((v) => v + 50)}>Ver {Math.min(50, lista.length - ver)} más (de {lista.length})</button>}
      </section>

      {(material || nuevo) && <MaterialEstudio pieza={material} cerrar={() => { setMaterial(null); setNuevo(false); }} destacar={yo.rol === "admin" ? guardarDestacado : undefined} />}
      {spotAbierto && (
        <div className="bo-modal" onClick={(e) => e.target === e.currentTarget && setSpotAbierto(null)}>
          <div className="bo-modal-caja" role="dialog" aria-label="Editar spot">
            <div className="bo-modal-cab"><h2>Editar spot</h2><button type="button" className="bo-modal-x" onClick={() => setSpotAbierto(null)} aria-label="Cerrar">×</button></div>
            <EditorSpot slug={spotAbierto} yo={yo} />
          </div>
        </div>
      )}
    </div>
  );
}
