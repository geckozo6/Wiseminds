"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import TusDerechos from "./TusDerechos";
import { useEffect, useState } from "react";
import { huella } from "@/lib/huella";
import { accesos, categorias, comoLlegar, contarSalida, errSpot, luces, slugDe, type Spot, type SpotFoto } from "@/lib/spots";
import { reducir } from "./reducir";
import ZonaArchivos from "./ZonaArchivos";
import { DatosComunidad, MarcasSpot } from "./ComunidadSpot";
import Credito from "./Credito";
import Compartir from "./Compartir";
import CompletarSpot from "./CompletarSpot";
import Encuadre from "./Encuadre";
import { horasDelSol, hora, hoyEn, mediodiaDe, zonaDe } from "@/lib/horaDorada";

const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="fx-mapa fx-mapa-carga" style={{ height: 300 }} /> });
import Migas from "./Migas";
import RutaCercana from "./RutaCercana";

// Ficha de un spot. La dirección es /fotografos/spots/<slug>/ (o ?s=<slug> en local).
export default function FichaSpot() {
  const [s, setS] = useState<(Spot & { fotos: SpotFoto[]; personas: number; aporte?: { nombre: string; url: string } | null }) | null | undefined>(undefined);
  const [previa, setPrevia] = useState(false);
  const [sesion, setSesion] = useState(false);
  const [grande, setGrande] = useState<number | null>(null);
  // Lo que es de quien ve: si agregó el spot o tiene fotos publicadas aquí (cambia la frase de la imagen para compartir).
  const [mio, setMio] = useState<{ spots: number[]; fotos: MiFoto[]; revision?: string }>({ spots: [], fotos: [] });
  const cargar = async (slug: string) => {
    const r = await fetch(`/api/spots.php?s=${encodeURIComponent(slug)}`).catch(() => null);
    const j = r?.ok ? await r.json() : null;
    setS(j?.spot ?? null);
    setPrevia(!!j?.vistaPrevia);
    if (j?.spot) document.title = `${j.spot.nombre} · Spot en ${j.spot.ciudad || j.spot.entidad} | Hora Dorada`;
  };
  useEffect(() => {
    const partes = location.pathname.split("/").filter(Boolean);
    const slug = new URLSearchParams(location.search).get("s") || (partes[2] !== "ficha" ? partes[2] : "") || "";
    if (!slug) return setS(null);
    cargar(slug);
    fetch("/api/yo.php", { credentials: "same-origin" }).then((r) => {
      setSesion(r.ok);
      if (r.ok) fetch("/api/mis-spots.php", { credentials: "same-origin" }).then((x) => x.json())
        .then((j) => j.ok && setMio({ spots: (j.spots ?? []).map((x: { id: number }) => x.id), fotos: j.fotos ?? [], revision: j.revision })).catch(() => {});
    }).catch(() => {});
  }, []);

  // Desde una ruta se llega con #sube-tu-foto: el formulario se pinta después de cargar, así que el navegador no alcanza a bajar solo.
  useEffect(() => {
    if (s && location.hash === "#sube-tu-foto") document.getElementById("sube-tu-foto")?.scrollIntoView({ block: "start" });
  }, [s]);

  // Mientras carga se conserva lo que mandó el servidor (pagina-spot.php llena .fx-ssr con el texto del spot):
  // así Google y los agentes de IA, que no ejecutan JavaScript, leen la ficha completa.
  if (s === undefined) return <div className="fx-ssr" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />;
  if (s === null) return <div className="fx-empty"><p>No encontramos este spot.</p><Link href="/fotografos/spots/" className="fx-btn fx-btn-ghost">Ver el mapa de spots</Link></div>;
  const lugar = [s.ciudad, s.entidad].filter(Boolean).join(", ");
  // Quienes subieron fotos aquí y tienen página de fotógrafo publicada (sin repetir).
  const fotografos = [...new Map(s.fotos.filter((f) => f.autor.url).map((f) => [f.autor.url, f.autor])).values()];
  const conPagina = fotografos.some((a) => a.url.startsWith("/f/"));

  return (
    <>
      {previa && <p className="fx-nota-panel">Vista previa: este spot todavía no está publicado. Solo tú (admin) lo ves.</p>}
      <Migas ruta={[{ href: "/fotografos/spots/", nombre: "Spots" }, ...(s.entidad ? [{ href: `/fotografos/spots/en/${slugDe(s.entidad)}/`, nombre: s.entidad }] : []), { nombre: s.nombre }]} />
      <div className="fx-detail-head">
        <div>
          <p className="fx-eyebrow">{lugar || "México"}{s.categoria && ` · ${categorias[s.categoria]}`}</p>
          <h1 className="fx-h1">{s.nombre}</h1>
          <p className="fx-muted fx-small">
            Compartido por {s.autor ? <Credito autor={s.autor} /> : "Hora Dorada"}
            {s.fotos.length > 0 && <> · {s.fotos.length} {s.fotos.length === 1 ? "foto" : "fotos"} de {s.personas} {s.personas === 1 ? "persona" : "personas"}</>}
          </p>
        </div>
        <div className="fx-detail-actions fx-spot-botones">
          {!previa && <MarcasSpot spot={s.id} />}
          {s.lat !== null && <a className="fx-btn fx-btn-light" href={comoLlegar(s.lat, s.lng!)} target="_blank" rel="noopener">Cómo llegar</a>}
          {!previa && <CompartirSpot s={s} mio={mio} lugar={lugar} />}
        </div>
      </div>
      <div className="fx-detail-grid fx-spot-cuerpo">
        <div>
          {s.fotos.length > 0 ? (
            <div className={`fx-mosaico fx-mosaico-${Math.min(s.fotos.length, 5)}`}>
              {s.fotos.slice(0, 5).map((f, i) => (
                <figure key={f.id}>
                  <button onClick={() => setGrande(i)} aria-label={`Ver foto de ${f.autor.nombre}`}>
                    <img src={s.fotos.length === 1 ? f.url : f.mini} alt={`${s.nombre}, foto de ${f.autor.nombre}`} loading="lazy" width={f.ancho} height={f.alto} draggable={false} onContextMenu={(e) => e.preventDefault()} />
                  </button>
                  <figcaption>© <Credito autor={f.autor} red={false} />{f.estado === "pendiente" && " · pendiente"}</figcaption>
                  {i === 4 && s.fotos.length > 5 && <button className="fx-mosaico-mas" onClick={() => setGrande(4)}>+{s.fotos.length - 5} {s.fotos.length - 5 === 1 ? "foto" : "fotos"}</button>}
                </figure>
              ))}
            </div>
          ) : <p className="fx-empty">Este spot todavía no tiene fotos. ¿Ya fuiste? Sube la primera.</p>}
          <TusFotos fotos={mio.fotos.filter((f) => f.spotId === s.id && f.estado !== "rechazada")} alCambiar={(j) => { cargar(s.slug); if (j?.fotos) setMio({ spots: (j.spots ?? []).map((x: { id: number }) => x.id), fotos: j.fotos, revision: j.revision }); }} />
          {s.descripcion && <div className="fx-spot-tips"><h2 className="fx-h3">Tips</h2><p className="fx-texto">{s.descripcion}</p>
            {s.aporte && <p className="fx-muted fx-small">Datos aportados por {s.aporte.url ? <Link href={s.aporte.url}>{s.aporte.nombre}</Link> : s.aporte.nombre}</p>}</div>}
          {!previa && <CompletarSpot spot={s.id} sesion={sesion} />}
          {fotografos.length > 0 && (
            <div className="fx-spot-fotografos">
              <h2 className="fx-h4">Quiénes han fotografiado aquí</h2>
              <ul>{fotografos.map((a) => <li key={a.url}><Link href={a.url}>{a.nombre}</Link>{a.red && <a href={a.red.url} target="_blank" rel="noopener" className="fx-red" onClick={() => contarSalida(a.red!.id)}>{a.red.etiqueta} ✓</a>}</li>)}</ul>
              {conPagina && <p className="fx-muted fx-small">¿Buscas quién te haga una sesión aquí? Ellos ya conocen el lugar.</p>}
            </div>
          )}
          <div id="sube-tu-foto" className="fx-ancla"><SubirFoto spot={s} sesion={sesion} revision={mio.revision ?? "menos de 48 horas"} tengo={mio.fotos.some((f) => f.spotId === s.id)} alSubir={(j) => { cargar(s.slug); if (j?.fotos) setMio({ spots: (j.spots ?? []).map((x: { id: number }) => x.id), fotos: j.fotos, revision: j.revision }); }} /></div>
        </div>
        <aside className="fx-spot-lado">
          {s.lat !== null && <Mapa puntos={[{ id: "x", lat: s.lat, lng: s.lng!, tipo: "libre", titulo: s.nombre, href: comoLlegar(s.lat, s.lng!) }]} alto={300} />}
          <dl className="fx-datos-spot">
            {s.luz && <><dt>Mejor luz</dt><dd>{luces[s.luz]}</dd></>}
            {s.lat !== null && <DoradaHoy lat={s.lat} lng={s.lng!} entidad={s.entidad} />}
            {s.acceso && <><dt>Acceso</dt><dd>{accesos[s.acceso]}{s.costo && ` · ${s.costo}`}</dd></>}
            {lugar && <><dt>Dónde</dt><dd>{lugar}</dd></>}
          </dl>
          {!previa && <DatosComunidad spot={s.id} />}
        </aside>
      </div>
      {!previa && s.lat !== null && <RutaCercana key={s.slug} spot={{ slug: s.slug, lat: s.lat, lng: s.lng! }} compartir={{ url: `/fotografos/spots/${s.slug}/`, corto: `/s/${s.id}/ruta` }} titulo={<>Haz el día completo <em>desde aquí</em></>} />}
      {grande !== null && s.fotos[grande] && (
        <Visor fotos={s.fotos} i={grande} nombre={s.nombre} cambiar={setGrande} />
      )}
    </>
  );
}

