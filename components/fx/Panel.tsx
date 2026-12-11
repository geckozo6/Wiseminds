"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { impresiones, margenes, plantilla, plantillas, precioPublico } from "@/lib/fotografos";
import { revisarTexto, sector } from "@/lib/sitiolisto";
import { reducir } from "./reducir";
import MisSpots from "./MisSpots";
import MiNivel from "./MiNivel";
import { IR_NOVEDADES, Novedades } from "./Avisos";
import MisRutas from "./MisRutas";
import MiPerfil from "./MiPerfil";
import ResumenCuenta from "./ResumenCuenta";

type Perfil = Record<string, string>;
type Foto = { id: number; album: number | null; url: string; mini: string; portada: boolean; ancho: number; alto: number };
type Album = { id: number; nombre: string };
type Servicio = { estado: string; nombre: string; slug: string };
type Yo = { correo: string; estado: string; sector: string; panel: boolean; publico: boolean; perfil: Perfil; fotos: Foto[]; albumes: Album[];
  servicios: { fotografos?: Servicio; locaciones?: Servicio } };

const mxn = (v: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(v);

const api = (ruta: string, init?: RequestInit) => fetch(`/api/${ruta}`, { credentials: "same-origin", ...init });
const json = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const errores: Record<string, string> = {
  slug: "La dirección solo admite minúsculas, números y guiones (3 a 40).",
  slug_ocupado: "Esa dirección ya la usa alguien más.",
  precio: "El precio va en números, sin signos.",
  maximo: "Llegaste al máximo de 40 fotos.",
  tipo: "Solo fotos JPG, PNG o WebP.",
  margen: "El margen va en números, de 0 a 300.",
};

export default function Panel() {
  const [yo, setYo] = useState<Yo | null | undefined>(undefined);
  const [error, setError] = useState("");

  const cargar = async () => {
    const r = await api("yo.php").catch(() => null);
    setYo(r && r.ok ? await r.json() : null);
  };
  useEffect(() => {
    if (new URLSearchParams(location.search).get("error") === "enlace") setError("El enlace venció o ya se usó. Pide uno nuevo.");
    cargar();
  }, []);

  if (yo === undefined) return <p className="fx-muted">Cargando…</p>;
  if (yo === null) return <Entrar aviso={error} />;
  return <Cuenta yo={yo} setYo={setYo} />;
}

function Entrar({ aviso }: { aviso: string }) {
  const [correo, setCorreo] = useState("");
  const [listo, setListo] = useState(false);
  const [error, setError] = useState(aviso);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const r = await api("acceso.php", json({ correo })).catch(() => null);
    if (r?.ok) setListo(true);
    else setError("No se pudo enviar. Intenta de nuevo en un momento.");
  };
  return (
    <div className="fx-acceso">
      <div className="fx-login">
        <p className="fx-eyebrow">Miembros de Hora Dorada</p>
        <h1 className="fx-h1">Entra a <em>tu cuenta</em></h1>
        {listo ? (
          <p className="fx-lead fx-lead-dark" role="status">Si tu correo está registrado, te llegó un enlace para entrar. Vence en 15 minutos. Revisa también tu carpeta de spam.</p>
        ) : (
          <form onSubmit={enviar} className="fx-book">
            <p className="fx-muted">Escribe el correo con el que te registraste y te mandamos un enlace para entrar, sin contraseña.</p>
            <label>Correo<input type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} autoComplete="email" /></label>
            {error && <p className="q-alert" role="alert">{error}</p>}
            <button type="submit" className="fx-btn fx-btn-accent">Enviarme el enlace</button>
          </form>
        )}
        <p className="fx-muted fx-small">Para volver después, recuerda: <b>wiseminds.mx/panel</b></p>
      </div>
      <aside className="fx-acceso-info">
        <h2>Una sola cuenta para todo</h2>
        <p className="fx-muted fx-small">Con tu correo entras a todo lo que tienes en Hora Dorada: tus spots y tu perfil, tu página de fotógrafo y tu espacio en renta.</p>
        <div className="fx-acceso-op">
          <span className="fx-sello">Comunidad</span>
          <p>Todos los miembros: compartes spots y fotos con tu crédito, y conectas tus redes. ¿No tienes cuenta? <Link href="/fotografos/spots/agregar/">Créala aquí</Link>.</p>
        </div>
        <div className="fx-acceso-op fx-para-foto">
          <span className="fx-sello">Tu página</span>
          <p>Si contrataste tu sitio: editas tu página, subes fotos y álbumes, eliges diseño, respondes reservas y activas impresiones.</p>
        </div>
        <div className="fx-acceso-op fx-para-dueno">
          <span className="fx-sello">Tu espacio</span>
          <p>Todavía no hay panel para quien renta su espacio. Las solicitudes de reserva te llegan por correo y las confirmamos contigo.</p>
        </div>
        <p className="fx-muted fx-small">¿Quieres sumar algo? <Link href="/fotografos/empezar/">Arma tu sitio de fotógrafo</Link> o <Link href="/fotografos/publicar-locacion/">renta tu espacio</Link>.</p>
      </aside>
    </div>
  );
}

