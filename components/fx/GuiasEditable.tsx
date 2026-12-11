"use client";
// Contenido administrable de Guías. La página sale con lo que trae el sitio (para buscadores y carga rápida) y, al abrir,
// toma lo que el equipo cambió (api/guias.php). Si quien ve es admin, ahí mismo edita textos, cambia fotos,
// oculta, reordena arrastrando y agrega tarjetas. También en el back (Guías → Contenido).
import Link from "next/link";
import { useEffect, useState } from "react";
import { reducir } from "./reducir";
import { useOrdenArrastre } from "./useOrdenArrastre";

export type Tarjeta = { id?: number; href?: string; titulo: string; texto: string; foto: string; lugar: string; pronto?: boolean; visible?: boolean };
type Datos = { admin: boolean; tarjetas: (Tarjeta & { id: number; seccion: string })[]; textos: Record<string, string> };

let cache: Promise<Datos | null> | null = null;
const avisos = new Set<(d: Datos) => void>();
export function cargarGuias(fresco = false): Promise<Datos | null> {
  if (!cache || fresco) cache = fetch("/api/guias.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  return cache;
}
function useGuias() {
  const [d, setD] = useState<Datos | null>(null);
  useEffect(() => {
    cargarGuias().then((x) => x && setD(x));
    avisos.add(setD);
    return () => { avisos.delete(setD); };
  }, []);
  return d;
}
const errores: Record<string, string> = { chica: "La foto es muy chica: súbela de al menos 800 px.", tipo: "Usa JPG, PNG o WebP.", href: "La liga debe empezar con / (una página del sitio).", titulo: "Ponle un título." };
async function mandar(campos: Record<string, string | Blob | string[]>): Promise<string> {
  const archivo = Object.values(campos).some((v) => v instanceof Blob);
  let body: BodyInit, headers: HeadersInit | undefined;
  if (archivo) { const f = new FormData(); Object.entries(campos).forEach(([k, v]) => (v instanceof Blob ? f.append(k, v, "foto.jpg") : f.append(k, String(v)))); body = f; }
  else { body = JSON.stringify(campos); headers = { "Content-Type": "application/json" }; }
  const r = await fetch("/api/admin/guias-contenido.php", { method: "POST", body, headers, credentials: "same-origin" }).catch(() => null);
  const j = r ? await r.json().catch(() => null) : null;
  if (!r?.ok || !j?.ok) return errores[j?.error] ?? "No se pudo guardar.";
  cache = Promise.resolve(j); avisos.forEach((f) => f(j));
  return "";
}

export function FotoGuia({ t }: { t: Tarjeta }) {
  const cuerpo = (
    <>
      {t.foto ? <img src={t.foto} alt={t.lugar} loading="lazy" /> : <span className="fx-gl-sinfoto" />}
      <div className="fx-gl-capa">
        {t.pronto && <span className="fx-gl-pronto">En preparación</span>}
        <strong>{t.titulo}</strong>
        <span>{t.texto}</span>
      </div>
      {t.lugar && <small className="fx-gl-lugar">{t.lugar}</small>}
    </>
  );
  return t.href && !t.pronto ? <Link href={t.href} className="fx-gl-foto">{cuerpo}</Link> : <div className="fx-gl-foto" aria-disabled>{cuerpo}</div>;
}

// Las tarjetas de una sección. «extra» va al final (por ejemplo, la caja de «Y más ciudades»).
export function TarjetasGuia({ seccion, inicial, clase, extra }: { seccion: string; inicial: Tarjeta[]; clase: string; extra?: React.ReactNode }) {
  const d = useGuias();
  const deBase = d?.tarjetas.filter((t) => t.seccion === seccion);
  const lista: Tarjeta[] = deBase && (deBase.length || d?.admin) ? deBase : inicial;
  const [orden, setOrden] = useState<Tarjeta[] | null>(null);
  const [editando, setEditando] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const admin = !!d?.admin;
  const ver = orden ?? lista;
  const { arrastrando, asa } = useOrdenArrastre(
    (de, a) => setOrden((o) => { const n = [...(o ?? lista)]; const [x] = n.splice(de, 1); n.splice(a, 0, x); return n; }),
    () => setOrden((o) => { if (o) mandar({ accion: "ordenar", seccion, ids: o.map((t) => String(t.id)) }).then((e) => setMsg(e || "Orden guardado ✓")); return null; }),
  );
  if (!admin) return <div className={clase}>{ver.map((t) => <FotoGuia key={t.id ?? t.titulo} t={t} />)}{extra}</div>;
  return (
    <>
      <div className={`${clase} fx-gl-editable`}>
        {ver.map((t, i) => (
          <div key={t.id} data-orden={i} className={`fx-gl-admin${t.visible ? "" : " is-oculta"}${arrastrando === i ? " is-arrastra" : ""}`}>
            <FotoGuia t={t} />
            {!t.visible && <span className="fx-gl-oculta">Oculta: solo el equipo la ve</span>}
            <div className="fx-gl-herr">
              <span className="fx-gl-asa" {...asa(i)} title="Arrastra para cambiar el orden" aria-label="Arrastrar">⠿</span>
              <button type="button" title="Editar textos y liga" onClick={() => setEditando(t.id!)}>✎</button>
              <label title="Cambiar foto">🖼<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async (e) => {
                const a = e.target.files?.[0]; e.target.value = ""; if (!a) return;
                setMsg("Subiendo foto…"); setMsg(await mandar({ accion: "foto", id: String(t.id), foto: await reducir(a, 1800).catch(() => a) }) || "Foto lista ✓");
              }} /></label>
              <button type="button" title={t.visible ? "Ocultar" : "Mostrar"} onClick={async () => setMsg(await mandar({ accion: "guardar", id: String(t.id), titulo: t.titulo, texto: t.texto, href: t.href ?? "", lugar: t.lugar, pronto: t.pronto ? "1" : "", visible: t.visible ? "" : "1" }) || (t.visible ? "Oculta" : "Visible ✓"))}>{t.visible ? "👁" : "🚫"}</button>
              <button type="button" title="Borrar" onClick={async () => { if (confirm(`¿Borrar «${t.titulo}»?`)) setMsg(await mandar({ accion: "borrar", id: String(t.id) }) || "Borrada"); }}>✕</button>
            </div>
            {editando === t.id && <EditarTarjeta t={t} cerrar={() => setEditando(null)} alGuardar={setMsg} />}
          </div>
        ))}
        {extra}
      </div>
      <p className="fx-gl-pie-admin">
        <button type="button" className="fx-gl-nueva" onClick={async () => setMsg(await mandar({ accion: "alta", seccion }) || "Tarjeta nueva (oculta) al final: edítala y muéstrala.")}>＋ Agregar tarjeta aquí</button>
        {msg && <span className="fx-gl-msg" role="status">{msg}</span>}
      </p>
    </>
  );
}

