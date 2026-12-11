"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { plantilla, plantillas } from "@/lib/fotografos";
import { revisarTexto, sector } from "@/lib/sitiolisto";
import { reducir } from "./reducir";
import MisSpots from "./MisSpots";
import MiNivel from "./MiNivel";
import { IR_NOVEDADES, Novedades } from "./Avisos";
import MisRutas from "./MisRutas";
import MiCuenta from "./MiCuenta";
import MisExperiencias from "./MisExperiencias";
import MiPerfil from "./MiPerfil";
import VenderFotos from "./VenderFotos";
import ResumenCuenta from "./ResumenCuenta";

type Perfil = Record<string, string>;
type Foto = { id: number; album: number | null; url: string; mini: string; portada: boolean; ancho: number; alto: number };
type Album = { id: number; nombre: string };
type Servicio = { estado: string; nombre: string; slug: string };
type Yo = { correo: string; estado: string; sector: string; panel: boolean; publico: boolean; perfil: Perfil; fotos: Foto[]; albumes: Album[];
  servicios: { fotografos?: Servicio; locaciones?: Servicio } };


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
          <p>Si contrataste tu sitio: editas tu página, subes fotos y álbumes, eliges diseño, respondes reservas y armas tu catálogo para vender fotos.</p>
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
  const libres: Tab[] = ["resumen", "rutas", "spots", "miperfil", "nivel", "vender", "experiencias", "cuenta"];
  // Fotos y Diseño viven dentro de «Mi página»: sus ligas viejas (?tab=fotos…) abren esa sección. Impresiones pasó a «Vender fotos».
  const pedida = (inicial === "impresiones" ? "vender" : inicial) as Tab | null;
  const ini: Tab = porHash ?? (pedida && (yo.panel || libres.includes(pedida)) ? pedida : "resumen");
  const [tab, setTabE] = useState<Tab>(SECCIONES[ini] ? "perfil" : ini);
  const [seccion, setSeccion] = useState<Seccion | null>(SECCIONES[ini] && ini !== "perfil" ? SECCIONES[ini] : null);
  // La pestaña queda en la URL (?tab=) para volver a ella al recargar o con «atrás».
  useEffect(() => {
    const ir = () => setTabE("nivel");
    addEventListener(IR_NOVEDADES, ir);
    return () => removeEventListener(IR_NOVEDADES, ir);
  }, []);
  const tabsRef = useRef<HTMLDivElement>(null);
  const mostrar = (t0: Tab) => {
    const t: Tab = t0 === "impresiones" ? "vender" : t0;
    const sec = t !== "perfil" ? SECCIONES[t] : undefined;
    const destino: Tab = SECCIONES[t] ? "perfil" : t;
    setSeccion(sec ?? null); setTabE(destino);
    return sec ?? destino;
  };
  // Cada pestaña es un paso en el historial: «atrás» (del navegador o del celular) regresa a la pestaña anterior,
  // no te saca del panel. Y si llegaste desde un botón a media página, subimos al menú para que veas dónde estás.
  const setTab = (t0: Tab) => {
    const clave = mostrar(t0);
    const u = new URL(location.href); u.hash = "";
    if (u.searchParams.get("tab") !== clave) { u.searchParams.set("tab", clave); history.pushState(null, "", u); }
    const m = tabsRef.current;
    if (m && m.getBoundingClientRect().top < 0) m.scrollIntoView({ block: "start" });
  };
  useEffect(() => {
    const volver = () => mostrar((new URLSearchParams(location.search).get("tab") as Tab | null) ?? "resumen");
    addEventListener("popstate", volver);
    return () => removeEventListener("popstate", volver);
  }, []);
  const salir = async () => { await api("salir.php", json({})); setYo(null); };
  const enlace = yo.panel && yo.perfil.slug ? `/f/${yo.perfil.slug}/` : "";
  const tabs: [Tab, string, number?][] = yo.panel
    ? [["resumen", "Resumen"], ["perfil", "Mi página"], ["reservas", "Reservas"], ["vender", "Vender fotos"], ["miperfil", "Perfil y redes"], ["spots", "Spots"], ["rutas", "Rutas"], ["experiencias", "Talleres"], ["nivel", "Mi nivel"], ["cuenta", "Mis datos"]]
    : [["resumen", "Resumen"], ["spots", "Mis spots"], ["rutas", "Mis rutas"], ["experiencias", "Talleres"], ["nivel", "Mi nivel"], ["vender", "Vender fotos"], ["miperfil", "Perfil y redes"], ["cuenta", "Mis datos"]];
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
      <div className="fx-tabs fx-tabs-panel" role="tablist" ref={tabsRef}>
        {tabs.map(([id, txt, n]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{txt}{n !== undefined && <span>{n}</span>}</button>
        ))}
      </div>
      {tab === "nivel" && <MiNivel />}
      {tab === "rutas" && <MisRutas />}
      {tab === "experiencias" && <MisExperiencias />}
      {tab === "cuenta" && <MiCuenta />}
      {tab === "spots" && <MisSpots abrirForm={typeof location !== "undefined" && location.search.includes("nuevo=1")} />}
      {tab === "resumen" && <ResumenCuenta servicios={yo.servicios ?? {}} panel={yo.panel} ir={setTab} pagina={yo.panel ? {
        publico: yo.publico, listo: !!yo.perfil.listo, slug: yo.perfil.slug, faltan: pasosPagina(yo).filter(([ok], i) => !ok && i !== 5).length,
        portada: (yo.fotos.find((f) => f.portada) ?? yo.fotos[0])?.mini ?? "", fotos: yo.fotos.length,
      } : undefined} />}
      {tab === "reservas" && <Reservas />}
      {tab === "miperfil" && <MiPerfil />}
      {tab === "vender" && <VenderFotos />}
      {yo.panel && tab === "perfil" && <MiPagina key={seccion ?? ""} yo={yo} setYo={setYo} abrir={seccion} />}
    </div>
  );
}