function Cuenta({ yo, setYo }: { yo: Yo; setYo: (y: Yo | null) => void }) {
  const inicial = (typeof location !== "undefined" && new URLSearchParams(location.search).get("tab")) as Tab | null;
  // La campanita lleva a #novedades: abre la pestaña de nivel, donde está la lista completa.
  const porHash = typeof location !== "undefined" && location.hash === "#novedades" ? "nivel" : null;
  const libres: Tab[] = ["resumen", "rutas", "spots", "miperfil", "nivel"];
  // Fotos, Diseño e Impresiones viven dentro de «Mi página»: sus ligas viejas (?tab=fotos…) abren esa sección.
  const ini: Tab = porHash ?? (inicial && (yo.panel || libres.includes(inicial)) ? inicial : "resumen");
  const [tab, setTabE] = useState<Tab>(SECCIONES[ini] ? "perfil" : ini);
  const [seccion, setSeccion] = useState<Seccion | null>(SECCIONES[ini] && ini !== "perfil" ? SECCIONES[ini] : null);
  // La pestaña queda en la URL (?tab=) para volver a ella al recargar o con «atrás».
  useEffect(() => {
    const ir = () => setTabE("nivel");
    addEventListener(IR_NOVEDADES, ir);
    return () => removeEventListener(IR_NOVEDADES, ir);
  }, []);
  const setTab = (t: Tab) => {
    const sec = t !== "perfil" ? SECCIONES[t] : undefined;
    const destino: Tab = SECCIONES[t] ? "perfil" : t;
    setSeccion(sec ?? null); setTabE(destino);
    const u = new URL(location.href); u.searchParams.set("tab", sec ?? destino); u.hash = ""; history.replaceState(null, "", u);
  };
  const salir = async () => { await api("salir.php", json({})); setYo(null); };
  const enlace = yo.panel && yo.perfil.slug ? `/f/${yo.perfil.slug}/` : "";
  const tabs: [Tab, string, number?][] = yo.panel
    ? [["resumen", "Resumen"], ["perfil", "Mi página"], ["reservas", "Reservas"], ["miperfil", "Perfil y redes"], ["spots", "Spots"], ["rutas", "Rutas"], ["nivel", "Mi nivel"]]
    : [["resumen", "Resumen"], ["spots", "Mis spots"], ["rutas", "Mis rutas"], ["nivel", "Mi nivel"], ["miperfil", "Perfil y redes"]];
  return (
    <div>
      <div className="fx-detail-head">
        <div>
          <p className="fx-eyebrow">{yo.correo}</p>
          <h1 className="fx-h1">{yo.perfil.nombre || "Tu cuenta"}</h1>
        </div>
        <div className="fx-detail-actions">
          {enlace && <a className="fx-btn fx-btn-ghost" href={`/fotografos/perfil/?u=${yo.perfil.slug}`} target="_blank">{yo.publico ? "Ver mi página" : "Vista previa"}</a>}
          <button className="fx-btn fx-btn-ghost" onClick={salir}>Salir</button>
        </div>
      </div>
      {/* Arriba solo lo nuevo (si hay); la lista completa y el nivel viven en su pestaña, para llegar rápido al menú. */}
      {tab !== "nivel" && <Novedades soloNuevos alVerTodo={() => setTab("nivel")} />}
      <div className="fx-tabs fx-tabs-panel" role="tablist">
        {tabs.map(([id, txt, n]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{txt}{n !== undefined && <span>{n}</span>}</button>
        ))}
      </div>
      {tab === "nivel" && <MiNivel />}
      {tab === "rutas" && <MisRutas />}
      {tab === "spots" && <MisSpots abrirForm={typeof location !== "undefined" && location.search.includes("nuevo=1")} />}
      {tab === "resumen" && <ResumenCuenta servicios={yo.servicios ?? {}} panel={yo.panel} venta={yo.perfil.venta === "si"} ir={setTab} pagina={yo.panel ? {
        publico: yo.publico, listo: !!yo.perfil.listo, slug: yo.perfil.slug, faltan: pasosPagina(yo).filter(([ok], i) => !ok && i !== 5).length,
        portada: (yo.fotos.find((f) => f.portada) ?? yo.fotos[0])?.mini ?? "", fotos: yo.fotos.length,
      } : undefined} />}
      {tab === "reservas" && <Reservas />}
      {tab === "miperfil" && <MiPerfil />}
      {yo.panel && tab === "perfil" && <MiPagina key={seccion ?? ""} yo={yo} setYo={setYo} abrir={seccion} />}
    </div>
  );
}

