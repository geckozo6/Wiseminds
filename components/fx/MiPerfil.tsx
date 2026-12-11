"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { entidades, tiposLiga, tiposSesion, type Liga, type Spot } from "@/lib/spots";
import Encuadre from "./Encuadre";
import { reducir } from "./reducir";
import Paginacion, { useCelular } from "./Paginacion";

type Perfil = {
  slug: string; nombre: string; bio: string; firma: boolean; textoFirma: string; ligas: Liga[]; visitas: number; aviso?: string;
  avatar: string; sesiones: string[]; ciudad: string; entidad: string; disponible: boolean; oculto?: boolean; portada: number; mirada?: number[]; misFotos: { id: number; mini: string }[]; favoritos: Spot[];
};

const errores: Record<string, string> = {
  liga: "Esa liga no se ve bien. Escribe tu @usuario o la dirección completa.",
  red: "Esa liga no es de la red que elegiste.",
  ocupada: "Esa liga ya está verificada por otra persona. Si es tuya, escríbenos.",
  maximo: "Puedes tener hasta 5 ligas.", favoritos: "Puedes tener hasta 12 spots favoritos.", tipo: "Usa una foto JPG, PNG o WebP.", nombre: "Escribe tu nombre.", limite: "Demasiados intentos. Espera unos minutos.",
};

