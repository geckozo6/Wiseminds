"use client";
// Contenido › Portada › Destacado: el único contenido grande de la portada. Se elige un spot o una ruta (buscándolo) o se arma
// una tarjeta libre (perfil, locación, experiencia, curso, promo o una liga de fuera). El material para pautar vive en su propia sección.
import { useEffect, useState } from "react";
import type { Pieza } from "./MaterialEstudio";
import { reducir } from "@/components/fx/reducir";

type D = { etiqueta: string; titulo: string; sub: string; texto: string; foto: string; enfoque: string; href: string; boton: string; ref: { tipo: string; id: string }; activo: boolean; actualizado: string };
type Res = { etiqueta: string; titulo: string; sub: string; foto: string; href: string; boton: string; ref_tipo: string; ref_id: string };
const api = (init?: RequestInit, q = "") => fetch(`/api/admin/destacado.php${q}`, { credentials: "same-origin", ...init });
const post = (b: object) => api({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then((r) => r.json()).catch(() => null);
const ERR: Record<string, string> = { titulo: "Falta el título.", href: "La liga debe empezar con / (una página del sitio) o con https://", chica: "La foto es chica: súbela de al menos 1,000 px de ancho.", tipo: "Usa JPG, PNG o WebP." };
const VACIO: D = { etiqueta: "", titulo: "", sub: "", texto: "", foto: "", enfoque: "50,50", href: "", boton: "", ref: { tipo: "", id: "" }, activo: false, actualizado: "" };

// Lo usa Vistas (Crear material › Destacar en portada): guarda la pieza como destacado y lo enciende.
export async function guardarDestacado(p: Pieza): Promise<boolean> {
  const j = await post({ accion: "guardar", activar: 1, etiqueta: p.tipo, titulo: p.titulo, sub: p.sub ?? "", texto: "", href: p.href, boton: p.boton ?? "", foto: p.foto ? p.foto.replace("t=1&", "") : "-", ref_tipo: p.ref?.tipo ?? "", ref_id: p.ref?.id ?? "" });
  return !!j?.ok;
}

export default function DestacadoBo() {
  const [d, setD] = useState<D | null>(null);
  const [f, setF] = useState<D>(VACIO);
  const [buscar, setBuscar] = useState("");
  const [res, setRes] = useState<Res[]>([]);
  const [msg, setMsg] = useState("");
  const [arrastre, setArrastre] = useState(false);
  const tomar = (j: { ok?: boolean; destacado?: D | null; error?: string } | null, ok = "") => {
    if (!j?.ok) { setMsg(ERR[j?.error ?? ""] ?? "No se pudo."); return false; }
    const x = j.destacado ?? VACIO; setD(x); setF(x); setMsg(ok); return true;
  };
  useEffect(() => { api().then((r) => r.json()).then((j) => tomar(j)).catch(() => setD(VACIO)); }, []);
  useEffect(() => {
    if (buscar.trim().length < 2) { setRes([]); return; }
    const h = setTimeout(() => api(undefined, `?buscar=${encodeURIComponent(buscar.trim())}`).then((r) => r.json()).then((j) => setRes(j.resultados ?? [])).catch(() => {}), 250);
    return () => clearTimeout(h);
  }, [buscar]);
  if (!d) return <p className="sl-muted">Cargando…</p>;

  const set = (k: keyof D) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const guardar = (extra: object = {}) => post({ accion: "guardar", ...f, foto: f.foto, ref_tipo: f.ref.tipo, ref_id: f.ref.id, ...extra }).then((j) => tomar(j, "Guardado ✓"));
  const elegir = (r: Res) => { setF((x) => ({ ...x, etiqueta: r.etiqueta, titulo: r.titulo, sub: r.sub, href: r.href, boton: r.boton, foto: r.foto, enfoque: "50,50", ref: { tipo: r.ref_tipo, id: r.ref_id } })); setBuscar(""); setRes([]); setMsg("Revísalo y dale Guardar."); };
  const libre = () => { setF({ ...VACIO, activo: d.activo, etiqueta: "Taller", boton: "Quiero ir" }); setMsg("Tarjeta libre: llena los datos y sube una foto."); };
  const subir = async (a?: File) => {
    if (!a) return;
    if (f.titulo.length < 2) { setMsg("Ponle título primero: con eso guardamos la foto."); return; }
    setMsg("Subiendo…");
    if (!(await guardar())) return;
    const fd = new FormData(); fd.append("accion", "foto"); fd.append("foto", await reducir(a, 2400).catch(() => a), "foto.jpg");
    tomar(await api({ method: "POST", body: fd }).then((r) => r.json()).catch(() => null), "Foto lista ✓");
  };
  const cambios = JSON.stringify(f) !== JSON.stringify(d);
  // Lo mismo que valida el servidor, dicho antes de guardar.
  const ligaMal = f.href.trim() !== "" && !/^(\/[^\s]*|https:\/\/[^\s]+)$/.test(f.href.trim());
  const falta = !f.titulo.trim() ? "Ponle título." : ligaMal ? "La liga debe empezar con / (una página del sitio) o con https://" : "";
  const [ex, ey] = (f.enfoque || "50,50").split(",");

  return (
    <section className="bo-dest">
      <header className="bo-dest-cab">
        <div><h2 className="bo-subtitulo">Destacado</h2>
          <p className="sl-muted">Un solo contenido grande en la portada, debajo de «Qué es». Puede ser un spot, una ruta o una tarjeta libre (perfil, locación, taller, promo o liga de fuera).</p></div>
        <span className={`bo-dest-estado${d.activo ? " is-on" : ""}`}>{d.activo ? "● Se ve en la portada" : "○ No se ve en la portada"}</span>
      </header>

      <div className="bo-dest-grid">
        <div className="bo-dest-form sl-card">
          <div className="bo-dest-elegir">
            <input className="bo-buscar" value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar un spot, ruta o experiencia" />
            <button className="sl-btn sl-btn-ghost" onClick={libre}>Tarjeta libre</button>
            {res.length > 0 && (
              <ul className="bo-dest-res">
                {res.map((r) => <li key={r.href}><button onClick={() => elegir(r)}>{r.foto ? <img src={r.foto} alt="" /> : <i />}<span><b>{r.titulo}</b><small>{r.etiqueta} · {r.sub}</small></span></button></li>)}
              </ul>
            )}
          </div>
          <div className="bo-dos">
            <label>Etiqueta<input value={f.etiqueta} maxLength={40} onChange={set("etiqueta")} placeholder="Spot, Ruta, Taller…" /></label>
            <label>Texto del botón<input value={f.boton} maxLength={30} onChange={set("boton")} placeholder="Ver más" /></label>
          </div>
          <label>Título<input value={f.titulo} maxLength={120} onChange={set("titulo")} /></label>
          <label>Detalle (lugar, fecha, precio)<input value={f.sub} maxLength={120} onChange={set("sub")} /></label>
          <label>Descripción corta (opcional)<textarea rows={3} value={f.texto} maxLength={400} onChange={set("texto")} /></label>
          <label>Liga<input value={f.href} maxLength={300} onChange={set("href")} placeholder="/fotografos/… o https://…" className={ligaMal ? "is-mal" : ""} />
            {ligaMal && <small className="bo-dest-mal">Debe empezar con / (una página del sitio) o con https://</small>}</label>
          {f.ref.tipo && <p className="bo-dest-ref">Ligado a: {f.ref.tipo} · {f.ref.id} <button className="bo-link" onClick={() => setF((x) => ({ ...x, ref: { tipo: "", id: "" } }))}>soltar</button></p>}
          {/* Un solo paso: «Publicar en portada» guarda y lo prende. Guardar a secas deja el borrador sin mostrarlo. */}
          <div className="bo-acciones">
            {d.activo ? <>
              <button className="sl-btn sl-btn-primary" disabled={!cambios || !!falta} onClick={() => guardar()}>Guardar cambios</button>
              <button className="sl-btn sl-btn-ghost" onClick={() => post({ accion: "activar", activo: 0 }).then((j) => tomar(j, "Ya no se ve en la portada (queda guardado)."))}>Quitar de la portada</button>
            </> : <>
              <button className="sl-btn sl-btn-primary" disabled={!!falta} onClick={() => guardar({ activar: 1 }).then((ok) => ok && setMsg("Publicado: ya se ve en la portada ✓"))}>Publicar en portada</button>
              <button className="sl-btn sl-btn-ghost" disabled={!cambios || !!falta} onClick={() => guardar()}>Guardar sin publicar</button>
            </>}
            {d.titulo && <button className="bo-link bo-dest-borrar" onClick={() => confirm("¿Borrar esta tarjeta? Se quita de la portada y se vacía.") && post({ accion: "quitar" }).then((j) => tomar(j, "Borrada"))}>Borrar tarjeta</button>}
          </div>
          {falta && f.titulo && <p className="bo-dest-mal">{falta}</p>}
          {msg && <p className="bo-dest-msg" role="status">{msg}</p>}
        </div>

        <div className="bo-dest-vista">
          <small>Así se verá en la portada · arrastra una foto encima para cambiarla · haz clic en la foto para marcar lo que no se debe cortar</small>
          <div className="bo-dest-banner">
            <label className={`bo-dest-foto${arrastre ? " is-arrastre" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setArrastre(true); }} onDragLeave={() => setArrastre(false)}
              onDrop={(e) => { e.preventDefault(); setArrastre(false); const a = [...e.dataTransfer.files].find((x) => x.type.startsWith("image/")); if (a) subir(a); else setMsg("Suelta una imagen (JPG, PNG o WebP)."); }}
              onClick={(e) => {
              if (!f.foto || (e.target as HTMLElement).tagName !== "IMG") return;
              e.preventDefault();
              const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
              setF((x) => ({ ...x, enfoque: `${Math.round(((e.clientX - r.left) / r.width) * 100)},${Math.round(((e.clientY - r.top) / r.height) * 100)}` }));
            }}>
              {f.foto ? <><img src={f.foto} alt="" style={{ objectPosition: `${ex}% ${ey}%` }} /><i className="bo-dest-punto" style={{ left: `${ex}%`, top: `${ey}%` }} /></> : <span>Arrastra aquí una foto<small>o usa «Subir foto» · mínimo 1,000 px de ancho</small></span>}
              {arrastre && <span className="bo-dest-suelta">Suelta la foto aquí</span>}
              <em onClick={(e) => e.stopPropagation()}>{f.foto ? "Cambiar foto" : "Subir foto"}<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { subir(e.target.files?.[0]); e.target.value = ""; }} /></em>
            </label>
            <div className="bo-dest-txt">
              {f.etiqueta && <span className="bo-dest-et">★ {f.etiqueta}</span>}
              <b>{f.titulo || "Título"}</b>
              {f.sub && <span className="bo-dest-sub">{f.sub}</span>}
              {f.texto && <p>{f.texto}</p>}
              {f.href && <span className="bo-dest-btn">{f.boton || "Ver más"} →</span>}
            </div>
          </div>
          {d.activo && <a href="/fotografos/#comunidad" target="_blank" rel="noopener" className="bo-link">Ver en la portada ↗</a>}
        </div>
      </div>
    </section>
  );
}
