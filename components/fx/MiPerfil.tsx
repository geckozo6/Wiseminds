"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { entidades, tiposLiga, tiposSesion, type Liga, type Spot } from "@/lib/spots";
import Encuadre from "./Encuadre";
import GaleriaMirada from "./GaleriaMirada";
import { textoAcomodo, useAcomodo } from "./useAcomodo";
import ImgEncuadre from "./ImgEncuadre";
import { reducir } from "./reducir";
import Paginacion, { useCelular } from "./Paginacion";

type Perfil = {
  slug: string; nombre: string; bio: string; firma: boolean; textoFirma: string; ligas: Liga[]; visitas: number; aviso?: string;
  avatar: string; sesiones: string[]; ciudad: string; entidad: string; disponible: boolean; oculto?: boolean; portada: number; mirada?: number[]; misFotos: Foto[]; favoritos: Spot[];
};

type Foto = { id: number; mini: string; url: string; encuadre?: string | null };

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
  // Acomodar una foto arrastrándola donde se ve: la portada en «Así te ven» o una foto de «Su mirada».
  const ac = useAcomodo();
  const [activa, setActiva] = useState<"portada" | number | null>(null);
  const acomodo = activa === "portada" ? ac.acomodo : null;
  const banda = useRef<HTMLDivElement>(null);
  const galeria = useRef<HTMLDivElement>(null);
  const [nivel, setNivel] = useState<{ n: number; nombre: string } | null>(null);
  const tomar = (j: Perfil) => { setP(j); setForm({ nombre: j.nombre, bio: j.bio, firma: j.firma, sesiones: j.sesiones, portada: j.portada, mirada: j.mirada ?? [], ciudad: j.ciudad ?? "", entidad: j.entidad ?? "", disponible: !!j.disponible, oculto: !!j.oculto }); if (j.aviso) setMsg(j.aviso); };
  useEffect(() => { fetch("/api/logros.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.nivel && setNivel(j.nivel)).catch(() => {}); }, []);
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
  const guardarEncuadre = async (f: Foto, encuadre: string | null, listo = "Listo ✓ Así queda tu portada (y su miniatura en el spot).") => {
    setMsg("Guardando el encuadre…");
    setP({ ...p, misFotos: p.misFotos.map((x) => (x.id === f.id ? { ...x, encuadre } : x)) });
    const fd = new FormData(); fd.append("accion", "encuadre"); fd.append("id", String(f.id)); fd.append("encuadre", encuadre ?? "");
    const r = await fetch("/api/mis-spots.php", { method: "POST", body: fd, credentials: "same-origin" }).catch(() => null);
    const j = r?.ok ? await fetch("/api/mi-perfil.php", { credentials: "same-origin" }).then((x) => x.json()).catch(() => null) : null;
    if (j?.misFotos) { setP({ ...p, misFotos: j.misFotos }); setMsg(listo); } else setMsg("No se pudo guardar el encuadre.");
  };
  const empezarAcomodo = () => {
    const f = portadaFoto; if (!f) return;
    setActiva("portada"); ac.empezar(banda.current, f.encuadre);
    banda.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const acomodarMirada = (id: number, el?: HTMLElement | null) => {
    const f = p.misFotos.find((x) => x.id === id); if (!f) return;
    const marco = el ?? galeria.current?.querySelector<HTMLElement>(`[data-foto="${id}"] .fx-pp-galeria-marco`) ?? null;
    if (!marco) return;
    setActiva(id); ac.empezar(marco, f.encuadre);
    marco.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const cancelarAcomodo = () => { ac.cancelar(); setActiva(null); };
  const guardarAcomodo = (f: Foto, listo?: string) => { if (!ac.acomodo) return; const t = textoAcomodo(ac.acomodo); cancelarAcomodo(); guardarEncuadre(f, t, listo); };
  const sesion = (k: string) => setForm({ ...form, sesiones: form.sesiones.includes(k) ? form.sesiones.filter((x) => x !== k) : [...form.sesiones, k] });

  const base = { nombre: p.nombre, bio: p.bio, firma: p.firma, sesiones: p.sesiones, portada: p.portada, mirada: p.mirada ?? [], ciudad: p.ciudad ?? "", entidad: p.entidad ?? "", disponible: !!p.disponible, oculto: !!p.oculto };
  const cambios = JSON.stringify(form) !== JSON.stringify(base);
  const verificadas = p.ligas.filter((l) => l.verificada);
  const hayFotos = p.misFotos.length > 0;
  const elegidasMirada = form.mirada.map((id) => p.misFotos.find((f) => f.id === id)).filter((f): f is Foto => !!f);
  const vistaMirada = [...elegidasMirada, ...p.misFotos.filter((f) => !form.mirada.includes(f.id))].slice(0, 7);
  const portadaFoto = p.misFotos.find((f) => f.id === form.portada) ?? p.misFotos.find((f) => f.id === form.mirada[0]) ?? p.misFotos[0];
  // Lo que hace que alguien confíe y te escriba, en orden de peso.
  const pasos = [
    { id: "pr-quien", txt: "Tu foto", ok: !!p.avatar },
    { id: "pr-quien", txt: "Una presentación", ok: form.bio.trim().length >= 20 },
    { id: "pr-quien", txt: "Tu ciudad", ok: !!form.ciudad.trim() },
    { id: "pr-redes", txt: "Una red verificada", ok: verificadas.length > 0 },
    ...(hayFotos ? [{ id: "pr-vitrina", txt: "Tu vitrina", ok: !!form.portada || form.mirada.length > 0 }] : []),
    { id: "pr-favs", txt: "Tus spots favoritos", ok: p.favoritos.length > 0 },
  ];
  const listos = pasos.filter((x) => x.ok).length;
  const sigue = pasos.find((x) => !x.ok);
  const ir = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const estado = (ok: boolean, si = "Listo", no = "Falta") => <span className={`fx-pr-pill${ok ? " is-ok" : ""}`}>{ok ? `${si} ✓` : no}</span>;

  return (
    <section className="fx-pr">
      <aside className="fx-pr-vista">
        <p className="fx-pr-eyebrow">Así te ven</p>
        <div className="fx-pr-tarjeta">
          <div className={`fx-pr-banda${acomodo ? " is-acomodando" : ""}`} ref={banda} {...(acomodo ? ac.manejadores : {})}>
            {portadaFoto && <ImgEncuadre key={portadaFoto.id} src={portadaFoto.url} encuadre={acomodo ? textoAcomodo(acomodo) : portadaFoto.encuadre} alt="" draggable={false} />}
            {form.disponible && form.sesiones.length > 0 && !acomodo && <span className="fx-pr-sello">Disponible</span>}
            {portadaFoto && !acomodo && <button type="button" className="fx-pr-acomodar" onClick={empezarAcomodo}>✥ Acomodar</button>}
            {acomodo && <span className="fx-pr-arrastra">✥ Arrastra para acomodar</span>}
          </div>
          {acomodo && portadaFoto && (
            <div className="fx-pr-acomodo">
              <label><span>Acercar</span><input type="range" min={1} max={3} step={0.01} value={acomodo.z} onChange={(e) => ac.zoom(Number(e.target.value))} /></label>
              <div>
                <button type="button" className="fx-link" onClick={cancelarAcomodo}>Cancelar</button>
                <button type="button" className="fx-btn fx-btn-accent fx-btn-chico" onClick={() => guardarAcomodo(portadaFoto)}>Guardar</button>
              </div>
            </div>
          )}
          <div className="fx-pr-cuerpo">
            <div className="fx-pr-avatar">{p.avatar ? <img src={p.avatar} alt="" /> : <span>{(form.nombre || "?").slice(0, 1)}</span>}</div>
            <b className="fx-pr-nombre">{form.nombre || "Tu nombre"}</b>
            {nivel && nivel.n > 1 && <span className="fx-nivel-chip fx-pr-nivel" title="Así sale en tu perfil público. Sube con spots, fotos, rutas y visitas.">Nivel {nivel.n} · {nivel.nombre}</span>}
            <small className="fx-muted">{[form.ciudad, form.entidad].filter(Boolean).join(", ") || "¿De dónde eres?"}</small>
            <p className={form.bio ? "" : "fx-pr-vacio"}>{form.bio || "Aquí va una frase sobre lo que fotografías."}</p>
            {form.sesiones.length > 0 && <div className="fx-pr-mini-chips">{form.sesiones.slice(0, 3).map((k) => <span key={k}>{(tiposSesion[k] ?? k).replace(/ \(.*\)/, "")}</span>)}{form.sesiones.length > 3 && <span>+{form.sesiones.length - 3}</span>}</div>}
            <div className="fx-pr-redes">{verificadas.length ? verificadas.map((l) => <span key={l.id}>{l.red} ✓</span>) : <span className="fx-pr-vacio">Sin redes verificadas aún</span>}</div>
          </div>
        </div>
        <div className="fx-pr-avance">
          <div className="fx-fila-entre"><b>{listos === pasos.length ? "Perfil completo" : `${listos} de ${pasos.length} listos`}</b><Link href={`/fotografos/comunidad/${p.slug}/`} target="_blank" className="fx-link">Ver mi perfil ↗</Link></div>
          <div className="fx-pr-barra"><i style={{ width: `${(listos / pasos.length) * 100}%` }} /></div>
          {sigue ? <button className="fx-link" onClick={() => ir(sigue.id)}>Sigue: {sigue.txt.toLowerCase()} →</button> : <p className="fx-muted fx-small">Así da gusto mandarte gente.</p>}
        </div>
        {p.visitas > 0 && <p className="fx-pr-visitas"><b>{p.visitas}</b> {p.visitas === 1 ? "persona fue" : "personas fueron"} de Hora Dorada a tus redes y tu sitio.</p>}
      </aside>

      <div className="fx-pr-col">
        <div className="fx-pr-caja" id="pr-quien">
          <header><div><h3>Quién eres</h3><p>Una cara y un nombre generan más confianza que cualquier portafolio sin firma.</p></div>{estado(!!p.avatar && !!form.ciudad.trim() && form.bio.trim().length >= 20)}</header>
          <div className="fx-pr-quien">
            <div className="fx-avatar-editar">
              {p.avatar ? <img src={p.avatar} alt="Tu foto de perfil" /> : <span aria-hidden="true">{(form.nombre || "?").slice(0, 1)}</span>}
              <div>
                <label className="fx-btn fx-btn-ghost fx-btn-chico">{p.avatar ? "Cambiar foto" : "Subir foto"}<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const a = e.target.files?.[0]; e.target.value = ""; if (a) setAvatar({ archivo: a, url: URL.createObjectURL(a) }); }} /></label>
                {p.avatar && <button className="fx-link" onClick={async () => { const { j, ok } = await enviar({ accion: "quitar_avatar" }); if (ok && j) tomar(j); }}>Quitar</button>}
              </div>
            </div>
            <label>Nombre con el que firmas<input value={form.nombre} maxLength={80} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></label>
          </div>
          {avatar && <Encuadre src={avatar.url} razon={1} titulo="Acomoda tu foto de perfil" ayuda="Arrastra y acerca hasta que tu cara quede dentro del círculo." alCancelar={() => setAvatar(null)} alListo={({ encuadre }) => subirAvatar(encuadre)} />}
          <label><span className="fx-pr-etq">Presentación<small>{form.bio.length}/200</small></span><textarea rows={2} maxLength={200} value={form.bio} placeholder="Ej. Fotógrafa de paisaje en Oaxaca. Bodas y retrato." onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
          <div className="fx-perfil-lugar">
            <label>Ciudad<input value={form.ciudad} maxLength={60} placeholder="Ej. Querétaro" onChange={(e) => setForm({ ...form, ciudad: e.target.value })} /></label>
            <label>Estado<select value={form.entidad} onChange={(e) => setForm({ ...form, entidad: e.target.value })}><option value="">—</option>{entidades.map((x) => <option key={x}>{x}</option>)}</select></label>
          </div>
        </div>

        <div className="fx-pr-caja" id="pr-redes">
          <header><div><h3>Tus redes</h3><p>Solo mostramos las que verificamos: nadie puede hacerse pasar por ti, y quien te visita lo sabe.</p></div>{estado(verificadas.length > 0, `${verificadas.length} verificada${verificadas.length === 1 ? "" : "s"}`)}</header>
          {p.ligas.length > 0 && (
            <ul className="fx-ligas">
              {p.ligas.map((l) => (
                <li key={l.id}>
                  <div>
                    <b>{l.red}</b> <a href={l.url} target="_blank" rel="noopener">{l.etiqueta}</a>
                    {l.verificada ? <span className="fx-estado fx-estado-publicado">Verificada ✓</span>
                      : l.revisar ? <span className="fx-estado fx-estado-pendiente">En revisión</span>
                      : <span className="fx-estado">Sin verificar</span>}
                    {l.verificada && (l.clics ?? 0) > 0 && <span className="fx-muted fx-small">{l.clics} visitas</span>}
                    <button className="fx-link fx-pr-quitar" onClick={() => liga("quitar_liga", l.id)}>Quitar</button>
                  </div>
                  {!l.verificada && (
                    <div className="fx-verificar">
                      {l.tipo === "web" ? (
                        <p className="fx-small">Pon este código en cualquier parte de tu página (texto o <code>&lt;meta name=&quot;horadorada&quot; content=&quot;{l.codigo}&quot;&gt;</code>) y presiona Verificar:</p>
                      ) : (
                        <p className="fx-small">Pon este código en tu presentación (bio) de {l.red} y presiona Verificar. Lo revisamos y te avisamos por correo:</p>
                      )}
                      <div className="fx-pr-codigo"><code className="fx-codigo">{l.codigo}</code>{!l.revisar && <button className="fx-btn fx-btn-accent fx-btn-chico" onClick={() => liga("verificar_liga", l.id)}>Verificar</button>}</div>
                    </div>
                  )}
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

        <div className="fx-pr-caja" id="pr-ofreces">
          <header><div><h3>¿Haces sesiones?</h3><p>Así te encuentra un cliente en el directorio. Si no haces, déjalo vacío: tu perfil sigue siendo de fotógrafo.</p></div>{form.sesiones.length > 0 && estado(true, `${form.sesiones.length} tipo${form.sesiones.length === 1 ? "" : "s"}`)}</header>
          <div className="fx-chips">{Object.entries(tiposSesion).map(([k, v]) => <button type="button" key={k} className={form.sesiones.includes(k) ? "is-on" : ""} aria-pressed={form.sesiones.includes(k)} onClick={() => sesion(k)}>{v}</button>)}</div>
          {form.sesiones.length > 0 && (
            <label className="fx-pr-switch"><input type="checkbox" checked={form.disponible} onChange={(e) => setForm({ ...form, disponible: e.target.checked })} /><span><b>Estoy tomando sesiones ahora</b><small>Sale el sello «Disponible» en tu perfil. Apágalo cuando tengas la agenda llena.</small></span></label>
          )}
        </div>

        {hayFotos && (
          <div className="fx-pr-caja" id="pr-vitrina">
            <header><div><h3>Tu vitrina</h3><p>Lo primero que ven de ti. Elige tus mejores fotos, no las más recientes.</p></div>{estado(!!form.portada || form.mirada.length > 0, "Elegida", "Automática")}</header>
            <details className="fx-pr-sub">
              <summary>Foto de portada <span className="fx-muted">{form.portada ? "· elegida" : "· usamos la más reciente"}</span></summary>
              <RejillaFotos fotos={p.misFotos} activa={(id) => form.portada === id} alTocar={(id) => setForm({ ...form, portada: form.portada === id ? 0 : id })} />
              {portadaFoto && <div className="fx-pr-reencuadrar"><img src={portadaFoto.mini} alt="" /><span>{form.portada ? "Tu portada" : "Portada automática (la más reciente)"}<small>¿Se corta mal? Arrástrala y acércala ahí mismo, viendo cómo queda.</small></span><button type="button" className="fx-btn fx-btn-ghost fx-btn-chico" onClick={empezarAcomodo}>Acomodar en «Así te ven»</button></div>}
            </details>
            {p.misFotos.length > 1 && (
              <details className="fx-pr-sub">
                <summary>«Su mirada» <span className="fx-muted">· {form.mirada.length ? `${form.mirada.length} de 7 en orden` : "las más recientes"}</span></summary>
                <div className="fx-pr-mirada-vista" ref={galeria}>
                  <p className="fx-pr-eyebrow">Así se ve en tu perfil <small>· toca una foto para acomodarla</small></p>
                  <GaleriaMirada fotos={vistaMirada} editar={{ activa: typeof activa === "number" ? activa : null, acomodo: typeof activa === "number" ? ac.acomodo : null, alTocar: acomodarMirada, manejadores: ac.manejadores }} />
                  {typeof activa === "number" && ac.acomodo && (() => { const f = p.misFotos.find((x) => x.id === activa)!; return (
                    <div className="fx-pr-acomodo">
                      <label><span>Acercar</span><input type="range" min={1} max={3} step={0.01} value={ac.acomodo.z} onChange={(e) => ac.zoom(Number(e.target.value))} /></label>
                      <div>
                        <button type="button" className="fx-link" onClick={cancelarAcomodo}>Cancelar</button>
                        <button type="button" className="fx-btn fx-btn-accent fx-btn-chico" onClick={() => guardarAcomodo(f, "Listo ✓ Así queda en «Su mirada» (y en la miniatura del spot).")}>Guardar</button>
                      </div>
                    </div>
                  ); })()}
                </div>
                <ElegirMirada fotos={p.misFotos} mirada={form.mirada} alCambiar={(m) => setForm({ ...form, mirada: m })} alEncuadrar={(id) => acomodarMirada(id)} />
              </details>
            )}
          </div>
        )}

        <div className="fx-pr-caja" id="pr-favs">
          <Favoritos favoritos={p.favoritos} cambiar={favorito} />
        </div>

        <div className="fx-pr-caja" id="pr-firma">
          <header><div><h3>Tu firma y tu privacidad</h3><p>Si tu foto viaja por WhatsApp, que viaje con tu nombre.</p></div></header>
          <div className="fx-pr-firma">
            <label className="fx-pr-switch"><input type="checkbox" checked={form.firma} onChange={(e) => setForm({ ...form, firma: e.target.checked })} /><span><b>Firmar mis fotos</b><small>Abajo a la derecha, chica, en tus fotos de spots en tamaño completo (también las que ya subiste). Tu @ sale cuando lo verifiquemos.</small></span></label>
            <div className={`fx-firma-muestra${form.firma ? "" : " is-off"}`} aria-hidden="true">{<span>{p.textoFirma.replace(/^© [^·]+/, `© ${form.nombre} `)}<br /><small>Hora Dorada · wiseminds.mx</small></span>}</div>
          </div>
          <label className="fx-pr-switch"><input type="checkbox" checked={form.oculto} onChange={(e) => setForm({ ...form, oculto: e.target.checked })} /><span><b>No salir en la lista de la comunidad</b><small>Tu perfil sigue abierto para quien tenga tu liga.</small></span></label>
        </div>
      </div>

      {(cambios || msg) && (
        <div className={`fx-pr-guardar${cambios ? " is-cambios" : ""}`} role="status">
          <span>{cambios ? "Tienes cambios sin guardar" : msg}</span>
          {cambios && <><button className="fx-link" onClick={() => tomar(p)}>Deshacer</button><button className="fx-btn fx-btn-accent fx-btn-chico" onClick={guardar}>Guardar</button></>}
          {!cambios && <button className="fx-link" aria-label="Cerrar" onClick={() => setMsg("")}>✕</button>}
        </div>
      )}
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
    <div className="fx-favoritos-editar fx-pr-favs">
      <header><div><h3>Tus spots favoritos</h3><p>Recomendar es enseñar tu criterio. Salen en tu perfil; también los marcas con ★ desde cada spot.</p></div><span className={`fx-pr-pill${favoritos.length ? " is-ok" : ""}`}>{favoritos.length} de 12</span></header>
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
function ElegirMirada({ fotos, mirada, alCambiar, alEncuadrar }: { fotos: Foto[]; mirada: number[]; alCambiar: (m: number[]) => void; alEncuadrar: (id: number) => void }) {
  const MAX = 7;
  const mini = new Map(fotos.map((f) => [f.id, f.mini]));
  const elegidas = mirada.filter((id) => mini.has(id));
  const [desde, setDesde] = useState<number | null>(null);
  const alternar = (id: number) => alCambiar(elegidas.includes(id) ? elegidas.filter((x) => x !== id) : elegidas.length < MAX ? [...elegidas, id] : elegidas);
  const mover = (i: number, j: number) => { if (j < 0 || j >= elegidas.length) return; const n = [...elegidas]; const [x] = n.splice(i, 1); n.splice(j, 0, x); alCambiar(n); };
  return (
    <fieldset className="fx-mirada-editar">
      <p className="fx-muted fx-small">Elige hasta {MAX} fotos y ponlas en el orden que quieras (arrastra o usa las flechas). La primera es la grande. Si no eliges, salen las más recientes.</p>
      {elegidas.length > 0 && (
        <ol className="fx-mirada-orden">
          {elegidas.map((id, i) => (
            <li key={id} draggable onDragStart={() => setDesde(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (desde !== null) mover(desde, i); setDesde(null); }} className={desde === i ? "is-arrastra" : ""}>
              <img src={mini.get(id)} alt="" />
              <span className="fx-mirada-num">{i + 1}</span>
              <div>
                <button type="button" aria-label="Antes" disabled={i === 0} onClick={() => mover(i, i - 1)}>←</button>
                <button type="button" aria-label="Ajustar encuadre" title="Ajustar encuadre" onClick={() => alEncuadrar(id)}>⌖</button>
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
function RejillaFotos({ fotos, activa, bloqueada, alTocar }: { fotos: Foto[]; activa: (id: number) => boolean; bloqueada?: (id: number) => boolean; alTocar: (id: number) => void }) {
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
