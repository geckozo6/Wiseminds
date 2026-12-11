"use client";
// Vistas de spots y rutas (públicos o no): qué jala, qué está escondido y qué conviene pautar.
// Aprobar rutas de la comunidad vive en Contenido › Rutas; aquí solo se mide.
import { useEffect, useMemo, useState } from "react";
import { cargarRutasCuradas, rutasSemilla, type RutaCurada } from "@/lib/rutasCuradas";

type V = { v7: number; v30: number; total: number };
type SpotV = V & { id: number; slug: string; nombre: string; estado: string; lugar: string; categoria: string; fotos: number };
type RutaV = V & { codigo: string; titulo: string; estado: string; descripcion: string; motivo: string; paradas: number; autor: string; correo: string; actualizado: string };
type Datos = { spots: SpotV[]; curadas: Record<string, V>; usuario: RutaV[] };
type Fila = V & { tipo: string; nombre: string; detalle: string; estado: string; href: string };

const api = (init?: RequestInit) => fetch("/api/admin/rutas.php", { credentials: "same-origin", ...init });
const CERO: V = { v7: 0, v30: 0, total: 0 };
const estadoRuta: Record<string, string> = { link: "Por link", solicitada: "Pide ser oficial", oficial: "Oficial" };

export default function VistasBo() {
  const [d, setD] = useState<Datos | null>(null);
  const [curadas, setCuradas] = useState<RutaCurada[]>(rutasSemilla);
  useEffect(() => { cargarRutasCuradas().then((x) => setCuradas(x.rutas)); }, []);
  const [tipo, setTipo] = useState("");
  const [orden, setOrden] = useState<keyof V>("v30");
  const [buscar, setBuscar] = useState("");
  const cargar = () => api().then((r) => r.json()).then((j) => setD(j.ok ? j : { spots: [], curadas: {}, usuario: [] })).catch(() => setD({ spots: [], curadas: {}, usuario: [] }));
  useEffect(() => { cargar(); }, []);

  const filas = useMemo<Fila[]>(() => {
    if (!d) return [];
    return [
      ...d.spots.map((s) => ({ ...s, tipo: "Spot", detalle: `${s.lugar}${s.fotos ? ` · ${s.fotos} fotos` : " · sin fotos"}`, href: s.estado === "publicado" ? `/fotografos/spots/${s.slug}/` : "" })),
      ...curadas.map((r) => ({ ...CERO, ...d.curadas[r.slug], tipo: "Ruta oficial", nombre: r.titulo, detalle: `${r.lugar} · ${r.paradas.length} paradas`, estado: r.estado ?? "publicada", href: `/fotografos/rutas/${r.slug}/` })),
      ...d.usuario.map((r) => ({ ...r, tipo: "Ruta comunidad", nombre: r.titulo, detalle: `${r.autor || r.correo} · ${r.paradas} paradas`, estado: estadoRuta[r.estado] ?? r.estado, href: `/fotografos/rutas/u/${r.codigo}/` })),
    ];
  }, [d, curadas]);
  if (!d) return <p className="sl-muted">Cargando…</p>;

  const t = buscar.trim().toLowerCase();
  const lista = filas.filter((f) => (!tipo || f.tipo === tipo) && (!t || `${f.nombre} ${f.detalle}`.toLowerCase().includes(t))).sort((a, b) => b[orden] - a[orden]).slice(0, t ? 300 : 50);
  const suma = (k: keyof V) => filas.filter((f) => !tipo || f.tipo === tipo).reduce((a, f) => a + f[k], 0);
  return (
    <div>
      <p className="sl-muted">Vistas de cada página: el tráfico de bots no cuenta, ni las visitas del admin ni de quien armó la ruta. Úsalo para ver qué jala, qué vale la pena pautar y qué spots necesitan fotos.</p>

      <h2 className="bo-subtitulo">Vistas</h2>
      <div className="bo-filtros">
        {["", "Spot", "Ruta oficial", "Ruta comunidad"].map((x) => <button key={x} className={tipo === x ? "is-on" : ""} onClick={() => setTipo(x)}>{x || "Todo"} <b>{filas.filter((f) => !x || f.tipo === x).length}</b></button>)}
        <input className="bo-buscar" value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar nombre o lugar" />
      </div>
      <p className="sl-muted">Total {tipo || "todo"}: <b>{suma("v7")}</b> en 7 días · <b>{suma("v30")}</b> en 30 días · <b>{suma("total")}</b> desde el inicio.</p>
      <table className="bo-tabla">
        <thead><tr><th>Página</th><th>Tipo</th><th>Estado</th>
          {(["v7", "v30", "total"] as const).map((k) => <th key={k}><button className={`bo-orden ${orden === k ? "is-on" : ""}`} onClick={() => setOrden(k)}>{k === "v7" ? "7 días" : k === "v30" ? "30 días" : "Total"}{orden === k ? " ↓" : ""}</button></th>)}
          <th></th></tr></thead>
        <tbody>
          {lista.map((f) => (
            <tr key={`${f.tipo}-${f.href || f.nombre}`}>
              <td><b>{f.nombre}</b><small>{f.detalle}</small></td>
              <td>{f.tipo}</td>
              <td><span className="bo-estado">{f.estado}</span></td>
              <td className="bo-num">{f.v7}</td><td className="bo-num">{f.v30}</td><td className="bo-num">{f.total}</td>
              <td className="bo-acciones">
                {f.href && <a href={f.href} target="_blank" rel="noopener">Ver ↗</a>}
              </td>
            </tr>
          ))}
          {!lista.length && <tr><td colSpan={7} className="sl-muted">Nada por aquí.</td></tr>}
          {!t && lista.length === 50 && <tr><td colSpan={7} className="sl-muted">Solo los 50 primeros. Busca por nombre para ver los demás.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