// Frase según lo que la persona hizo aquí: lo agregó ella, tiene fotos suyas publicadas o solo lo quiere compartir.
function CompartirSpot({ s, mio, lugar }: { s: Spot & { fotos: SpotFoto[] }; mio: { spots: number[]; fotos: MiFoto[] }; lugar: string }) {
  const mias = mio.fotos.filter((f) => f.spotId === s.id && f.estado === "publicada");
  const agrego = mio.spots.includes(s.id);
  const frase = agrego ? "Agregué este spot" : mias.length ? (mias.length === 1 ? "Mi foto en" : "Mis fotos en") : "Spot para fotografiar";
  const fotos = [...new Set([...mias.map((f) => f.url), ...s.fotos.map((f) => f.url)])].slice(0, 3);
  const texto = agrego ? `Agregué este spot a Hora Dorada: ${s.nombre}` : mias.length ? `Mis fotos en ${s.nombre}` : `${s.nombre}, para fotografiar`;
  return <Compartir url={`/fotografos/spots/${s.slug}/`} corto={`/s/${s.id}`} frase={frase} titulo={s.nombre} sub={lugar} fotos={fotos} texto={texto}
    geo={s.lat !== null ? { lat: s.lat, lng: s.lng!, entidad: s.entidad } : undefined} clase="fx-btn fx-btn-ghost fx-compartir-btn" />;
}

