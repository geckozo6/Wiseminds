"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { reducir } from "@/components/fx/reducir";
import { useOrdenArrastre } from "@/components/fx/useOrdenArrastre";
import { useScroll } from "@/components/fx/Marco";
import Solicitud, { hoy } from "@/components/fx/Solicitud";
import Link from "next/link";
import { fx, impresiones, plantilla, plantillas, precioPublico } from "@/lib/fotografos";

type Foto = { id: number; album: number | null; url: string; mini: string; portada: boolean; ancho: number; alto: number };
type Album = { id: number; nombre: string };
export type Datos = { vistaPrevia: boolean; mio?: boolean; perfil: Record<string, string>; fotos: Foto[]; albumes: Album[] };

const mxn = (v: number | string) => `${new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(Number(v))}`;

// Página pública del fotógrafo: /f/<slug>/ (o /fotografos/perfil/?u=<slug>). Se llena con los datos del panel
// y se dibuja con el diseño que eligió (?tpl= permite verla con otro diseño sin guardarlo, para la vista previa).
export default function PerfilPublico({ demo, mio }: { demo?: Datos; mio?: boolean }) {
  const [d, setD] = useState<Datos | null | undefined>(demo);
  const [tpl, setTpl] = useState<string | null>(null);
  const [editar, setEditar] = useState(false);
  useEffect(() => {
    if (demo) { setTpl(new URLSearchParams(location.search).get("tpl")); return; }
    const q = new URLSearchParams(location.search);
    const slug = q.get("u") ?? location.pathname.match(/^\/f\/([a-z0-9-]+)/)?.[1] ?? "";
    setTpl(q.get("tpl"));
    setEditar(q.get("editar") === "1");
    fetch(`/api/publico.php?u=${encodeURIComponent(slug)}`, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { setD(j); if (j) document.title = j.perfil.nombre; })
      .catch(() => setD(null));
  }, [demo]);

  if (d === undefined) return <p className="fx-wrap fx-muted fx-pad">Cargando…</p>;
  if (d === null) return <div className="fx-wrap fx-pad"><h1 className="fx-h1">Página no encontrada</h1></div>;
  const id = plantilla(tpl ?? d.perfil.plantilla).id;
  if (!demo) return <>
    <Pagina d={d} setD={setD} tpl={id} editar={!!d.mio && editar} salir={window.parent === window ? () => setEditar(false) : undefined} />
    {d.mio && !editar && <button type="button" className="tp-editar-btn" onClick={() => setEditar(true)}>✎ Editar mi página</button>}
  </>;
  return (
    <>
      <Pagina d={d} tpl={id} demo />
      <aside className="fx-demo-bar" aria-label="Diseños del ejemplo">
        <span className="fx-demo-tit">{mio ? <>Tu sitio, con lo que ya compartiste · <b>prueba los 5 diseños</b></> : <>Sitio de ejemplo · <b>prueba los 5 diseños</b></>}</span>
        <div role="tablist">
          {plantillas.map((x) => (
            <button key={x.id} role="tab" aria-selected={x.id === id} title={x.para} onClick={() => { setTpl(x.id); const q = new URLSearchParams(location.search); q.set("tpl", x.id); history.replaceState(null, "", `?${q}`); }}>
              <i style={{ background: x.fondo, borderColor: x.acento }} />{x.nombre}
            </button>
          ))}
        </div>
        <Link href="/fotografos/empezar/" className="fx-btn fx-btn-accent fx-btn-chico">{mio ? "Quiero activarlo →" : "Armar el mío →"}</Link>
      </aside>
    </>
  );
}

// Secciones que se pueden apagar (no todos toman reservas, por ejemplo). Impresiones se apaga con «venta».
const MODULOS: [string, string][] = [["reservas", "Reservas"], ["impresiones", "Impresiones"], ["sobre", "Sobre mí"], ["precios", "Precios"], ["whatsapp", "WhatsApp"], ["instagram", "Instagram"]];
const errFoto: Record<string, string> = { maximo: "Ya tienes 40 fotos: borra alguna para subir otra.", tipo: "Usa fotos JPG, PNG o WebP." };