type Tab = "resumen" | "reservas" | "perfil" | "miperfil" | "fotos" | "diseno" | "impresiones" | "vender" | "spots" | "rutas" | "nivel" | "experiencias" | "cuenta";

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

type Seccion = "datos" | "fotos" | "diseno";
const SECCIONES: Record<string, Seccion> = { perfil: "datos", fotos: "fotos", diseno: "diseno" };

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
  const [cel, setCel] = useState(false);
  const primera = useRef(true);
  // Si el cambio vino de la propia vista previa (editando ahí mismo), no se recarga: ya se ve.
  const desdeVista = useRef(false);
  useEffect(() => { if (primera.current) { primera.current = false; return; } if (desdeVista.current) { desdeVista.current = false; return; } setRev((r) => r + 1); }, [yo]);
  const [editar, setEditar] = useState(true);
  useEffect(() => {
    const oir = async (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.tipo !== "wm-pagina") return;
      const r = await api("yo.php").catch(() => null);
      const j = r?.ok ? await r.json().catch(() => null) : null;
      if (j?.perfil) { desdeVista.current = true; setYo({ ...yo, ...j }); }
    };
    addEventListener("message", oir);
    return () => removeEventListener("message", oir);
  }, [yo, setYo]);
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
  const enAlbum = yo.fotos.filter((f) => f.album !== null).length;
  const secciones: [Seccion, string, string, React.ReactNode][] = [
    ["datos", "Datos", [p.nombre, p.especialidad, p.ciudad].filter(Boolean).join(" · ") || "Nombre, estilo, precios y contacto", <EditarPerfil key="d" yo={yo} setYo={setYo} />],
    ["fotos", "Fotos y álbumes", `${yo.fotos.length} de 40${yo.albumes.length ? ` · ${yo.albumes.length} álbum${yo.albumes.length === 1 ? "" : "es"}${enAlbum < yo.fotos.length ? ` · ${yo.fotos.length - enAlbum} sin álbum` : ""}` : ""}`, <Fotos key="f" yo={yo} setYo={setYo} />],
    ["diseno", "Diseño", `${plantilla(p.plantilla).nombre}${tpl && tpl !== plantilla(p.plantilla).id ? ` · probando ${plantilla(tpl).nombre}` : ""}`, <Diseno key="t" yo={yo} setYo={setYo} alProbar={setTpl} />],
  ];
  const pendientesDe = (k: Seccion) => faltan.filter(([, , s]) => s === k).length;
  const siguiente = faltan[0];
  const estado = yo.publico ? "Publicada" : p.listo ? "En revisión" : "Sin publicar";
  return (
    <div className="fx-mp">
      {/* Lo principal es tu página: ocupa el espacio grande y se actualiza mientras la configuras. */}
      <section className="fx-mp-escena" aria-label="Vista previa de tu página">
        <div className="fx-mp-barra">
          <em className={`fx-mp-pill${yo.publico ? " is-on" : p.listo ? " is-rev" : ""}`}>{estado}</em>
          <span className="fx-mp-url">wiseminds.mx/f/{p.slug || "tu-nombre"}/</span>
          <button type="button" className={`fx-mp-editar${editar ? " is-on" : ""}`} aria-pressed={editar} onClick={() => setEditar(!editar)} title="Cambia textos, fotos y secciones directo en tu página">✎ {editar ? "Editando aquí" : "Editar aquí"}</button>
          <span className="fx-mp-device" role="group" aria-label="Ver como">
            <button type="button" aria-pressed={!cel} onClick={() => setCel(false)}>Compu</button>
            <button type="button" aria-pressed={cel} onClick={() => setCel(true)}>Cel</button>
          </span>
          {p.slug && <a className="fx-mp-abrir" href={`${yo.publico ? `/f/${p.slug}/` : `/fotografos/perfil/?u=${p.slug}`}${yo.publico ? "?" : "&"}editar=1`} target="_blank">Abrir ↗</a>}
        </div>
        <div className={`fx-mp-pantalla${cel ? " is-cel" : ""}`}>
          {p.slug
            ? <iframe key={`${tpl}-${rev}-${editar}`} title="Vista previa de tu página" src={`/fotografos/perfil/?u=${p.slug}${tpl ? `&tpl=${tpl}` : ""}${editar ? "&editar=1" : ""}`} />
            : <p className="fx-empty">Elige la dirección de tu página en <b>Datos</b> para verla aquí.</p>}
        </div>
      </section>

      <div className="fx-mp-col">
        <div className="fx-mp-avance">
          <div className="fx-mp-avance-t"><b>{faltan.length ? `${hechos} de ${pasos.length} listos` : "Todo listo ✓"}</b>
            {!yo.publico && !p.listo && <button className="fx-btn fx-btn-accent fx-btn-chico" onClick={listo} disabled={!minimos} title={minimos ? "" : "Se activa con nombre, descripción y al menos 6 fotos"}>Publicarla</button>}
          </div>
          <div className="fx-progreso"><i style={{ width: `${(hechos / pasos.length) * 100}%` }} /></div>
          {siguiente && <button type="button" className="fx-mp-sigue" onClick={() => ir(siguiente[2])}>Sigue: <b>{siguiente[1]}</b> →</button>}
          {p.listo && !yo.publico && <p className="fx-small fx-muted">✓ Nos avisaste que está lista. La revisamos y te escribimos al publicarla.</p>}
          {aviso && <p className="fx-small" role="status">{aviso}</p>}
        </div>
        {secciones.map(([k, t, sub, cuerpo]) => (
          <details key={k} id={`mp-${k}`} className="fx-rc-caja fx-mp-sec" open={abiertas.has(k)} onToggle={(e) => plegar(k, e.currentTarget.open)}>
            <summary>
              <span><b>{t}{pendientesDe(k) > 0 && <em className="fx-mp-falta-n">{pendientesDe(k)} por llenar</em>}</b><small>{sub}</small></span>
              <i aria-hidden="true" />
            </summary>
            {abiertas.has(k) && <div className="fx-mp-cuerpo">{cuerpo}</div>}
          </details>
        ))}
      </div>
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