type MiFoto = { id: number; spotId: number; url: string; mini?: string; encuadre?: string | null; estado: string };
type RespMio = { spots?: { id: number }[]; fotos?: MiFoto[]; revision?: string };

// Lo que pasa con una foto después de subirla: así nadie se queda con la duda de si llegó ni cuánto falta.
function Pasos({ revision }: { revision: string }) {
  return (
    <ol className="fx-pasos" aria-label="Qué sigue">
      <li className="is-hecho"><b>Recibida</b></li>
      <li className="is-ahora"><b>En revisión</b><span>normalmente {revision}</span></li>
      <li><b>Publicada</b><span>te avisamos por correo</span></li>
    </ol>
  );
}

// Sus fotos de este spot que esperan revisión: las puede reencuadrar o quitar ahí mismo, sin ir al panel.
// Tus fotos de este spot, publicadas o en revisión: siempre a la mano para ajustar cómo se ven (miniatura del mapa,
// listas y rutas) o quitarlas, por si después notas que algo no quedó bien. En la ficha la foto se ve completa.
function TusFotos({ fotos, alCambiar }: { fotos: MiFoto[]; alCambiar: (j: RespMio) => void }) {
  const [ajustar, setAjustar] = useState<MiFoto | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState("");
  const mandar = async (datos: Record<string, string>, ok: string) => {
    setOcupado(true); setMsg("");
    const f = new FormData();
    Object.entries(datos).forEach(([k, v]) => f.append(k, v));
    const j = await fetch("/api/mis-spots.php", { method: "POST", body: f, credentials: "same-origin" }).then((r) => r.json()).catch(() => null);
    setOcupado(false);
    if (j?.ok) { alCambiar(j); setMsg(ok); } else setMsg("No se pudo guardar. Intenta de nuevo.");
  };
  if (!fotos.length) return null;
  const enRevision = fotos.filter((f) => f.estado === "pendiente").length;
  return (
    <div className="fx-pendientes fx-tusfotos">
      <p><b>Tus fotos de este spot</b>{enRevision > 0 && ` · ${enRevision} en revisión`}. Ajusta cómo se ven en el mapa, las listas y las rutas, o quítalas cuando quieras.</p>
      <ul>
        {fotos.map((f) => (
          <li key={f.id}>
            <img src={f.mini || f.url} alt="" />
            <span className="fx-tusfotos-acc">
              {f.estado === "pendiente" && <small className="fx-muted">En revisión</small>}
              <button type="button" className="fx-link" disabled={ocupado} onClick={() => setAjustar(f)}>Encuadre</button>
              <button type="button" className="fx-link" disabled={ocupado} onClick={() => confirm(f.estado === "pendiente" ? "¿Quitar esta foto? Se borra y ya no se revisa." : "¿Quitar esta foto del spot? Se borra del sitio.") && mandar({ accion: "borrar_foto", id: String(f.id) }, "✓ Foto quitada.")}>Quitar</button>
            </span>
          </li>
        ))}
      </ul>
      {msg && <p role="status" className="fx-small">{msg}</p>}
      {ajustar && <Encuadre src={ajustar.url} inicial={ajustar.encuadre} titulo="Cómo se ve tu foto en el mapa y las rutas" alCancelar={() => setAjustar(null)}
        alListo={({ encuadre }) => { const id = ajustar.id; setAjustar(null); mandar({ accion: "encuadre", id: String(id), encuadre: encuadre ?? "" }, "✓ Encuadre guardado."); }} />}
    </div>
  );
}