type Tab = "resumen" | "reservas" | "perfil" | "miperfil" | "fotos" | "diseno" | "impresiones" | "spots" | "rutas" | "nivel";

// Guarda solo algunos campos del perfil (diseño, venta, margen) sin tocar el resto.
async function guardarPerfil(yo: Yo, setYo: (y: Yo) => void, cambios: Perfil): Promise<string> {
  const r = await api("perfil.php", json({ ...yo.perfil, ...cambios })).catch(() => null);
  const d = r ? await r.json().catch(() => ({})) : {};
  if (r?.ok) { setYo({ ...yo, perfil: d.perfil }); return "Guardado ✓"; }
  return errores[d.error] ?? "No se pudo guardar.";
}

// Vista previa de su página dentro del panel (misma página pública, en un iframe).
function Vista({ slug, tpl, alto = 640, rev = 0 }: { slug: string; tpl?: string; alto?: number; rev?: number }) {
  if (!slug) return <p className="fx-empty">Elige la dirección de tu página en <b>Datos de tu página</b> para ver la vista previa.</p>;
  return (
    <div className="fx-vista">
      <div className="fx-vista-bar"><i /><i /><i /><span>wiseminds.mx/f/{slug}/</span></div>
      <iframe key={`${tpl}-${rev}`} title="Vista previa de tu página" src={`/fotografos/perfil/?u=${slug}${tpl ? `&tpl=${tpl}` : ""}`} style={{ height: alto }} />
    </div>
  );
}

type Seccion = "datos" | "fotos" | "diseno" | "impresiones";
const SECCIONES: Record<string, Seccion> = { perfil: "datos", fotos: "fotos", diseno: "diseno", impresiones: "impresiones" };

// Lo que le falta a su página para poder publicarla; cada paso abre la sección donde se llena.
function pasosPagina(yo: Yo): [boolean, string, Seccion][] {
  const p = yo.perfil;
  return [
    [!!(p.nombre && p.slug && p.especialidad && p.ciudad), "Nombre, dirección, especialidad y ciudad", "datos"],
    [(p.descripcion ?? "").length >= 80, "Descripción de tu estilo (80 caracteres o más)", "datos"],
    [!!p.whatsapp, "WhatsApp para que te escriban", "datos"],
    [yo.fotos.length >= 6, `Al menos 6 fotos (llevas ${yo.fotos.length})`, "fotos"],
    [yo.fotos.some((f) => f.portada), "Foto de portada", "fotos"],
    [yo.albumes.length > 0, "Tus fotos ordenadas en álbumes (opcional)", "fotos"],
    [!!p.plantilla, `Elegir tu diseño (ahora usa ${plantilla(p.plantilla).nombre})`, "diseno"],
  ];
}