// Texto que se edita ahí mismo (al salir del campo se guarda). Fuera del modo edición es texto normal.
function Editable({ valor, editar, guardar, vacio, multi, max, className, como = "span" }: {
  valor: string; editar: boolean; guardar: (v: string) => void; vacio: string; multi?: boolean; max: number; className?: string; como?: "span" | "p" | "h1";
}) {
  const Tag = como;
  if (!editar) return valor ? <Tag className={className}>{valor}</Tag> : null;
  return (
    <Tag className={`${className ?? ""} tp-editable`} contentEditable="plaintext-only" suppressContentEditableWarning data-vacio={vacio} role="textbox" aria-multiline={!!multi} aria-label={vacio}
      onKeyDown={(e) => { if (e.key === "Enter" && !multi) { e.preventDefault(); e.currentTarget.blur(); } if (e.key === "Escape") { e.currentTarget.textContent = valor; e.currentTarget.blur(); } }}
      onBlur={(e) => { const t = (e.currentTarget.textContent ?? "").trim().slice(0, max); if (t !== valor) guardar(t); }}>{valor}</Tag>
  );
}

function Pagina({ d, setD, tpl, demo, editar = false, salir }: { salir?: () => void; d: Datos; setD?: React.Dispatch<React.SetStateAction<Datos | null | undefined>>; tpl: string; demo?: boolean; editar?: boolean }) {
  const { perfil: p, fotos } = d;
  const portada = fotos.find((f) => f.portada) ?? fotos[0];
  const albumes = d.albumes.filter((a) => fotos.some((f) => f.album === a.id));
  const [album, setAlbum] = useState<number | 0>(0);
  const visibles = useMemo(() => fotos.filter((f) => (album ? f.album === album : f !== portada || fotos.length === 1)), [fotos, album, portada]);
  const [abierta, setAbierta] = useState<number | null>(null);
  const [reservar, setReservar] = useState(false);
  const [estado, setEstado] = useState("");
  const [orden, setOrden] = useState<Foto[] | null>(null);
  const subirRef = useRef<HTMLInputElement>(null);
  const ocultos = new Set((p.ocultos ?? "").split(",").filter(Boolean));
  const ver = (m: string) => (m === "impresiones" ? p.venta === "si" : !ocultos.has(m));
  const wa = ver("whatsapp") ? (p.whatsapp ?? "").replace(/\D/g, "") : "";
  const venta = p.venta === "si";
  const margen = Number(p.margen || 50);
  const abajo = useScroll();
  const ig = ver("instagram") && p.instagram ? (p.instagram.startsWith("@") ? p.instagram : `@${p.instagram}`) : "";
  const reservas = ver("reservas");

  // Avisa al panel (si la página está dentro de su vista previa) que algo cambió.
  const avisar = () => { if (window.parent !== window) window.parent.postMessage({ tipo: "wm-pagina" }, location.origin); };
  const guardar = async (campos: Record<string, string>) => {
    setEstado("Guardando…");
    const r = await fetch("/api/perfil.php", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(campos) }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    if (r?.ok && j?.perfil) { setD?.((x) => x && { ...x, perfil: { ...x.perfil, ...j.perfil } }); setEstado("Guardado ✓"); avisar(); } else setEstado("No se pudo guardar.");
  };
  const fotosAccion = async (campos: Record<string, string | Blob>) => {
    const f = new FormData();
    Object.entries(campos).forEach(([k, v]) => (v instanceof Blob ? f.append(k, v, "foto.jpg") : f.append(k, v)));
    const r = await fetch("/api/fotos.php", { method: "POST", body: f, credentials: "same-origin" }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    if (r?.ok && j?.fotos) { setD?.((x) => x && { ...x, fotos: j.fotos }); avisar(); return ""; }
    return errFoto[j?.error] ?? "No se pudo.";
  };
  const subir = async (lista: FileList | null) => {
    const archivos = [...(lista ?? [])].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    for (const [i, a] of archivos.entries()) {
      setEstado(`Subiendo ${i + 1} de ${archivos.length}…`);
      const e = await fotosAccion({ accion: "subir", ...(album ? { album: String(album) } : {}), foto: await reducir(a).catch(() => a) });
      if (e) { setEstado(e); return; }
    }
    if (archivos.length) setEstado("Listo ✓");
    if (subirRef.current) subirRef.current.value = "";
  };
  const modulo = (m: string, prender: boolean) => {
    if (m === "impresiones") return guardar({ venta: prender ? "si" : "" });
    const n = new Set(ocultos); if (prender) n.delete(m); else n.add(m);
    return guardar({ ocultos: [...n].join(",") });
  };
  const grid = orden ?? visibles;
  const { arrastrando, asa } = useOrdenArrastre(
    (de, a) => setOrden((o) => { const n = [...(o ?? visibles)]; const [x] = n.splice(de, 1); n.splice(a, 0, x); return n; }),
    () => setOrden((o) => { if (o) { const ids = [...(portada && !album && fotos.length > 1 ? [portada.id] : []), ...o.map((f) => f.id)]; const resto = fotos.filter((f) => !ids.includes(f.id)).map((f) => f.id); fotosAccion({ accion: "ordenar", ids: [...ids, ...resto].join(",") }).then((e) => setEstado(e || "Orden guardado ✓")); } return null; }),
  );
  const ocultar = (m: string, nombre: string) => editar && <button type="button" className="tp-sec-ocultar" onClick={() => modulo(m, false)}>Ocultar «{nombre}»</button>;
  const oculta = (m: string, nombre: string, ayuda: string) => editar && !ver(m) && <div className="tp-oculta"><span><b>«{nombre}» está oculta.</b> {ayuda}</span><button type="button" onClick={() => modulo(m, true)}>Mostrarla</button></div>;

  return (
    <div className={`tp tp-${tpl}${editar ? " tp-editando" : ""}`}>
      {d.vistaPrevia && !editar && <p className="fx-preview-bar">Vista previa: solo tú la ves hasta que la publiquemos.</p>}
      <header className={`tp-nav ${abajo ? "is-abajo" : ""}`}>
        <a href="#inicio" className="tp-marca">{p.nombre}</a>
        <nav aria-label="Secciones">
          <a href="#portafolio">Portafolio</a>
          {venta && <a href="#impresiones">Impresiones</a>}
          {ver("sobre") && <a href="#sobre-mi">Sobre mí</a>}
          {reservas ? <button className="tp-btn" onClick={() => setReservar(true)}>Reservar</button>
            : wa ? <a className="tp-btn" href={`https://wa.me/52${wa.slice(-10)}`} target="_blank" rel="noopener">Escríbeme</a> : null}
        </nav>
      </header>

      <section id="inicio" className="tp-hero">
        {portada && tpl !== "galeria" && <img className="tp-hero-img" src={portada.url} alt="" />}
        <div className="tp-hero-txt">
          {editar ? (
            <p className="tp-eyebrow"><Editable editar valor={p.especialidad ?? ""} vacio="Tu especialidad" max={60} guardar={(v) => guardar({ especialidad: v })} /> · <Editable editar valor={p.ciudad ?? ""} vacio="Tu ciudad" max={80} guardar={(v) => guardar({ ciudad: v })} /></p>
          ) : <p className="tp-eyebrow">{[p.especialidad, p.ciudad].filter(Boolean).join(" · ")}</p>}
          <Editable como="h1" className="tp-nombre" editar={editar} valor={p.nombre ?? ""} vacio="Tu nombre o estudio" max={80} guardar={(v) => v && guardar({ nombre: v })} />
          <Editable como="p" className="tp-frase" editar={editar} valor={p.frase ?? ""} vacio="Una frase que diga qué fotografías" max={140} guardar={(v) => guardar({ frase: v })} />
        </div>
      </section>

      <section id="portafolio" className="tp-portafolio">
        {albumes.length > 0 && (
          <div className="tp-albumes" role="tablist" aria-label="Álbumes">
            <button role="tab" aria-selected={album === 0} onClick={() => setAlbum(0)}>Todo</button>
            {albumes.map((a) => <button key={a.id} role="tab" aria-selected={album === a.id} onClick={() => setAlbum(a.id)}>{a.nombre}</button>)}
          </div>
        )}
        {editar && <p className="tp-editar-ayuda">{album ? "Estás viendo un álbum: lo que subas entra aquí. Para cambiar el orden, ve a «Todo»." : "Arrastra una foto para cambiar su lugar · ★ la hace portada · ✕ la quita."}</p>}
        <div className="tp-grid">
          {grid.map((f, i) => editar ? (
            <div key={f.id} data-orden={i} className={`tp-foto tp-foto-edita${arrastrando === i ? " is-arrastra" : ""}`} style={{ "--r": f.ancho / f.alto } as React.CSSProperties}>
              <div className="tp-foto-asa" {...(album ? {} : asa(i))}>
                <img src={tpl === "galeria" || tpl === "mosaico" ? f.mini : f.url} alt="" loading="lazy" width={f.ancho} height={f.alto} draggable={false} />
              </div>
              <span className="tp-foto-botones">
                <button type="button" title="Hacerla portada" aria-label="Hacerla portada" onClick={() => fotosAccion({ accion: "portada", id: String(f.id) }).then((e) => setEstado(e || "Portada lista ✓"))}>★</button>
                <button type="button" title="Quitar foto" aria-label="Quitar foto" onClick={() => confirm("¿Quitar esta foto de tu página?") && fotosAccion({ accion: "borrar", id: String(f.id) }).then((e) => setEstado(e || "Foto quitada"))}>✕</button>
              </span>
            </div>
          ) : (
            <button key={f.id} className="tp-foto" style={{ "--r": f.ancho / f.alto } as React.CSSProperties} onClick={() => setAbierta(i)} aria-label={`Ver foto ${i + 1}`}>
              <img src={tpl === "galeria" || tpl === "mosaico" ? f.mini : f.url} alt="" loading="lazy" width={f.ancho} height={f.alto} />
            </button>
          ))}
          {editar && fotos.length < 40 && (
            <label className="tp-foto tp-foto-nueva">
              <input ref={subirRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => subir(e.target.files)} />
              <span>＋<b>Agregar fotos</b><small>{fotos.length} de 40</small></span>
            </label>
          )}
        </div>
        {visibles.length === 0 && !editar && <p className="tp-vacio">Aún no hay fotos en esta sección.</p>}
      </section>

      {venta ? (
        <section id="impresiones" className="tp-seccion tp-impresiones">
          {ocultar("impresiones", "Impresiones")}
          <div>
            <p className="tp-eyebrow">Impresiones</p>
            <h2 className="tp-h2">Llévate una foto a casa</h2>
            <p className="tp-texto">Elige cualquier foto del portafolio y pídela impresa o enmarcada. La imprimimos en laboratorio y te llega a domicilio.</p>
            <span className="fx-ejemplo">Maqueta · precios de ejemplo</span>
          </div>
          <ul className="tp-formatos" data-ejemplo>
            {impresiones.map((m) => (
              <li key={m.id}><span>{m.formato}<small>{m.medida}</small></span><b>{mxn(precioPublico(m.base, margen))}</b></li>
            ))}
          </ul>
        </section>
      ) : oculta("impresiones", "Impresiones", "Si vendes tus fotos impresas, muéstrala.")}

      {ver("sobre") ? (
        <section id="sobre-mi" className="tp-seccion tp-sobre">
          {ocultar("sobre", "Sobre mí")}
          <div>
            <p className="tp-eyebrow">Sobre mí</p>
            <Editable como="p" className="tp-texto tp-texto-lg" editar={editar} multi valor={p.descripcion ?? ""} vacio="Cuenta tu estilo y cómo trabajas: qué sesiones haces, cuánto duran, qué entregas." max={1500} guardar={(v) => guardar({ descripcion: v })} />
          </div>
          <dl className="tp-datos">
            {ver("precios") && (p.precio || editar) && <div><dt>Sesiones desde</dt><dd data-ejemplo={demo ? "" : undefined}>{editar ? <>$<Editable editar valor={p.precio ?? ""} vacio="0" max={8} guardar={(v) => guardar({ precio: v.replace(/\D/g, "") })} /> MXN</> : <>{mxn(p.precio)} MXN</>}</dd></div>}
            {ver("precios") && reservas && p.anticipo && <div><dt>Anticipo para apartar</dt><dd>{p.anticipo}</dd></div>}
            {p.ciudad && <div><dt>Ciudad</dt><dd>{p.ciudad}</dd></div>}
            {ig && <div><dt>Instagram</dt><dd><a href={`https://instagram.com/${ig.slice(1)}`} target="_blank" rel="noopener">{ig}</a></dd></div>}
          </dl>
          <div className="tp-cta">
            {reservas && <button className="tp-btn tp-btn-lg" onClick={() => setReservar(true)}>Reservar una sesión</button>}
            {wa && <a className={reservas ? "tp-link" : "tp-btn tp-btn-lg"} href={`https://wa.me/52${wa.slice(-10)}`} target="_blank" rel="noopener">{reservas ? "o escríbeme por WhatsApp" : "Escríbeme por WhatsApp"}</a>}
          </div>
        </section>
      ) : oculta("sobre", "Sobre mí", "Ahí va tu estilo, tus precios y cómo contactarte.")}

      <footer className="tp-pie">
        <span>© {new Date().getFullYear()} {p.nombre}</span>
        <a href="/fotografos/">Página hecha con {fx.name}</a>
      </footer>

      {editar && (
        <aside className="tp-editor-barra" aria-label="Editar tu página">
          <span className="tp-editor-t"><b>✎ Editando tu página</b><small>{estado || "Toca cualquier texto para cambiarlo. Se guarda solo."}</small></span>
          <div className="tp-editor-mods" role="group" aria-label="Secciones">
            {MODULOS.map(([k, t]) => <button key={k} type="button" aria-pressed={ver(k)} onClick={() => modulo(k, !ver(k))}>{ver(k) ? "✓ " : ""}{t}</button>)}
          </div>
          {salir && <button type="button" className="tp-editor-salir" onClick={salir}>Ver como visitante</button>}
        </aside>
      )}

      {reservar && <Reservar slug={p.slug} nombre={p.nombre} anticipo={p.anticipo} demo={demo} cerrar={() => setReservar(false)} />}
      {abierta !== null && visibles[abierta] && (
        <Visor fotos={visibles} i={abierta} setI={setAbierta} venta={venta} margen={margen} />
      )}
    </div>
  );
}

function Visor({ fotos, i, setI, venta, margen }: { fotos: Foto[]; i: number; setI: (n: number | null) => void; venta: boolean; margen: number }) {
  const f = fotos[i];
  const [formato, setFormato] = useState(impresiones[1].id);
  const mover = useCallback((k: number) => setI((i + k + fotos.length) % fotos.length), [i, fotos.length, setI]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setI(null);
      if (e.key === "ArrowRight") mover(1);
      if (e.key === "ArrowLeft") mover(-1);
    };
    addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", tecla); document.body.style.overflow = ""; };
  }, [mover, setI]);
  const m = impresiones.find((x) => x.id === formato)!;
  // Aviso honesto de resolución: a 150 ppp, cuántos cm aguanta el lado largo de la foto.
  const cmMax = Math.round((Math.max(f.ancho, f.alto) / 150) * 2.54);
  const cmPide = Number(m.medida.match(/(\d+) cm$/)?.[1] ?? 0);
  return (
    <div className={`tp-visor ${venta ? "con-venta" : ""}`} role="dialog" aria-modal="true" aria-label="Foto">
      <button className="tp-visor-x" onClick={() => setI(null)} aria-label="Cerrar">✕</button>
      <div className="tp-visor-foto">
        <img src={f.url} alt="" />
        {fotos.length > 1 && <>
          <button className="tp-visor-nav is-prev" onClick={() => mover(-1)} aria-label="Anterior">‹</button>
          <button className="tp-visor-nav is-next" onClick={() => mover(1)} aria-label="Siguiente">›</button>
        </>}
      </div>
      {venta && (
        <aside className="tp-visor-venta" data-ejemplo>
          <p className="tp-eyebrow">Llévala impresa</p>
          <div className="tp-opciones">
            {impresiones.map((x) => (
              <label key={x.id} className={x.id === formato ? "is-on" : ""}>
                <input type="radio" name="formato" checked={x.id === formato} onChange={() => setFormato(x.id)} />
                <span>{x.formato}<small>{x.medida}</small></span>
                <b>{mxn(precioPublico(x.base, margen))}</b>
              </label>
            ))}
          </div>
          {cmPide > cmMax && <p className="tp-aviso">Esta foto rinde bien hasta unos {cmMax} cm de lado largo. Para {m.medida} conviene pedir el archivo original al fotógrafo.</p>}
          <button className="tp-btn tp-btn-lg" disabled>Pedir impresión · próximamente</button>
          <p className="tp-nota">Maqueta: precios de ejemplo, aún no se aceptan pedidos.</p>
        </aside>
      )}
    </div>
  );
}

