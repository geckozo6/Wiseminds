"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useScroll } from "@/components/fx/Marco";
import Solicitud, { hoy } from "@/components/fx/Solicitud";
import Link from "next/link";
import { fx, impresiones, plantilla, plantillas, precioPublico } from "@/lib/fotografos";

type Foto = { id: number; album: number | null; url: string; mini: string; portada: boolean; ancho: number; alto: number };
type Album = { id: number; nombre: string };
export type Datos = { vistaPrevia: boolean; perfil: Record<string, string>; fotos: Foto[]; albumes: Album[] };

const mxn = (v: number | string) => `${new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(Number(v))}`;

// Página pública del fotógrafo: /f/<slug>/ (o /fotografos/perfil/?u=<slug>). Se llena con los datos del panel
// y se dibuja con el diseño que eligió (?tpl= permite verla con otro diseño sin guardarlo, para la vista previa).
export default function PerfilPublico({ demo, mio }: { demo?: Datos; mio?: boolean }) {
  const [d, setD] = useState<Datos | null | undefined>(demo);
  const [tpl, setTpl] = useState<string | null>(null);
  useEffect(() => {
    if (demo) { setTpl(new URLSearchParams(location.search).get("tpl")); return; }
    const q = new URLSearchParams(location.search);
    const slug = q.get("u") ?? location.pathname.match(/^\/f\/([a-z0-9-]+)/)?.[1] ?? "";
    setTpl(q.get("tpl"));
    fetch(`/api/publico.php?u=${encodeURIComponent(slug)}`, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { setD(j); if (j) document.title = j.perfil.nombre; })
      .catch(() => setD(null));
  }, [demo]);

  if (d === undefined) return <p className="fx-wrap fx-muted fx-pad">Cargando…</p>;
  if (d === null) return <div className="fx-wrap fx-pad"><h1 className="fx-h1">Página no encontrada</h1></div>;
  const id = plantilla(tpl ?? d.perfil.plantilla).id;
  if (!demo) return <Pagina d={d} tpl={id} />;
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

function Pagina({ d, tpl, demo }: { d: Datos; tpl: string; demo?: boolean }) {
  const { perfil: p, fotos } = d;
  const portada = fotos.find((f) => f.portada) ?? fotos[0];
  const albumes = d.albumes.filter((a) => fotos.some((f) => f.album === a.id));
  const [album, setAlbum] = useState<number | 0>(0);
  const visibles = useMemo(() => fotos.filter((f) => (album ? f.album === album : f !== portada || fotos.length === 1)), [fotos, album, portada]);
  const [abierta, setAbierta] = useState<number | null>(null);
  const [reservar, setReservar] = useState(false);
  const wa = (p.whatsapp ?? "").replace(/\D/g, "");
  const venta = p.venta === "si";
  const margen = Number(p.margen || 50);
  const abajo = useScroll();
  const ig = p.instagram ? (p.instagram.startsWith("@") ? p.instagram : `@${p.instagram}`) : "";

  return (
    <div className={`tp tp-${tpl}`}>
      {d.vistaPrevia && <p className="fx-preview-bar">Vista previa: solo tú la ves hasta que la publiquemos.</p>}
      <header className={`tp-nav ${abajo ? "is-abajo" : ""}`}>
        <a href="#inicio" className="tp-marca">{p.nombre}</a>
        <nav aria-label="Secciones">
          <a href="#portafolio">Portafolio</a>
          {venta && <a href="#impresiones">Impresiones</a>}
          <a href="#sobre-mi">Sobre mí</a>
          <button className="tp-btn" onClick={() => setReservar(true)}>Reservar</button>
        </nav>
      </header>

      <section id="inicio" className="tp-hero">
        {portada && tpl !== "galeria" && <img className="tp-hero-img" src={portada.url} alt="" />}
        <div className="tp-hero-txt">
          <p className="tp-eyebrow">{[p.especialidad, p.ciudad].filter(Boolean).join(" · ")}</p>
          <h1 className="tp-nombre">{p.nombre}</h1>
          {p.frase && <p className="tp-frase">{p.frase}</p>}
        </div>
      </section>

      <section id="portafolio" className="tp-portafolio">
        {albumes.length > 0 && (
          <div className="tp-albumes" role="tablist" aria-label="Álbumes">
            <button role="tab" aria-selected={album === 0} onClick={() => setAlbum(0)}>Todo</button>
            {albumes.map((a) => <button key={a.id} role="tab" aria-selected={album === a.id} onClick={() => setAlbum(a.id)}>{a.nombre}</button>)}
          </div>
        )}
        <div className="tp-grid">
          {visibles.map((f, i) => (
            <button key={f.id} className="tp-foto" style={{ "--r": f.ancho / f.alto } as React.CSSProperties} onClick={() => setAbierta(i)} aria-label={`Ver foto ${i + 1}`}>
              <img src={tpl === "galeria" || tpl === "mosaico" ? f.mini : f.url} alt="" loading="lazy" width={f.ancho} height={f.alto} />
            </button>
          ))}
        </div>
        {visibles.length === 0 && <p className="tp-vacio">Aún no hay fotos en esta sección.</p>}
      </section>

      {venta && (
        <section id="impresiones" className="tp-seccion tp-impresiones">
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
      )}

      <section id="sobre-mi" className="tp-seccion tp-sobre">
        <div>
          <p className="tp-eyebrow">Sobre mí</p>
          <p className="tp-texto tp-texto-lg">{p.descripcion}</p>
        </div>
        <dl className="tp-datos">
          {p.precio && <div><dt>Sesiones desde</dt><dd data-ejemplo={demo ? "" : undefined}>{mxn(p.precio)} MXN</dd></div>}
          {p.anticipo && <div><dt>Anticipo para apartar</dt><dd>{p.anticipo}</dd></div>}
          {p.ciudad && <div><dt>Ciudad</dt><dd>{p.ciudad}</dd></div>}
          {ig && <div><dt>Instagram</dt><dd><a href={`https://instagram.com/${ig.slice(1)}`} target="_blank" rel="noopener">{ig}</a></dd></div>}
        </dl>
        <div className="tp-cta">
          <button className="tp-btn tp-btn-lg" onClick={() => setReservar(true)}>Reservar una sesión</button>
          {wa && <a className="tp-link" href={`https://wa.me/52${wa.slice(-10)}`} target="_blank" rel="noopener">o escríbeme por WhatsApp</a>}
        </div>
      </section>

      <footer className="tp-pie">
        <span>© {new Date().getFullYear()} {p.nombre}</span>
        <a href="/fotografos/">Página hecha con {fx.name}</a>
      </footer>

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