async function enviar(campos: Record<string, string | Blob>): Promise<{ j: (Perfil & { error?: string }) | null; ok: boolean }> {
  const f = new FormData();
  Object.entries(campos).forEach(([k, v]) => (v instanceof Blob ? f.append(k, v, "foto.jpg") : f.append(k, v)));
  const r = await fetch("/api/mi-perfil.php", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
  const j = r ? await r.json().catch(() => null) : null;
  return { j, ok: !!r?.ok };
}

// Perfil de comunidad: cómo te acreditamos, tus ligas verificadas y tu firma en las fotos.
export default function MiPerfil() {
  const [p, setP] = useState<Perfil | null>(null);
  const [form, setForm] = useState({ nombre: "", bio: "", firma: false, sesiones: [] as string[], portada: 0, mirada: [] as number[], ciudad: "", entidad: "", disponible: false, oculto: false });
  const [avatar, setAvatar] = useState<{ archivo: File; url: string } | null>(null);
  const [nueva, setNueva] = useState({ tipo: "instagram", valor: "" });
  const [msg, setMsg] = useState("");
  const tomar = (j: Perfil) => { setP(j); setForm({ nombre: j.nombre, bio: j.bio, firma: j.firma, sesiones: j.sesiones, portada: j.portada, mirada: j.mirada ?? [], ciudad: j.ciudad ?? "", entidad: j.entidad ?? "", disponible: !!j.disponible, oculto: !!j.oculto }); if (j.aviso) setMsg(j.aviso); };
  useEffect(() => { fetch("/api/mi-perfil.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => j && tomar(j)).catch(() => {}); }, []);
  if (!p) return null;

  const guardar = async () => {
    const { j, ok } = await enviar({ accion: "guardar", nombre: form.nombre, bio: form.bio, firma: form.firma ? "1" : "0", sesiones: form.sesiones.join(","), portada: String(form.portada), mirada: form.mirada.join(","), ciudad: form.ciudad, entidad: form.entidad, disponible: form.disponible ? "1" : "0", oculto: form.oculto ? "1" : "0" });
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

  const subirAvatar = async (encuadre: string | null) => {
    const a = avatar!.archivo; URL.revokeObjectURL(avatar!.url); setAvatar(null); setMsg("Subiendo tu foto…");
    const { j, ok } = await enviar({ accion: "avatar", encuadre: encuadre ?? "", foto: await reducir(a, 2000).catch(() => a) });
    if (ok && j) { tomar(j); setMsg("Foto de perfil lista."); } else setMsg(errores[j?.error ?? ""] ?? "No se pudo subir la foto.");
  };
  const favorito = async (spot: number, valor: boolean) => {
    const { j, ok } = await enviar({ accion: "favorito", spot: String(spot), valor: valor ? "1" : "0" });
    if (ok && j) tomar(j); else setMsg(errores[j?.error ?? ""] ?? "No se pudo.");
  };
  const sesion = (k: string) => setForm({ ...form, sesiones: form.sesiones.includes(k) ? form.sesiones.filter((x) => x !== k) : [...form.sesiones, k] });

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
          <div className="fx-avatar-editar">
            {p.avatar ? <img src={p.avatar} alt="Tu foto de perfil" /> : <span aria-hidden="true">{(form.nombre || "?").slice(0, 1)}</span>}
            <div>
              <b>Foto de perfil</b>
              <label className="fx-btn fx-btn-ghost fx-btn-chico">{p.avatar ? "Cambiar" : "Subir foto"}<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const a = e.target.files?.[0]; e.target.value = ""; if (a) setAvatar({ archivo: a, url: URL.createObjectURL(a) }); }} /></label>
              {p.avatar && <button className="fx-link" onClick={async () => { const { j, ok } = await enviar({ accion: "quitar_avatar" }); if (ok && j) tomar(j); }}>Quitar</button>}
            </div>
          </div>
          {avatar && <Encuadre src={avatar.url} razon={1} titulo="Acomoda tu foto de perfil" ayuda="Arrastra y acerca hasta que tu cara quede dentro del círculo." alCancelar={() => setAvatar(null)} alListo={({ encuadre }) => subirAvatar(encuadre)} />}
          <label>Nombre con el que firmas<input value={form.nombre} maxLength={80} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></label>
          <label>Presentación corta (opcional)<textarea rows={2} maxLength={200} value={form.bio} placeholder="Ej. Fotógrafa de paisaje en Oaxaca. Bodas y retrato." onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
          <div className="fx-perfil-lugar">
            <label>Ciudad<input value={form.ciudad} maxLength={60} placeholder="Ej. Querétaro" onChange={(e) => setForm({ ...form, ciudad: e.target.value })} /></label>
            <label>Estado<select value={form.entidad} onChange={(e) => setForm({ ...form, entidad: e.target.value })}><option value="">—</option>{entidades.map((x) => <option key={x}>{x}</option>)}</select></label>
          </div>
          <label className="fx-check"><input type="checkbox" checked={form.firma} onChange={(e) => setForm({ ...form, firma: e.target.checked })} /> Poner mi firma sobre mis fotos</label>
          {form.firma && <div className="fx-firma-muestra"><span>{p.textoFirma.replace(/^© [^·]+/, `© ${form.nombre} `)}<br /><small>Hora Dorada · wiseminds.mx</small></span></div>}
          <p className="fx-muted fx-small">La firma va abajo a la derecha, chica, en tus fotos de spots en tamaño completo (también en las que ya subiste), con «Hora Dorada · wiseminds.mx» debajo para que quien la descargue o la comparta sepa de dónde salió. Tu @ sale en la firma cuando lo verifiquemos.</p>
          <fieldset className="fx-sesiones-editar">
            <legend>¿Haces sesiones? Marca de qué tipo</legend>
            <p className="fx-muted fx-small">Salen en tu perfil y en el directorio, y sirven para que un cliente te encuentre.</p>
            <div className="fx-chips">{Object.entries(tiposSesion).map(([k, v]) => <button type="button" key={k} className={form.sesiones.includes(k) ? "is-on" : ""} aria-pressed={form.sesiones.includes(k)} onClick={() => sesion(k)}>{v}</button>)}</div>
            {form.sesiones.length > 0 && <label className="fx-check"><input type="checkbox" checked={form.disponible} onChange={(e) => setForm({ ...form, disponible: e.target.checked })} /> Estoy tomando sesiones ahora (sale el sello «Disponible» en tu perfil)</label>}
            <label className="fx-check"><input type="checkbox" checked={form.oculto} onChange={(e) => setForm({ ...form, oculto: e.target.checked })} /> No mostrarme en la lista de la comunidad (tu perfil sigue abierto para quien tenga tu liga)</label>
          </fieldset>
          {p.misFotos.length > 0 && (
            <fieldset className="fx-portada-editar">
              <legend>Foto de portada de tu perfil</legend>
              <RejillaFotos fotos={p.misFotos} activa={(id) => form.portada === id} alTocar={(id) => setForm({ ...form, portada: form.portada === id ? 0 : id })} />
              <p className="fx-muted fx-small">{form.portada ? "Esta va hasta arriba de tu perfil." : "Si no eliges, usamos tu foto más reciente."}</p>
            </fieldset>
          )}
          {p.misFotos.length > 1 && <ElegirMirada fotos={p.misFotos} mirada={form.mirada} alCambiar={(m) => setForm({ ...form, mirada: m })} />}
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
      <Favoritos favoritos={p.favoritos} cambiar={favorito} />
      {msg && <p className="fx-ok" role="status">{msg}</p>}
    </section>
  );
}

// Spots favoritos: se buscan entre todos los publicados y salen en tu perfil (hasta 12).
function Favoritos({ favoritos, cambiar }: { favoritos: Spot[]; cambiar: (spot: number, valor: boolean) => void }) {
  const [todos, setTodos] = useState<Spot[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => { if (q && !todos) fetch("/api/spots.php").then((r) => r.json()).then((j) => setTodos(j.spots ?? [])).catch(() => setTodos([])); }, [q, todos]);
  const t = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const ids = new Set(favoritos.map((f) => f.id));
  const hallados = q.length < 2 ? [] : (todos ?? []).filter((s) => !ids.has(s.id) && `${s.nombre} ${s.ciudad} ${s.entidad}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(t)).slice(0, 8);
  return (
    <div className="fx-favoritos-editar">
      <h3 className="fx-h4">Tus spots favoritos <span className="fx-muted">({favoritos.length} de 12)</span></h3>
      <p className="fx-muted fx-small">Los lugares que recomiendas. Salen en tu perfil para que la gente conozca tu forma de ver. También puedes marcarlos con ★ desde cada spot.</p>
      {favoritos.length > 0 && (
        <ul className="fx-favoritos-lista">
          {favoritos.map((s) => (
            <li key={s.id}>{s.mini ? <img src={s.mini} alt="" loading="lazy" /> : <span className="fx-spot-sinfoto" />}<span><b>{s.nombre}</b><small>{[s.ciudad, s.entidad].filter(Boolean).join(", ")}</small></span>
              <button className="fx-link" onClick={() => cambiar(s.id, false)} aria-label={`Quitar ${s.nombre}`}>Quitar</button></li>
          ))}
        </ul>
      )}
      {favoritos.length < 12 && (
        <div className="fx-favoritos-buscar">
          <input type="search" value={q} placeholder="Busca un spot por nombre, ciudad o estado" onChange={(e) => setQ(e.target.value)} aria-label="Buscar spot" />
          {hallados.length > 0 && <ul>{hallados.map((s) => <li key={s.id}><button onClick={() => { cambiar(s.id, true); setQ(""); }}>{s.mini && <img src={s.mini} alt="" />}<span><b>{s.nombre}</b><small>{[s.ciudad, s.entidad].filter(Boolean).join(", ")}</small></span><em>+ Agregar</em></button></li>)}</ul>}
          {q.length >= 2 && todos && hallados.length === 0 && <p className="fx-muted fx-small">No encontramos ese spot. <a href="/fotografos/spots/agregar/">Compártelo</a>.</p>}
        </div>
      )}
    </div>
  );
}


// «Su mirada» en el perfil público: elige hasta 7 fotos y su orden (arrastrando o con ← →). Las demás salen después.
function ElegirMirada({ fotos, mirada, alCambiar }: { fotos: { id: number; mini: string }[]; mirada: number[]; alCambiar: (m: number[]) => void }) {
  const MAX = 7;
  const mini = new Map(fotos.map((f) => [f.id, f.mini]));
  const elegidas = mirada.filter((id) => mini.has(id));
  const [desde, setDesde] = useState<number | null>(null);
  const alternar = (id: number) => alCambiar(elegidas.includes(id) ? elegidas.filter((x) => x !== id) : elegidas.length < MAX ? [...elegidas, id] : elegidas);
  const mover = (i: number, j: number) => { if (j < 0 || j >= elegidas.length) return; const n = [...elegidas]; const [x] = n.splice(i, 1); n.splice(j, 0, x); alCambiar(n); };
  return (
    <fieldset className="fx-mirada-editar">
      <legend>«Su mirada»: lo primero que ven de ti</legend>
      <p className="fx-muted fx-small">Elige hasta {MAX} fotos y ponlas en el orden que quieras (arrastra o usa las flechas). La primera es la grande. Si no eliges, salen las más recientes.</p>
      {elegidas.length > 0 && (
        <ol className="fx-mirada-orden">
          {elegidas.map((id, i) => (
            <li key={id} draggable onDragStart={() => setDesde(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (desde !== null) mover(desde, i); setDesde(null); }} className={desde === i ? "is-arrastra" : ""}>
              <img src={mini.get(id)} alt="" />
              <span className="fx-mirada-num">{i + 1}</span>
              <div>
                <button type="button" aria-label="Antes" disabled={i === 0} onClick={() => mover(i, i - 1)}>←</button>
                <button type="button" aria-label="Quitar" onClick={() => alternar(id)}>✕</button>
                <button type="button" aria-label="Después" disabled={i === elegidas.length - 1} onClick={() => mover(i, i + 1)}>→</button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <p className="fx-small">{elegidas.length < MAX ? `Toca para agregar (${elegidas.length} de ${MAX}):` : `Ya elegiste ${MAX}; quita una para cambiarla.`}</p>
      <RejillaFotos fotos={fotos} activa={(id) => elegidas.includes(id)} bloqueada={(id) => !elegidas.includes(id) && elegidas.length >= MAX} alTocar={alternar} />
    </fieldset>
  );
}

// Tus fotos para elegir (portada, «Su mirada»), por páginas: con cientos de fotos no se vuelve un scroll eterno.
function RejillaFotos({ fotos, activa, bloqueada, alTocar }: { fotos: { id: number; mini: string }[]; activa: (id: number) => boolean; bloqueada?: (id: number) => boolean; alTocar: (id: number) => void }) {
  const celular = useCelular();
  const [pag, setPag] = useState(1);
  const [porPag, setPorPag] = useState(24);
  const ver = celular ? fotos.slice(0, pag * porPag) : fotos.slice((pag - 1) * porPag, pag * porPag);
  return (
    <>
      <div className="fx-portada-opciones">
        {ver.map((f) => <button type="button" key={f.id} className={activa(f.id) ? "is-on" : ""} aria-pressed={activa(f.id)} disabled={bloqueada?.(f.id)} onClick={() => alTocar(f.id)}><img src={f.mini} alt="" loading="lazy" /></button>)}
      </div>
      <Paginacion total={fotos.length} pagina={pag} porPagina={porPag} alCambiar={setPag} alCambiarTam={(n) => { setPorPag(n); setPag(1); }} cosa="fotos" acumula={celular} />
    </>
  );
}
