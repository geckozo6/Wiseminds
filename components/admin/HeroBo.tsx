"use client";

import { useEffect, useState } from "react";
import { ganchos } from "@/lib/ganchos";
import ZonaArchivos from "@/components/fx/ZonaArchivos";

type Foto = { id: number; url: string; lugar: string; hora: string; alt: string; enfoque: string; gancho: string; activa: boolean };
const api = (init?: RequestInit) => fetch("/api/admin/hero.php", { credentials: "same-origin", ...init });
const errores: Record<string, string> = { chica: "La foto es muy chica: súbela de al menos 1,200 px de ancho (ideal 2,400 o más).", tipo: "Usa JPG, PNG o WebP.", ultima: "Debe quedar al menos una foto activa." };
const pos = (e: string) => { const [x, y] = e.split(","); return `${x}% ${y}%`; };

// Fotos del hero de la portada de Hora Dorada: rotan con fundido en el orden de esta lista.
export default function HeroBo() {
  const [fotos, setFotos] = useState<Foto[] | null>(null);
  const [nueva, setNueva] = useState({ lugar: "", hora: "", alt: "" });
  const [msg, setMsg] = useState("");
  const tomar = async (r: Response | null) => {
    const j = r ? await r.json().catch(() => null) : null;
    if (j?.ok) { setFotos(j.fotos); return true; }
    setMsg(errores[j?.error] ?? "No se pudo."); return false;
  };
  useEffect(() => { api().then(tomar).catch(() => setFotos([])); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const post = (b: unknown) => api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).catch(() => null).then(tomar);
  const subir = async (a: File[]) => {
    if (!a[0]) return;
    setMsg("Subiendo…");
    const f = new FormData();
    f.append("accion", "subir"); f.append("foto", a[0]); Object.entries(nueva).forEach(([k, v]) => f.append(k, v));
    if (await tomar(await api({ method: "POST", body: f }).catch(() => null))) { setNueva({ lugar: "", hora: "", alt: "" }); setMsg("Lista: ya rota en la portada."); }
  };
  const mover = (i: number, a: number) => {
    if (!fotos || a < 0 || a >= fotos.length) return;
    const l = [...fotos]; const [x] = l.splice(i, 1); l.splice(a, 0, x); setFotos(l);
    post({ accion: "ordenar", ids: l.map((f) => f.id) });
  };
  if (!fotos) return <p className="sl-muted">Cargando…</p>;

  return (
    <div className="bo-hero">
      <p className="sl-muted">Las fotos activas rotan en el hero de <a href="/fotografos/" target="_blank" rel="noopener">/fotografos/</a> cada 7 segundos, en este orden. Haz clic sobre la foto para marcar el punto que no se debe cortar (en celular se ve más angosta).</p>
      {fotos.map((f, i) => <Fila key={f.id} f={f} i={i} total={fotos.length} mover={mover} post={post} />)}
      <div className="bo-hero-nueva">
        <h3 className="bo-sub">Agregar una foto</h3>
        <div className="bo-hero-campos">
          <label>Lugar<input value={nueva.lugar} maxLength={120} placeholder="Peña de Bernal, Querétaro" onChange={(e) => setNueva({ ...nueva, lugar: e.target.value })} /></label>
          <label>Hora (opcional)<input value={nueva.hora} maxLength={40} placeholder="7:12 p. m." onChange={(e) => setNueva({ ...nueva, hora: e.target.value })} /></label>
          <label>Qué se ve (para lectores de pantalla)<input value={nueva.alt} maxLength={200} onChange={(e) => setNueva({ ...nueva, alt: e.target.value })} /></label>
        </div>
        <ZonaArchivos accept="image/jpeg,image/png,image/webp" compacta titulo="Arrastra la foto o haz clic" ayuda="Horizontal, de 2,400 px de ancho o más para que se vea nítida en pantallas grandes." onArchivos={subir} />
      </div>
      {msg && <p role="status" className="sl-muted">{msg}</p>}
    </div>
  );
}

function Fila({ f, i, total, mover, post }: { f: Foto; i: number; total: number; mover: (i: number, a: number) => void; post: (b: unknown) => Promise<boolean> }) {
  const [e, setE] = useState(f);
  useEffect(() => setE(f), [f]);
  const cambio = JSON.stringify(e) !== JSON.stringify(f);
  const enfocar = (ev: React.MouseEvent<HTMLDivElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    setE({ ...e, enfoque: `${Math.round(((ev.clientX - r.left) / r.width) * 100)},${Math.round(((ev.clientY - r.top) / r.height) * 100)}` });
  };
  return (
    <div className={`bo-hero-fila${e.activa ? "" : " is-off"}`}>
      <div className="bo-hero-vistas">
        <div className="bo-hero-foto" onClick={enfocar} title="Clic para marcar el punto importante">
          <img src={e.url} alt="" />
          <i style={{ left: `${e.enfoque.split(",")[0]}%`, top: `${e.enfoque.split(",")[1]}%` }} />
        </div>
        <div className="bo-hero-cel" aria-label="Cómo se ve en celular"><img src={e.url} alt="" style={{ objectPosition: pos(e.enfoque) }} /></div>
      </div>
      <div className="bo-hero-campos">
        <label>Lugar<input value={e.lugar} maxLength={120} onChange={(x) => setE({ ...e, lugar: x.target.value })} /></label>
        <label>Hora<input value={e.hora} maxLength={40} onChange={(x) => setE({ ...e, hora: x.target.value })} /></label>
        <label>Gancho (cambia la palabra del título y la liga de abajo)
          <select value={e.gancho} onChange={(x) => setE({ ...e, gancho: x.target.value })}>
            {Object.entries(ganchos).map(([k, g]) => <option key={k} value={k}>Falta {g.palabra}. → {g.liga}</option>)}
          </select>
        </label>
        <label>Qué se ve<input value={e.alt} maxLength={200} onChange={(x) => setE({ ...e, alt: x.target.value })} /></label>
        <label className="bo-check"><input type="checkbox" checked={e.activa} onChange={(x) => setE({ ...e, activa: x.target.checked })} /> Activa</label>
        <div className="bo-hero-botones">
          <button className="sl-btn sl-btn-ghost" onClick={() => mover(i, i - 1)} disabled={i === 0} aria-label="Subir">↑</button>
          <button className="sl-btn sl-btn-ghost" onClick={() => mover(i, i + 1)} disabled={i === total - 1} aria-label="Bajar">↓</button>
          <button className="sl-btn sl-btn-primary" disabled={!cambio} onClick={() => post({ accion: "editar", ...e })}>Guardar</button>
          <button className="sl-btn sl-btn-ghost" onClick={() => confirm("¿Quitar esta foto del hero?") && post({ accion: "borrar", id: f.id })}>Borrar</button>
        </div>
      </div>
    </div>
  );
}