// Sube con avance visible (en el celular, con datos móviles, una foto puede tardar).
function enviarConAvance(url: string, datos: FormData, avance: (p: number) => void): Promise<RespMio & { ok?: boolean; error?: string } | null> {
  return new Promise((ok) => {
    const x = new XMLHttpRequest();
    x.open("POST", url); x.withCredentials = true;
    x.upload.onprogress = (e) => e.lengthComputable && avance(Math.round((e.loaded / e.total) * 100));
    x.onload = () => { try { ok(JSON.parse(x.responseText)); } catch { ok(null); } };
    x.onerror = () => ok(null);
    x.send(datos);
  });
}

function SubirFoto({ spot, sesion, tengo, revision, alSubir }: { spot: Spot & { personas: number }; tengo: boolean; sesion: boolean; revision: string; alSubir: (j: RespMio) => void }) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState({ url: "", encuadre: null as string | null, vista: "" });
  const [ajustando, setAjustando] = useState(false);
  const [derechos, setDerechos] = useState(false);
  const [msg, setMsg] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const [lista, setLista] = useState(""); // miniatura de la que se acaba de subir: confirma que sí llegó
  const [avance, setAvance] = useState(0);
  const elegir = (a?: File) => {
    if (previa.url) URL.revokeObjectURL(previa.url);
    setArchivo(a ?? null); setMsg("");
    setPrevia({ url: a ? URL.createObjectURL(a) : "", encuadre: null, vista: "" });
  };
  if (!sesion) return <p className="fx-nota-panel">¿Fotografiaste aquí? <Link href="/fotografos/spots/agregar/">Crea tu cuenta</Link> o <Link href="/fotografos/cuenta/">entra</Link> para subir tus fotos a este spot.</p>;
  const subir = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archivo || subiendo) return;
    setSubiendo(true); setMsg(""); setAvance(0);
    const f = new FormData();
    f.append("accion", "foto"); f.append("spot", String(spot.id)); f.append("derechos", derechos ? "1" : "0");
    f.append("huella", await huella(archivo));
    f.append("foto", await reducir(archivo, 2000).catch(() => archivo), "foto.jpg");
    if (previa.encuadre) f.append("encuadre", previa.encuadre);
    const j = await enviarConAvance("/api/mis-spots.php", f, setAvance);
    setSubiendo(false);
    if (j?.ok) { setLista(previa.vista || previa.url); setArchivo(null); setPrevia({ url: "", encuadre: null, vista: "" }); alSubir(j); }
    else setMsg(errSpot[j?.error ?? ""] ?? "No se pudo subir. Intenta de nuevo.");
  };
  // Recién subida: confirmación grande, con la foto y su estado, en lugar del formulario (así no se vuelve a mandar por error).
  if (lista) return (
    <div className="fx-subir-spot fx-subida" role="status">
      <img src={lista} alt="" />
      <div>
        <h2 className="fx-h3">✓ Tu foto ya se subió</h2>
        <p>Llegó bien; no hace falta subirla otra vez. En cuanto la aprobemos sale en este spot con tu nombre. Mientras, puedes ajustarla o quitarla arriba, en <b>Tus fotos de este spot</b>.</p>
        <Pasos revision={revision} />
          <button type="button" className="fx-btn fx-btn-ghost" onClick={() => { URL.revokeObjectURL(lista); setLista(""); }}>Subir otra foto distinta</button>
      </div>
    </div>
  );
  return (
    <form className="fx-subir-spot" onSubmit={subir}>
      <h2 className="fx-h3">{tengo ? "Sube otra foto de este spot" : "¿Tienes una foto de este spot? Súbela y represéntalo a tu manera"}</h2>
      <ZonaArchivos accept="image/jpeg,image/png,image/webp" compacta titulo={archivo ? `Elegida: ${archivo.name}` : "Arrastra tu foto aquí o haz clic"} ayuda={spot.personas > 1 ? `${spot.personas} fotógrafos ya subieron fotos aquí. La tuya sale con tu nombre, junto a las suyas.` : spot.personas === 1 ? "Ya hay fotos de otra persona aquí. La tuya sale con tu nombre, junto a las suyas." : "Nadie ha subido fotos de este spot todavía: la tuya sería la primera, con tu nombre."} onArchivos={(f) => elegir(f[0])} />
      {previa.url && (
        <ul className="fx-previas">
          <li>
            <img src={previa.vista || previa.url} alt="" />
            <button type="button" className="fx-ajustar" onClick={() => setAjustando(true)}>{previa.encuadre ? "Reajustar miniatura" : "Ajustar miniatura (opcional)"}</button>
          </li>
        </ul>
      )}
      {ajustando && (
        <Encuadre src={previa.url} inicial={previa.encuadre} alCancelar={() => setAjustando(false)}
          alListo={({ encuadre, vista }) => { setPrevia({ ...previa, encuadre, vista: encuadre ? vista : "" }); setAjustando(false); }} />
      )}
      <label className="fx-check"><input type="checkbox" checked={derechos} onChange={(e) => setDerechos(e.target.checked)} /> La foto es mía y doy permiso de mostrarla con mi nombre.</label>
        <TusDerechos />
      {msg && <p role="alert" className="fx-error-subir">{msg}</p>}
      {subiendo && <div className="fx-avance" role="progressbar" aria-valuenow={avance} aria-valuemin={0} aria-valuemax={100} aria-label="Subiendo"><span style={{ width: `${avance}%` }} /></div>}
      <button className="fx-btn fx-btn-accent" disabled={!archivo || subiendo}>{subiendo ? (avance < 100 ? `Subiendo… ${avance}%` : "Guardando…") : "Subir foto"}</button>
      <p className="fx-muted fx-small">La revisamos en {revision} y te avisamos por correo cuando se publique.</p>
      <p className="fx-muted fx-small">Tus fotos las administras (o borras) en <Link href="/fotografos/cuenta/">tu panel</Link>.</p>
    </form>
  );
}