function EditarTarjeta({ t, cerrar, alGuardar }: { t: Tarjeta; cerrar: () => void; alGuardar: (m: string) => void }) {
  const [f, setF] = useState({ titulo: t.titulo, texto: t.texto, lugar: t.lugar, href: t.href ?? "", pronto: !!t.pronto, visible: !!t.visible });
  const [error, setError] = useState("");
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = await mandar({ accion: "guardar", id: String(t.id), ...f, pronto: f.pronto ? "1" : "", visible: f.visible ? "1" : "" });
    if (err) return setError(err);
    alGuardar("Guardado ✓"); cerrar();
  };
  return (
    <form className="fx-gl-form" onSubmit={guardar}>
      <label>Título<input value={f.titulo} maxLength={120} onChange={(e) => setF({ ...f, titulo: e.target.value })} /></label>
      <label>Texto<textarea rows={3} value={f.texto} maxLength={400} onChange={(e) => setF({ ...f, texto: e.target.value })} /></label>
      <label>Pie de foto (lugar)<input value={f.lugar} maxLength={120} onChange={(e) => setF({ ...f, lugar: e.target.value })} /></label>
      <label>Liga <small>(página del sitio, ej. /fotografos/rutas/…)</small><input value={f.href} maxLength={200} onChange={(e) => setF({ ...f, href: e.target.value })} /></label>
      <label className="fx-check"><input type="checkbox" checked={f.pronto} onChange={(e) => setF({ ...f, pronto: e.target.checked })} /> En preparación (sin liga)</label>
      <label className="fx-check"><input type="checkbox" checked={f.visible} onChange={(e) => setF({ ...f, visible: e.target.checked })} /> Visible en el sitio</label>
      {error && <p className="fx-gl-error">{error}</p>}
      <div><button type="button" className="fx-link" onClick={cerrar}>Cancelar</button><button className="fx-btn fx-btn-accent fx-btn-chico">Guardar</button></div>
    </form>
  );
}

// Un texto de guía que el equipo puede cambiar ahí mismo (si lo deja vacío, vuelve al original del sitio).
export function TextoGuia({ clave, inicial, como = "p", className }: { clave: string; inicial: string; como?: "p" | "span" | "h3"; className?: string }) {
  const d = useGuias();
  const valor = d?.textos?.[clave] ?? inicial;
  const Tag = como;
  if (!d?.admin) return <Tag className={className}>{valor}</Tag>;
  return (
    <Tag className={`${className ?? ""} fx-gl-texto-edita`} contentEditable="plaintext-only" suppressContentEditableWarning title="Editar (vacío = vuelve al original)"
      onKeyDown={(e) => { if (e.key === "Enter" && como !== "p") { e.preventDefault(); e.currentTarget.blur(); } }}
      onBlur={(e) => { const t = (e.currentTarget.textContent ?? "").trim(); if (t !== valor) mandar({ accion: "texto", clave, valor: t === inicial ? "" : t }); }}>{valor}</Tag>
  );
}

// Aviso de que estás en modo edición (solo admin).
export function AvisoEdicionGuias() {
  const d = useGuias();
  if (!d?.admin) return null;
  return <p className="fx-gl-aviso">✎ <b>Modo edición</b> · Eres admin: cambia textos, fotos y orden de las tarjetas aquí mismo. Lo oculto solo lo ve el equipo. <a href="/admin/?tab=guias">También en el back →</a></p>;
}