const horasDia = Array.from({ length: 14 }, (_, i) => `${i + 7}:00`);

function Reservar({ slug, nombre, anticipo, demo, cerrar }: { slug: string; nombre: string; anticipo: string; demo?: boolean; cerrar: () => void }) {
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("10:00");
  const [horas, setHoras] = useState(2);
  const [sesion, setSesion] = useState("");
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
    addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", tecla); document.body.style.overflow = ""; };
  }, [cerrar]);
  return (
    <div className="tp-modal" role="dialog" aria-modal="true" aria-labelledby="reservar-t" onClick={(e) => e.target === e.currentTarget && cerrar()}>
      <div className="tp-modal-caja">
        <button className="tp-modal-x" onClick={cerrar} aria-label="Cerrar">✕</button>
        <p className="tp-eyebrow">Solicitud de reserva</p>
        <h2 id="reservar-t" className="tp-h2">Sesión con {nombre}</h2>
        <Solicitud
          extra={<>
            <div className="fx-book-row">
              <label>Fecha<input type="date" required min={hoy()} value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
              <label>Hora<select value={hora} onChange={(e) => setHora(e.target.value)}>{horasDia.map((h) => <option key={h}>{h}</option>)}</select></label>
            </div>
            <div className="fx-book-row">
              <label>Duración<select value={horas} onChange={(e) => setHoras(Number(e.target.value))}>{[1, 2, 3, 4, 6, 8].map((h) => <option key={h} value={h}>{h} h</option>)}</select></label>
              <label>Tipo de sesión<input value={sesion} onChange={(e) => setSesion(e.target.value)} placeholder="Retrato, pareja, producto…" /></label>
            </div>
          </>}
          datos={() => demo ? "Es un ejemplo: en tu sitio, esta solicitud te llega por correo y la confirmas desde tu panel." : (fecha ? { tipo: "sesion", u: slug, fecha, hora, horas, sesion } : "Elige una fecha.")}
          listo={`${nombre} revisa su agenda y te confirma por correo.${anticipo ? ` Para apartar se pide ${anticipo} de anticipo.` : ""}`}
        />
      </div>
    </div>
  );
}
