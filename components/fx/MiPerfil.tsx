"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { tiposLiga, type Liga } from "@/lib/spots";

type Perfil = { slug: string; nombre: string; bio: string; firma: boolean; textoFirma: string; ligas: Liga[]; visitas: number; aviso?: string };

const errores: Record<string, string> = {
  liga: "Esa liga no se ve bien. Escribe tu @usuario o la dirección completa.",
  red: "Esa liga no es de la red que elegiste.",
  ocupada: "Esa liga ya está verificada por otra persona. Si es tuya, escríbenos.",
  maximo: "Puedes tener hasta 5 ligas.", nombre: "Escribe tu nombre.", limite: "Demasiados intentos. Espera unos minutos.",
};

async function enviar(campos: Record<string, string>): Promise<{ j: (Perfil & { error?: string }) | null; ok: boolean }> {
  const f = new FormData();
  Object.entries(campos).forEach(([k, v]) => f.append(k, v));
  const r = await fetch("/api/mi-perfil.php", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
  const j = r ? await r.json().catch(() => null) : null;
  return { j, ok: !!r?.ok };
}

// Perfil de comunidad: cómo te acreditamos, tus ligas verificadas y tu firma en las fotos.
export default function MiPerfil() {
  const [p, setP] = useState<Perfil | null>(null);
  const [form, setForm] = useState({ nombre: "", bio: "", firma: false });
  const [nueva, setNueva] = useState({ tipo: "instagram", valor: "" });
  const [msg, setMsg] = useState("");
  const tomar = (j: Perfil) => { setP(j); setForm({ nombre: j.nombre, bio: j.bio, firma: j.firma }); if (j.aviso) setMsg(j.aviso); };
  useEffect(() => { fetch("/api/mi-perfil.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => j && tomar(j)).catch(() => {}); }, []);
  if (!p) return null;

  const guardar = async () => {
    const { j, ok } = await enviar({ accion: "guardar", nombre: form.nombre, bio: form.bio, firma: form.firma ? "1" : "0" });
    if (ok && j) { tomar(j); setMsg("Guardado."); } else setMsg(errores[j?.error ?? ""] ?? "No se pudo guardar.");
  };
  const agregar = async (e: React.FormEvent) => {
    e.preventDefault();
    const { j, ok } = await enviar({ accion: "agregar_liga", ...nueva });
    if (ok && j) { tomar(j); setNueva({ ...nueva, valor: "" }); setMsg(""); } else setMsg(errores[j?.error ?? ""] ?? "No se pudo agregar.");
  };
  const liga = async (accion: string, id: number) => {
    if (accion === "quitar_liga" && !confirm("¿Quitar esta liga?")) return;
    const { j, ok } = await enviar({ accion, id: String(id) });
    if (ok && j) tomar(j); else setMsg(errores[j?.error ?? ""] ?? "No se pudo.");
  };

  return (
    <section className="fx-mi-perfil">
      <div className="fx-fila-entre">
        <div>
          <h2 className="fx-h3">Tu perfil en la comunidad</h2>
          <p className="fx-muted">Así te damos crédito en cada spot y cada foto que compartes, y así la gente llega a tus redes y a tu sitio.</p>
        </div>
        <Link href={`/fotografos/comunidad/${p.slug}/`} className="fx-btn fx-btn-ghost" target="_blank">Ver mi perfil ↗</Link>
      </div>
      {p.visitas > 0 && <p className="fx-visitas"><b>{p.visitas}</b> {p.visitas === 1 ? "visita te mandamos" : "visitas te mandamos"} a tus redes y tu sitio desde Hora Dorada.</p>}

      <div className="fx-perfil-grid">
        <div className="fx-perfil-datos">
          <label>Nombre con el que firmas<input value={form.nombre} maxLength={80} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></label>
          <label>Presentación corta <span className="fx-muted">(opcional)</span><textarea rows={2} maxLength={200} value={form.bio} placeholder="Ej. Fotógrafa de paisaje en Oaxaca. Bodas y retrato." onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
          <label className="fx-check"><input type="checkbox" checked={form.firma} onChange={(e) => setForm({ ...form, firma: e.target.checked })} /> Poner mi firma sobre mis fotos</label>
          {form.firma && <div className="fx-firma-muestra"><span>{p.textoFirma.replace(/^© [^·]+/, `© ${form.nombre}`)}</span></div>}
          <p className="fx-muted fx-small">La firma va abajo a la derecha en todas tus fotos de spots (también en las que ya subiste). Tu @ sale en la firma cuando lo verifiquemos.</p>
          <button className="fx-btn fx-btn-accent fx-btn-chico" onClick={guardar}>Guardar</button>
        </div>

        <div className="fx-perfil-ligas">
          <h3 className="fx-h4">Tus ligas</h3>
          <p className="fx-muted fx-small">Solo mostramos las que verificamos que son tuyas: así nadie puede hacerse pasar por ti. Las ligas son directas a tu cuenta.</p>
          {p.ligas.length > 0 && (
            <ul className="fx-ligas">
              {p.ligas.map((l) => (
                <li key={l.id}>
                  <div>
                    <b>{l.red}</b> <a href={l.url} target="_blank" rel="noopener">{l.etiqueta}</a>
                    {l.verificada ? <span className="fx-estado fx-estado-publicado">Verificada ✓</span>
                      : l.revisar ? <span className="fx-estado fx-estado-pendiente">En revisión</span>
                      : <span className="fx-estado">Sin verificar</span>}
                    {l.verificada && (l.clics ?? 0) > 0 && <span className="fx-muted fx-small"> · {l.clics} visitas</span>}
                  </div>
                  {!l.verificada && (
                    <div className="fx-verificar">
                      {l.tipo === "web" ? (
                        <p className="fx-small">Pon este código en cualquier parte de tu página (texto o <code>&lt;meta name=&quot;horadorada&quot; content=&quot;{l.codigo}&quot;&gt;</code>) y presiona Verificar:</p>
                      ) : (
                        <p className="fx-small">Pon este código en tu presentación (bio) de {l.red} y presiona Verificar. Lo revisamos y te avisamos por correo:</p>
                      )}
                      <code className="fx-codigo">{l.codigo}</code>
                      {!l.revisar && <button className="fx-btn fx-btn-accent fx-btn-chico" onClick={() => liga("verificar_liga", l.id)}>Verificar</button>}
                    </div>
                  )}
                  <button className="fx-link" onClick={() => liga("quitar_liga", l.id)}>Quitar</button>
                </li>
              ))}
            </ul>
          )}
          {p.ligas.length < 5 && (
            <form className="fx-nueva-liga" onSubmit={agregar}>
              <select value={nueva.tipo} onChange={(e) => setNueva({ ...nueva, tipo: e.target.value })} aria-label="Red">
                {Object.entries(tiposLiga).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <input value={nueva.valor} required placeholder={nueva.tipo === "web" ? "tusitio.com" : "@usuario"} onChange={(e) => setNueva({ ...nueva, valor: e.target.value })} aria-label="Usuario o liga" />
              <button className="fx-btn fx-btn-ghost fx-btn-chico">Agregar</button>
            </form>
          )}
        </div>
      </div>
      {msg && <p className="fx-ok" role="status">{msg}</p>}
    </section>
  );
}