// Visor a pantalla completa con flechas (teclado y botones) para recorrer todas las fotos del spot.
function Visor({ fotos, i, nombre, cambiar }: { fotos: SpotFoto[]; i: number; nombre: string; cambiar: (i: number | null) => void }) {
  const ir = (d: number) => cambiar((i + d + fotos.length) % fotos.length);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cambiar(null); if (e.key === "ArrowRight") ir(1); if (e.key === "ArrowLeft") ir(-1); };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  });
  const f = fotos[i];
  return (
    <div className="tp-visor" role="dialog" aria-modal="true" aria-label={`Fotos de ${nombre}`} onClick={() => cambiar(null)}>
      <div className="tp-visor-foto">
        <button className="tp-visor-x" aria-label="Cerrar">✕</button>
        <img src={f.url} alt={`${nombre}, foto de ${f.autor.nombre}`} onClick={(e) => e.stopPropagation()} draggable={false} onContextMenu={(e) => e.preventDefault()} />
        {fotos.length > 1 && <>
          <button className="tp-visor-nav is-prev" aria-label="Anterior" onClick={(e) => { e.stopPropagation(); ir(-1); }}>‹</button>
          <button className="tp-visor-nav is-next" aria-label="Siguiente" onClick={(e) => { e.stopPropagation(); ir(1); }}>›</button>
        </>}
        <p className="fx-visor-pie" onClick={(e) => e.stopPropagation()}>© <Credito autor={f.autor} /> · Todos los derechos son de su autor{fotos.length > 1 && ` · ${i + 1} de ${fotos.length}`}</p>
      </div>
    </div>
  );
}

// Hora dorada de hoy en el spot (se calcula en el navegador, con la hora local del lugar).
function DoradaHoy({ lat, lng, entidad }: { lat: number; lng: number; entidad: string }) {
  const [txt, setTxt] = useState("");
  useEffect(() => {
    const tz = zonaDe(entidad, lng);
    const [y, m, d] = hoyEn(tz);
    const h = horasDelSol(mediodiaDe(y, m, d, lng), lat, lng);
    if (h) setTxt(`${hora(h.doradaManana.inicio, tz)}–${hora(h.doradaManana.fin, tz)} y ${hora(h.doradaTarde.inicio, tz)}–${hora(h.doradaTarde.fin, tz)}`);
  }, [lat, lng, entidad]);
  if (!txt) return null;
  return <><dt>Hora dorada hoy</dt><dd><span className="fx-hd-en-spot">{txt}</span> · <Link href="/fotografos/hora-dorada/">otros días</Link></dd></>;
}