// «Mi página»: todo en un lugar. Arriba el estado y lo que falta; abajo cada parte en su caja plegable;
// a la derecha la vista previa, que se recarga al guardar y muestra el diseño que estás probando.
function MiPagina({ yo, setYo, abrir }: { yo: Yo; setYo: (y: Yo) => void; abrir: Seccion | null }) {
  const p = yo.perfil;
  const [abiertas, setAbiertas] = useState<Set<Seccion>>(new Set(abrir ? [abrir] : []));
  const [tpl, setTpl] = useState<string | undefined>(undefined);
  const [rev, setRev] = useState(0);
  const [aviso, setAviso] = useState("");
  const [todos, setTodos] = useState(false);
  const primera = useRef(true);
  useEffect(() => { if (primera.current) { primera.current = false; return; } setRev((r) => r + 1); }, [yo]);
  useEffect(() => { if (abrir) document.getElementById(`mp-${abrir}`)?.scrollIntoView({ block: "start" }); }, [abrir]);
  const pasos = pasosPagina(yo);
  const hechos = pasos.filter(([ok]) => ok).length;
  const faltan = pasos.filter(([ok]) => !ok);
  const minimos = pasos[0][0] && pasos[1][0] && pasos[3][0];
  const ir = (s: Seccion) => {
    setAbiertas((a) => new Set(a).add(s));
    requestAnimationFrame(() => document.getElementById(`mp-${s}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const plegar = (s: Seccion, abierta: boolean) => setAbiertas((a) => { const n = new Set(a); if (abierta) n.add(s); else n.delete(s); return n; });
  const listo = async () => {
    setAviso("Enviando…");
    const r = await api("listo.php", json({})).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) { setYo({ ...yo, perfil: d.perfil }); setAviso(""); }
    else setAviso(d.error === "incompleto" ? `Antes de publicar falta: ${d.falta.join(", ")}.` : "No se pudo enviar. Intenta de nuevo.");
  };
  const r = 22, c = 2 * Math.PI * r;
  const enAlbum = yo.fotos.filter((f) => f.album !== null).length;
  const secciones: [Seccion, string, string, React.ReactNode][] = [
    ["datos", "Datos de tu página", [p.nombre, p.especialidad, p.ciudad].filter(Boolean).join(" · ") || "Nombre, estilo, precios y contacto", <EditarPerfil key="d" yo={yo} setYo={setYo} />],
    ["fotos", "Fotos y álbumes", `${yo.fotos.length} de 40 fotos${yo.albumes.length ? ` · ${yo.albumes.length} álbum${yo.albumes.length === 1 ? "" : "es"}${enAlbum < yo.fotos.length ? ` · ${yo.fotos.length - enAlbum} sin álbum` : ""}` : ""}`, <Fotos key="f" yo={yo} setYo={setYo} />],
    ["diseno", "Diseño", `${plantilla(p.plantilla).nombre}${tpl && tpl !== plantilla(p.plantilla).id ? ` · probando ${plantilla(tpl).nombre}` : ""}`, <Diseno key="t" yo={yo} setYo={setYo} alProbar={setTpl} />],
    ["impresiones", "Vender impresiones", p.venta === "si" ? `Activado · tu ganancia ${p.margen || 50} %` : "Sin activar", <Impresiones key="i" yo={yo} setYo={setYo} />],
  ];
  return (
    <div className="fx-mp">
      <div className="fx-mp-col">
        <section className="fx-rc-caja fx-mp-estado" aria-label="Estado de tu página">
          <div className="fx-rc-perfil-cab">
            <span className="fx-rc-aro" aria-hidden="true">
              <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r={r} /><circle cx="26" cy="26" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - hechos / pasos.length)} /></svg>
              <b>{hechos}/{pasos.length}</b>
            </span>
            <div>
              <h2 className="fx-h4">Tu página <em className={`fx-mp-pill${yo.publico ? " is-on" : p.listo ? " is-rev" : ""}`}>{yo.publico ? "Publicada" : p.listo ? "En revisión" : "Aún no publicada"}</em></h2>
              <span className="fx-muted fx-small">wiseminds.mx/f/{p.slug || "tu-nombre"}/</span>
            </div>
          </div>
          {yo.publico ? (
            <a className="fx-btn fx-btn-accent fx-mp-cta" href={`/f/${p.slug}/`} target="_blank">Abrir mi página ↗</a>
          ) : p.listo ? (
            <p className="fx-listo" role="status">✓ Nos avisaste que está lista. La revisamos y te escribimos al publicarla. Puedes seguir haciendo cambios.</p>
          ) : (
            <>
              <button className="fx-btn fx-btn-accent fx-mp-cta" onClick={listo} disabled={!minimos}>Mi página está lista: publícala</button>
              <p className="fx-muted fx-small" role="status">{aviso || (minimos ? "La revisamos y te avisamos por correo cuando esté en línea." : "Se activa con nombre, descripción y al menos 6 fotos.")}</p>
            </>
          )}
          {faltan.length > 0 && <>
            <p className="fx-muted fx-small fx-mp-falta">{yo.publico ? "Para que luzca todavía mejor:" : "Lo que le falta:"}</p>
            <ul className="fx-rc-pasos">
              {(todos ? faltan : faltan.slice(0, 3)).map(([, txt, s]) => <li key={txt}><button type="button" onClick={() => ir(s)}><span>{txt}</span><i aria-hidden="true">→</i></button></li>)}
            </ul>
            {faltan.length > 3 && <button type="button" className="fx-rc-acc fx-mp-mas" onClick={() => setTodos(!todos)}>{todos ? "Ver menos" : `Ver ${faltan.length - 3} más`}</button>}
          </>}
          {hechos > 0 && faltan.length > 0 && <p className="fx-rc-listos fx-small">✓ {hechos} {hechos === 1 ? "cosa lista" : "cosas listas"}</p>}
        </section>
        {secciones.map(([k, t, sub, cuerpo]) => (
          <details key={k} id={`mp-${k}`} className="fx-rc-caja fx-mp-sec" open={abiertas.has(k)} onToggle={(e) => plegar(k, e.currentTarget.open)}>
            <summary><span><b>{t}</b><small>{sub}</small></span><i aria-hidden="true" /></summary>
            {abiertas.has(k) && <div className="fx-mp-cuerpo">{cuerpo}</div>}
          </details>
        ))}
      </div>
      <aside className="fx-mp-vista" aria-label="Vista previa">
        <Vista slug={p.slug} tpl={tpl} rev={rev} alto={720} />
      </aside>
    </div>
  );
}

function Diseno({ yo, setYo, alProbar }: { yo: Yo; setYo: (y: Yo) => void; alProbar: (t: string) => void }) {
  const actual = plantilla(yo.perfil.plantilla).id;
  const [elegida, setElegida] = useState(actual);
  const [estado, setEstado] = useState("");
  return (
    <div className="fx-diseno">
      <div>
        <p className="fx-muted">Toca un diseño y lo ves al lado con tus fotos. Tus fotos y textos no cambian.</p>
        <div className="fx-plantillas" role="radiogroup" aria-label="Diseño">
          {plantillas.map((t) => (
            <button key={t.id} role="radio" aria-checked={elegida === t.id} className={`fx-plantilla ${elegida === t.id ? "is-on" : ""}`} onClick={() => { setElegida(t.id); alProbar(t.id); setEstado(""); }}>
              <span className={`fx-mini-tpl mt-${t.id}`} style={{ background: t.fondo, color: t.tinta }} aria-hidden>
                <i style={{ background: t.acento }} /><em /><em /><em /><em /><em /><em />
              </span>
              <b>{t.nombre}{t.id === actual && <small> · actual</small>}</b>
              <span className="fx-small fx-muted">{t.para}</span>
            </button>
          ))}
        </div>
        <div className="fx-form-actions">
          <button className="fx-btn fx-btn-accent" disabled={elegida === actual} onClick={async () => { setEstado("Guardando…"); setEstado(await guardarPerfil(yo, setYo, { plantilla: elegida })); }}>Usar este diseño</button>
          <span className="fx-muted" role="status">{estado}</span>
        </div>
      </div>
    </div>
  );
}

function Impresiones({ yo, setYo }: { yo: Yo; setYo: (y: Yo) => void }) {
  const [venta, setVenta] = useState(yo.perfil.venta === "si");
  const [margen, setMargen] = useState(Number(yo.perfil.margen || 50));
  const [estado, setEstado] = useState("");
  return (
    <div className="fx-impresiones">
      <div className="q-note"><b>Maqueta.</b> Así funcionará la venta de impresiones; los precios son de ejemplo y todavía no se aceptan pedidos ni pagos.</div>
      <label className="fx-switch">
        <input type="checkbox" checked={venta} onChange={(e) => setVenta(e.target.checked)} />
        <span><b>Vender impresiones de mis fotos</b><small className="fx-muted">Aparece una sección de impresiones y, al abrir cualquier foto, la opción de pedirla impresa o enmarcada.</small></span>
      </label>
      <label className="fx-margen">Tu ganancia sobre el costo de la imprenta
        <select value={margen} onChange={(e) => setMargen(Number(e.target.value))}>
          {margenes.map((m) => <option key={m} value={m}>{m} %</option>)}
        </select>
      </label>
      <table className="fx-table fx-precios" data-ejemplo>
        <thead><tr><th>Formato</th><th>Costo imprenta</th><th>Tu ganancia</th><th>Precio al público</th></tr></thead>
        <tbody>
          {impresiones.map((m) => {
            const pub = precioPublico(m.base, margen);
            return <tr key={m.id}><td>{m.formato}<small>{m.medida}</small></td><td>{mxn(m.base)}</td><td>{mxn(pub - m.base)}</td><td><b>{mxn(pub)}</b></td></tr>;
          })}
        </tbody>
      </table>
      <p className="fx-muted fx-small">La imprenta imprime, empaca y envía directo a tu cliente. Tú no tocas el pedido: solo recibes tu ganancia.</p>
      <div className="fx-form-actions">
        <button className="fx-btn fx-btn-accent" onClick={async () => { setEstado("Guardando…"); setEstado(await guardarPerfil(yo, setYo, { venta: venta ? "si" : "", margen: String(margen) })); }}>Guardar</button>
        <span className="fx-muted" role="status">{estado}</span>
      </div>
    </div>
  );
}

const campos: { k: string; label: string; area?: boolean; help?: string; opciones?: string[] }[] = [
  { k: "nombre", label: "Nombre o estudio" },
  { k: "slug", label: "Dirección de tu página", help: "Ej. mariana-soto → /f/mariana-soto/" },
  { k: "especialidad", label: "Especialidad", opciones: ["Paisaje y viaje", "Retrato", "Bodas", "Calle", "Dron", "Producto", "Moda", "Otra"] },
  { k: "ciudad", label: "Ciudad" },
  { k: "frase", label: "Frase principal" },
  { k: "descripcion", label: "Tu estilo y cómo trabajas", area: true },
  { k: "precio", label: "Sesiones desde (MXN)", help: "Solo números" },
  { k: "anticipo", label: "Anticipo para apartar", opciones: ["30 %", "50 %", "100 %"] },
  { k: "instagram", label: "Instagram" },
  { k: "whatsapp", label: "WhatsApp", help: "10 dígitos; aparece como botón de contacto" },
];

function EditarPerfil({ yo, setYo }: { yo: Yo; setYo: (y: Yo) => void }) {
  const [p, setP] = useState<Perfil>(yo.perfil);
  const [estado, setEstado] = useState("");
  const avisos = revisarTexto(sector("fotografos").reglas, `${p.frase ?? ""}. ${p.descripcion ?? ""}`);
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEstado("Guardando…");
    const r = await api("perfil.php", json(p)).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) { setYo({ ...yo, perfil: d.perfil }); setP(d.perfil); setEstado("Guardado ✓"); }
    else setEstado(errores[d.error] ?? "No se pudo guardar.");
  };
  return (
    <form className="q-panel fx-form" onSubmit={guardar}>
      <fieldset>
        {campos.map((c) => (
          <label key={c.k}>
            {c.label}
            {c.opciones ? (
              <select value={p[c.k] ?? ""} onChange={(e) => setP({ ...p, [c.k]: e.target.value })}>
                <option value="">Elige una</option>
                {c.opciones.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : c.area ? (
              <textarea rows={5} value={p[c.k] ?? ""} onChange={(e) => setP({ ...p, [c.k]: e.target.value })} />
            ) : (
              <input value={p[c.k] ?? ""} onChange={(e) => setP({ ...p, [c.k]: c.k === "slug" ? e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") : e.target.value })} />
            )}
            {c.help && <small>{c.help}</small>}
          </label>
        ))}
        {avisos.length > 0 && <div className="q-alert" role="alert"><strong>Ajusta esto:</strong><ul>{avisos.map((a) => <li key={a.why}>{a.why}</li>)}</ul></div>}
        <div className="fx-form-actions">
          <button type="submit" className="fx-btn fx-btn-accent" disabled={avisos.length > 0}>Guardar</button>
          <span className="fx-muted" role="status">{estado}</span>
        </div>
      </fieldset>
    </form>
  );
}

function Fotos({ yo, setYo }: { yo: Yo; setYo: (y: Yo) => void }) {
  const [estado, setEstado] = useState("");
  const [encima, setEncima] = useState(false);
  const [filtro, setFiltro] = useState<number | "todas" | "sin">("todas");
  const [arrastrada, setArrastrada] = useState<number | null>(null);
  const [orden, setOrden] = useState<Foto[]>(yo.fotos);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setOrden(yo.fotos), [yo.fotos]);

  // Evita que el navegador abra la foto si se suelta fuera del recuadro.
  useEffect(() => {
    const parar = (e: DragEvent) => { if (e.dataTransfer?.types.includes("Files")) e.preventDefault(); };
    addEventListener("dragover", parar);
    addEventListener("drop", parar);
    return () => { removeEventListener("dragover", parar); removeEventListener("drop", parar); };
  }, []);

  const accion = async (datos: FormData) => {
    const r = await api("fotos.php", { method: "POST", body: datos }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) setYo({ ...yo, fotos: d.fotos });
    return r?.ok ? "" : errores[d.error] ?? "No se pudo.";
  };
  const subir = async (lista: FileList | File[] | null) => {
    const archivos = [...(lista ?? [])].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    if (!archivos.length) { if (lista?.length) setEstado(errores.tipo); return; }
    let fallas = 0;
    for (const [i, f] of archivos.entries()) {
      setEstado(`Subiendo ${i + 1} de ${archivos.length}…`);
      const datos = new FormData();
      datos.append("accion", "subir");
      if (typeof filtro === "number") datos.append("album", String(filtro));
      try { datos.append("foto", await reducir(f), "foto.jpg"); } catch { fallas++; continue; }
      const e = await accion(datos);
      if (e) { fallas++; setEstado(e); if (e === errores.maximo) break; }
    }
    setEstado(fallas ? `Listo, ${fallas} no se pudieron subir.` : "Listo ✓");
    if (input.current) input.current.value = "";
  };
  const sobre = (id: number, a: "borrar" | "portada" | "album", album?: string) => {
    const d = new FormData();
    d.append("accion", a);
    d.append("id", String(id));
    if (album !== undefined) d.append("album", album);
    accion(d).then(setEstado);
  };
  const albumes = async (cuerpo: Record<string, unknown>) => {
    const r = await api("albumes.php", json(cuerpo)).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) setYo({ ...yo, albumes: d.albumes, fotos: d.fotos });
    else setEstado(d.error === "max_albumes" ? "Máximo 12 álbumes." : "No se pudo.");
    return d;
  };
  const nuevo = async () => {
    const nombre = prompt("Nombre del álbum (ej. Bodas, Paisaje, Retrato)")?.trim();
    if (!nombre) return;
    const d = await albumes({ accion: "crear", nombre });
    if (d.albumes?.length) setFiltro(d.albumes[d.albumes.length - 1].id);
  };
  // Reordenar arrastrando una foto sobre otra; se guarda al soltar.
  const mover = (sobreId: number) => {
    if (arrastrada === null || arrastrada === sobreId) return;
    const lista = [...orden];
    const de = lista.findIndex((f) => f.id === arrastrada);
    const a = lista.findIndex((f) => f.id === sobreId);
    lista.splice(a, 0, lista.splice(de, 1)[0]);
    setOrden(lista);
  };
  const guardarOrden = () => {
    setArrastrada(null);
    if (orden.map((f) => f.id).join() === yo.fotos.map((f) => f.id).join()) return;
    const d = new FormData();
    d.append("accion", "ordenar");
    d.append("ids", orden.map((f) => f.id).join(","));
    accion(d).then((e) => setEstado(e || "Orden guardado ✓"));
  };
  const visibles = orden.filter((f) => (filtro === "todas" ? true : filtro === "sin" ? f.album === null : f.album === filtro));
  const album = typeof filtro === "number" ? yo.albumes.find((a) => a.id === filtro) : undefined;

  return (
    <div>
      <div className="fx-albumes">
        <button aria-pressed={filtro === "todas"} onClick={() => setFiltro("todas")}>Todas <span>{yo.fotos.length}</span></button>
        {yo.albumes.map((a) => (
          <button key={a.id} aria-pressed={filtro === a.id} onClick={() => setFiltro(a.id)}>{a.nombre} <span>{yo.fotos.filter((f) => f.album === a.id).length}</span></button>
        ))}
        {yo.albumes.length > 0 && <button aria-pressed={filtro === "sin"} onClick={() => setFiltro("sin")}>Sin álbum <span>{yo.fotos.filter((f) => f.album === null).length}</span></button>}
        <button className="fx-albumes-nuevo" onClick={nuevo}>+ Nuevo álbum</button>
      </div>
      {album && (
        <p className="fx-muted fx-small fx-album-acciones">
          Álbum <b>{album.nombre}</b>: las fotos que subas aquí entran a este álbum.
          <button onClick={() => { const n = prompt("Nuevo nombre", album.nombre)?.trim(); if (n) albumes({ accion: "renombrar", id: album.id, nombre: n }); }}>Renombrar</button>
          <button onClick={() => { if (confirm(`¿Borrar el álbum "${album.nombre}"? Las fotos no se borran, quedan sin álbum.`)) albumes({ accion: "borrar", id: album.id }).then(() => setFiltro("todas")); }}>Borrar álbum</button>
        </p>
      )}
      <label
        className={`fx-drop ${encima ? "is-encima" : ""}`}
        onDragEnter={(e) => { e.preventDefault(); setEncima(true); }}
        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setEncima(false); }}
        onDrop={(e) => { e.preventDefault(); setEncima(false); subir(e.dataTransfer.files); }}
      >
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => subir(e.target.files)} />
        <b>{encima ? "Suelta tus fotos aquí" : "Arrastra tus fotos aquí o haz clic para elegirlas"}</b>
        <span className="fx-muted">JPG, PNG o WebP. Las reducimos y les quitamos los datos de ubicación. Máximo 40.{album ? ` Entran al álbum ${album.nombre}.` : ""}</span>
      </label>
      <p className="fx-muted" role="status">{estado}</p>
      {visibles.length === 0 ? (
        <p className="fx-empty">{yo.fotos.length === 0 ? "Aún no subes fotos. La primera que subas será la portada." : "No hay fotos aquí todavía."}</p>
      ) : (
        <>
          {visibles.length > 1 && <p className="fx-muted fx-small">Arrastra una foto sobre otra para cambiar el orden en tu página.</p>}
          <div className="fx-fotos">
            {visibles.map((f) => (
              <figure
                key={f.id}
                className={`${f.portada ? "is-portada" : ""} ${arrastrada === f.id ? "is-arrastrada" : ""}`}
                draggable
                onDragStart={(e) => { setArrastrada(f.id); e.dataTransfer.effectAllowed = "move"; }}
                onDragEnter={() => mover(f.id)}
                onDragOver={(e) => { if (arrastrada !== null) e.preventDefault(); }}
                onDrop={(e) => { e.preventDefault(); guardarOrden(); }}
                onDragEnd={guardarOrden}
              >
                <img src={f.mini} alt="" loading="lazy" draggable={false} />
                {f.portada && <span className="fx-portada-tag">Portada</span>}
                <figcaption>
                  <select value={f.album ?? ""} onChange={(e) => sobre(f.id, "album", e.target.value)} aria-label="Álbum">
                    <option value="">Sin álbum</option>
                    {yo.albumes.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                  </select>
                  <span className="fx-foto-acciones">
                    {!f.portada && <button type="button" onClick={() => sobre(f.id, "portada")}>Portada</button>}
                    <button type="button" onClick={() => confirm("¿Borrar esta foto?") && sobre(f.id, "borrar")}>Borrar</button>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

type Reserva = { id: number; estado: string; nombre: string; correo: string; whatsapp: string | null; fecha: string; hora: string; horas: number; sesion: string | null; mensaje: string | null; respuesta: string | null; creado: string };
const etiquetas: Record<string, string> = { nueva: "Por confirmar", confirmada: "Confirmada", rechazada: "Rechazada", cancelada: "Cancelada" };
const dia = (f: string) => {
  const t = new Date(`${f}T12:00:00`).toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

// Solicitudes de reserva de su página: confirmar, rechazar o cancelar (a quien pidió le llega un correo).
function Reservas() {
  const [lista, setLista] = useState<Reserva[] | null>(null);
  const [filtro, setFiltro] = useState("nueva");
  const [estado, setEstado] = useState("");
  const [abierta, setAbierta] = useState<{ id: number; estado: string; mensaje: string } | null>(null);
  useEffect(() => { api("reservas.php").then((r) => r.json()).then((j) => setLista(j.reservas ?? [])).catch(() => setLista([])); }, []);
  if (!lista) return <p className="fx-muted">Cargando…</p>;
  const responder = async (r: Reserva, nuevo: string, mensaje: string) => {
    setEstado("Guardando…");
    setAbierta(null);
    const res = await api("reservas.php", json({ id: r.id, estado: nuevo, mensaje })).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) { setLista(j.reservas); setEstado(`${etiquetas[nuevo]} ✓ Le avisamos por correo a ${r.nombre}.`); }
    else setEstado("No se pudo guardar.");
  };
  const visibles = lista.filter((r) => !filtro || r.estado === filtro);
  return (
    <div className="fx-reservas">
      <div className="fx-albumes">
        {["nueva", "confirmada", "rechazada", "cancelada", ""].map((e) => (
          <button key={e} aria-pressed={filtro === e} onClick={() => setFiltro(e)}>{e ? etiquetas[e] : "Todas"} <span>{lista.filter((r) => !e || r.estado === e).length}</span></button>
        ))}
      </div>
      <p className="fx-muted" role="status">{estado}</p>
      {visibles.length === 0 ? (
        <p className="fx-empty">{lista.length === 0 ? "Aún no tienes solicitudes. Llegan cuando alguien da clic en «Reservar» en tu página." : "Nada en esta lista."}</p>
      ) : (
        <div className="fx-reservas-lista">
          {visibles.map((r) => {
            const wa = (r.whatsapp ?? "").replace(/\D/g, "");
            return (
              <article key={r.id} className={`fx-reserva is-${r.estado}`}>
                <div className="fx-reserva-fecha"><b>{dia(r.fecha)}</b><span>{r.hora} · {r.horas} h</span></div>
                <div className="fx-reserva-quien">
                  <b>{r.nombre}</b>{r.sesion && <span className="fx-muted"> · {r.sesion}</span>}
                  <p className="fx-small"><a href={`mailto:${r.correo}`}>{r.correo}</a>{wa && <> · <a href={`https://wa.me/52${wa.slice(-10)}`} target="_blank" rel="noopener">WhatsApp</a></>}</p>
                  {r.mensaje && <p className="fx-reserva-msg">“{r.mensaje}”</p>}
                  {r.respuesta && <p className="fx-small fx-muted">Tu respuesta: {r.respuesta}</p>}
                </div>
                <div className="fx-reserva-acciones">
                  <span className={`fx-reserva-estado is-${r.estado}`}>{etiquetas[r.estado]}</span>
                  {abierta?.id !== r.id && r.estado === "nueva" && <>
                    <button className="fx-btn fx-btn-accent" onClick={() => setAbierta({ id: r.id, estado: "confirmada", mensaje: "" })}>Confirmar</button>
                    <button className="fx-btn fx-btn-ghost" onClick={() => setAbierta({ id: r.id, estado: "rechazada", mensaje: "" })}>No puedo</button>
                  </>}
                  {abierta?.id !== r.id && r.estado === "confirmada" && <button className="fx-btn fx-btn-ghost" onClick={() => setAbierta({ id: r.id, estado: "cancelada", mensaje: "" })}>Cancelar</button>}
                </div>
                {abierta?.id === r.id && (
                  <div className="fx-reserva-responder">
                    <label>{abierta.estado === "confirmada" ? "Mensaje para tu cliente (opcional): punto de encuentro, cómo pagar el anticipo…" : "Mensaje para tu cliente (opcional)"}
                      <textarea rows={3} value={abierta.mensaje} onChange={(e) => setAbierta({ ...abierta, mensaje: e.target.value })} />
                    </label>
                    <div className="fx-form-actions">
                      <button className="fx-btn fx-btn-accent" onClick={() => responder(r, abierta.estado, abierta.mensaje)}>
                        {abierta.estado === "confirmada" ? "Confirmar y avisarle" : abierta.estado === "rechazada" ? "Avisarle que no hay disponibilidad" : "Cancelar y avisarle"}
                      </button>
                      <button className="fx-btn fx-btn-ghost" onClick={() => setAbierta(null)}>Volver</button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
