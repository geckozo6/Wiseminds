"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { categorias, entidades, type Semana, type Spot } from "@/lib/spots";
import ImgEncuadre from "./ImgEncuadre";
import Paginacion, { TAMANOS, useCelular } from "./Paginacion";
import type { Punto } from "./Mapa";

const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="fx-mapa fx-mapa-carga" style={{ height: "100%" }} /> });

export type Renta = { slug: string; name: string; zona: string; lat: number; lng: number; img: string };

type Aporta = null | "" | "foto" | "tips"; // null = sin el modo «Gana puntos»; "" = abierto, sin filtro
type Item = Punto & { sinFoto?: boolean; sinTips?: boolean; fotos: number; fui: number; quiero: number; vistas: number; creado: string; destacado: boolean; entidad: string; cat: string; texto: string; dist?: number };
type Orden = "relevancia" | "cerca" | "fotos" | "fui" | "vistas" | "nuevos";

const RADIOS = [5, 10, 15, 25, 50, 100, 150, 0];
const POR_PAGINA = 24;
const ordenes: Record<Orden, string> = { relevancia: "Más relevantes", cerca: "Más cerca", fotos: "Más fotos", fui: "Más «ya fui»", vistas: "Más visitados", nuevos: "Más nuevos" };

// Distancia en km entre dos puntos (fórmula del haversine).
function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180, d1 = (b.lat - a.lat) * r, d2 = (b.lng - a.lng) * r;
  const h = Math.sin(d1 / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(d2 / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
// Relevancia: lo que la comunidad respalda (fotos, «ya fui», «quiero ir», visitas) y que tenga foto para verse bien.
const puntaje = (x: Item) => x.fotos * 3 + x.fui * 2 + x.quiero + x.vistas * 0.2 + (x.mini ? 4 : 0) + (x.destacado ? 50 : 0);
const distTxt = (d: number) => (d < 1 ? "a menos de 1 km" : `a ${d < 10 ? d.toFixed(1) : Math.round(d)} km`);

// Explorador de spots: lista con fotos y mapa fijo a un lado; filtros, «cerca de mí» y orden.
export default function ExplorarSpots({ rentas, inicial = {} }: { rentas: Renta[]; inicial?: { entidad?: string; cat?: string } }) {
  const [spots, setSpots] = useState<Spot[] | null>(null);
  const [semana, setSemana] = useState<Semana | null>(null);
  const [tipo, setTipo] = useState<"todos" | "libre" | "renta">("todos");
  const [entidad, setEntidad] = useState(inicial.entidad ?? "");
  const [cat, setCat] = useState(inicial.cat ?? "");
  const [q, setQ] = useState("");
  const [orden, setOrden] = useState<Orden>("relevancia");
  const [yo, setYo] = useState<{ lat: number; lng: number } | null>(null);
  const [radio, setRadio] = useState(25);
  const [geo, setGeo] = useState("");
  const [pagina, setPagina] = useState(1);
  const [tam, setTam] = useState(POR_PAGINA);
  const lista = useRef<HTMLDivElement>(null);
  const [listo, setListo] = useState(false); // ya se leyó la URL
  const ultima = useRef<string | null>(null);
  const [activo, setActivo] = useState<string>();
  const [vista, setVista] = useState<"lista" | "mapa">("lista");
  const [aporta, setAporta] = useState<Aporta>(null);
  const celular = useCelular(); // en el celular: «Ver más» que va sumando, en vez de números

  useEffect(() => {
    fetch("/api/spots.php").then((r) => r.json()).then((j) => { setSpots(j.ok ? j.spots : []); setSemana(j.semana ?? null); }).catch(() => setSpots([]));
  }, []);
  // Filtros, orden y página viven en la URL (?q=…&p=3): al abrir un spot y regresar, o al compartir la liga, se ve lo mismo.
  useEffect(() => {
    const u = new URLSearchParams(location.search);
    if (u.get("q")) setQ(u.get("q")!);
    if (u.get("estado") && !inicial.entidad) setEntidad(u.get("estado")!);
    if (u.get("cat") && !inicial.cat) setCat(u.get("cat")!);
    if (u.get("tipo") === "libre" || u.get("tipo") === "renta") setTipo(u.get("tipo") as "libre" | "renta");
    if (u.get("orden") && u.get("orden") !== "cerca" && u.get("orden")! in ordenes) setOrden(u.get("orden") as Orden);
    if (TAMANOS.includes(+u.get("n")!)) setTam(+u.get("n")!);
    if (+u.get("p")! > 1) setPagina(+u.get("p")!);
    const a = u.get("aporta");
    if (a !== null) setAporta(a === "foto" || a === "tips" ? a : "");
    setListo(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const clave = [tipo, entidad, cat, q, orden, yo?.lat, radio, tam, aporta].join("|");
  // Si cambian los filtros u orden, a la página 1 (lo que vino en la URL no cuenta como cambio).
  useEffect(() => {
    if (!listo) return;
    if (ultima.current !== null && ultima.current !== clave) setPagina(1);
    ultima.current = clave;
  }, [clave, listo]);
  useEffect(() => {
    if (!listo) return;
    const u = new URLSearchParams(location.search);
    const poner = (k: string, v: string | number, def: string | number) => (v && v !== def ? u.set(k, String(v)) : u.delete(k));
    poner("q", q, ""); poner("tipo", tipo, "todos"); poner("orden", orden === "cerca" ? "" : orden, "relevancia"); poner("n", tam, POR_PAGINA); poner("p", pagina, 1);
    if (!inicial.entidad) poner("estado", entidad, "");
    if (!inicial.cat) poner("cat", cat, "");
    poner("aporta", aporta === null ? "" : aporta || "1", "");
    const nueva = `${location.pathname}${u.toString() ? `?${u}` : ""}${location.hash}`;
    if (nueva !== location.pathname + location.search + location.hash) history.replaceState(history.state, "", nueva);
  }, [listo, q, tipo, orden, tam, pagina, entidad, cat, aporta, inicial.entidad, inicial.cat]);
  const irA = (p: number) => {
    setPagina(p);
    if (celular) return; // «Ver más» suma debajo: no hay que subir
    requestAnimationFrame(() => lista.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };

  const cercaDeMi = () => {
    if (yo) { setYo(null); setOrden("relevancia"); return; }
    if (!navigator.geolocation) return setGeo("Tu navegador no comparte ubicación.");
    setGeo("Buscando dónde estás…");
    navigator.geolocation.getCurrentPosition(
      (p) => { setYo({ lat: p.coords.latitude, lng: p.coords.longitude }); setOrden("cerca"); setGeo(""); },
      () => setGeo("No pudimos ver tu ubicación. Revisa el permiso del navegador."),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  };

  const todos: Item[] = useMemo(() => [
    ...(spots ?? []).filter((s) => s.lat !== null && s.lng !== null).map((s) => ({
      id: `s${s.id}`, lat: s.lat!, lng: s.lng!, tipo: "libre" as const, titulo: s.nombre, sub: [s.ciudad, s.entidad].filter(Boolean).join(", "),
      href: `/fotografos/spots/${s.slug}/`, mini: s.mini, fotos: typeof s.fotos === "number" ? s.fotos : 0, fui: s.fui ?? 0, quiero: s.quiero ?? 0,
      vistas: s.vistas ?? 0, creado: s.creado ?? "", destacado: !!s.destacado, entidad: s.entidad, cat: s.categoria, texto: `${s.nombre} ${s.ciudad} ${s.entidad}`,
      sinFoto: !s.fotos, sinTips: !s.descripcion || !s.acceso,
    })),
    ...rentas.map((r) => ({
      id: `r${r.slug}`, lat: r.lat, lng: r.lng, tipo: "renta" as const, titulo: r.name, sub: r.zona, href: `/fotografos/locaciones/${r.slug}/`, mini: r.img,
      fotos: 1, fui: 0, quiero: 0, vistas: 0, creado: "", destacado: false, entidad: "", cat: "", texto: `${r.name} ${r.zona}`,
    })),
  ], [spots, rentas]);

  // Cada filtro por separado, para contar cuántos quedarían al elegir otra opción de uno (los demás se quedan como están).
  type Filtro = "tipo" | "entidad" | "cat";
  const conDist = useMemo(() => todos.map((x) => (yo ? { ...x, dist: km(yo, x) } : x)), [todos, yo]);
  const pasa = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (x: Item, sin?: Filtro) =>
      (sin === "tipo" || tipo === "todos" || x.tipo === tipo) &&
      (sin === "entidad" || !entidad || (x.tipo === "renta" ? !!x.sub?.includes(entidad) : x.entidad === entidad)) &&
      (sin === "cat" || !cat || x.cat === cat) && (!t || x.texto.toLowerCase().includes(t)) &&
      (!yo || !radio || (x.dist ?? 0) <= radio) &&
      (!aporta || (aporta === "foto" ? !!x.sinFoto : !!x.sinTips));
  }, [tipo, entidad, cat, q, yo, radio, aporta]);
  // «Gana puntos»: cuántos spots, con los demás filtros puestos, necesitan su primera foto o sus tips.
  const faltan = useMemo(() => {
    const t = q.trim().toLowerCase();
    const base = conDist.filter((x) => x.tipo === "libre" && (!entidad || x.entidad === entidad) && (!cat || x.cat === cat) && (!t || x.texto.toLowerCase().includes(t)) && (!yo || !radio || (x.dist ?? 0) <= radio));
    return { foto: base.filter((x) => x.sinFoto).length, tips: base.filter((x) => x.sinTips).length };
  }, [conDist, entidad, cat, q, yo, radio]);
  // «Puebla (18)»: cuántos hay por estado, tipo de lugar y libre/renta con el resto de los filtros puestos.
  const conteos = useMemo(() => {
    const por = (f: Filtro, clave: (x: Item) => string[]) => {
      const m = new Map<string, number>();
      for (const x of conDist) if (pasa(x, f)) for (const k of clave(x)) m.set(k, (m.get(k) ?? 0) + 1);
      return m;
    };
    return {
      entidad: por("entidad", (x) => ["", ...(x.tipo === "renta" ? entidades.filter((e) => x.sub?.includes(e)) : x.entidad ? [x.entidad] : [])]),
      cat: por("cat", (x) => ["", ...(x.cat ? [x.cat] : [])]),
      tipo: por("tipo", (x) => ["todos", x.tipo]),
    };
  }, [conDist, pasa]);
  const cuenta = (m: Map<string, number>, k: string) => m.get(k) ?? 0;

  const filtrados = useMemo(() => {
    const r = conDist.filter((x) => pasa(x));
    const por: Record<Orden, (a: Item, b: Item) => number> = {
      relevancia: (a, b) => puntaje(b) - puntaje(a),
      cerca: (a, b) => (a.dist ?? 0) - (b.dist ?? 0),
      fotos: (a, b) => b.fotos - a.fotos || puntaje(b) - puntaje(a),
      fui: (a, b) => b.fui - a.fui || puntaje(b) - puntaje(a),
      vistas: (a, b) => b.vistas - a.vistas || puntaje(b) - puntaje(a),
      nuevos: (a, b) => b.creado.localeCompare(a.creado),
    };
    return r.sort(por[orden === "cerca" && !yo ? "relevancia" : orden]);
  }, [conDist, pasa, orden, yo]);

  const n = { libre: filtrados.filter((x) => x.tipo === "libre").length, renta: filtrados.filter((x) => x.tipo === "renta").length };
  const puntos: Punto[] = useMemo(() => [...filtrados, ...(yo ? [{ id: "yo", lat: yo.lat, lng: yo.lng, tipo: "yo" as const, titulo: "Estás aquí", href: "#" }] : [])], [filtrados, yo]);
  // Lo que se ve en la lista (la página actual; en el celular, todo lo que ya se cargó con «Ver más»): se enciende en el mapa.
  const paginas = Math.max(1, Math.ceil(filtrados.length / tam));
  const pag = Math.min(pagina, paginas);
  const visibles = useMemo(() => filtrados.slice(celular ? 0 : (pag - 1) * tam, pag * tam), [filtrados, celular, pag, tam]);
  const enfoque = useMemo(() => (filtrados.length > visibles.length ? new Set(visibles.map((x) => x.id)) : undefined), [filtrados, visibles]);
  const sinFiltros = aporta === null && !entidad && !cat && !q && !yo && tipo === "todos" && !inicial.entidad && !inicial.cat;

  // Spot de la semana: el que el admin destaque; si no, el que eligió el sistema esta semana.
  const manual = spots?.find((s) => s.destacado);
  const deSemana = manual ?? spots?.find((s) => s.id === semana?.id);
  const etiquetaSemana = manual ? "Spot destacado" : `Spot de la semana · ${semana?.texto ?? ""}`;

  // Una página de estado o tipo sin spots no debe aparecer en Google (contenido vacío).
  const vacia = spots !== null && (inicial.entidad || inicial.cat) && !spots.some((s) => (!inicial.entidad || s.entidad === inicial.entidad) && (!inicial.cat || s.categoria === inicial.cat));
  useEffect(() => {
    if (!vacia) return;
    const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex"; document.head.appendChild(m);
    return () => m.remove();
  }, [vacia]);

  const limpiar = () => { setTipo("todos"); setEntidad(inicial.entidad ?? ""); setCat(inicial.cat ?? ""); setQ(""); setYo(null); setOrden("relevancia"); };

  return (
    <section className="fx-explorar" data-vista={vista}>
      <div className="fx-explorar-filtros">
        <input type="search" placeholder="Buscar spot, ciudad o estado" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
        <div className="fx-explorar-chips">
        <button type="button" className={`fx-cerca${yo ? " is-on" : ""}`} onClick={cercaDeMi} aria-pressed={!!yo}>◎ {yo ? "Cerca de mí ✕" : "Cerca de mí"}</button>
        {yo && (
          <select value={radio} onChange={(e) => setRadio(+e.target.value)} aria-label="Distancia">
            {RADIOS.map((r) => <option key={r} value={r}>{r ? `Hasta ${r} km` : "Más de 150 km (todo)"}</option>)}
          </select>
        )}
        <select value={entidad} onChange={(e) => setEntidad(e.target.value)} aria-label="Estado">
          <option value="">Todo México{spots ? ` (${cuenta(conteos.entidad, "")})` : ""}</option>
          {entidades.map((x) => { const c = cuenta(conteos.entidad, x); return <option key={x} value={x} disabled={!!spots && !c && x !== entidad}>{spots ? `${x} (${c})` : x}</option>; })}
        </select>
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Tipo de lugar">
          <option value="">Todo tipo de lugar{spots ? ` (${cuenta(conteos.cat, "")})` : ""}</option>
          {Object.entries(categorias).map(([k, v]) => { const c = cuenta(conteos.cat, k); return <option key={k} value={k} disabled={!!spots && !c && k !== cat}>{spots ? `${v} (${c})` : v}</option>; })}
        </select>
        <div className="fx-tabs" role="tablist" aria-label="Tipo de spot">
          <button role="tab" aria-selected={tipo === "todos"} onClick={() => setTipo("todos")}>Todos{spots && <span>{cuenta(conteos.tipo, "todos")}</span>}</button>
          <button role="tab" aria-selected={tipo === "libre"} onClick={() => setTipo("libre")}><i className="fx-dot fx-dot-libre" />Libres{spots && <span>{cuenta(conteos.tipo, "libre")}</span>}</button>
          <button role="tab" aria-selected={tipo === "renta"} onClick={() => setTipo("renta")}><i className="fx-dot fx-dot-renta" />En renta{spots && <span>{cuenta(conteos.tipo, "renta")}</span>}</button>
        </div>
        </div>
      </div>
      {geo && <p className="fx-muted fx-small" role="status">{geo}</p>}
      {aporta !== null && (
        <div id="gana-puntos" className="fx-gana fx-ancla">
          <div className="fx-gana-txt">
            <p className="fx-gana-t">★ Gana puntos aportando</p>
            <p className="fx-small">Elige cómo quieres sumar. Cada aporte sale con tu nombre, sube tu nivel y te acerca a tus insignias.</p>
          </div>
          <div className="fx-gana-ops" role="group" aria-label="Cómo quieres aportar">
            <button type="button" aria-pressed={aporta === "foto"} onClick={() => { setAporta(aporta === "foto" ? "" : "foto"); setTipo("todos"); }}>
              <b>Sube la primera foto</b><span>+1 por foto · {faltan.foto} spots sin fotos</span></button>
            <button type="button" aria-pressed={aporta === "tips"} onClick={() => { setAporta(aporta === "tips" ? "" : "tips"); setTipo("todos"); }}>
              <b>Completa tips y acceso</b><span>+4 por spot · {faltan.tips} por completar</span></button>
            <Link href="/fotografos/spots/agregar/"><b>Comparte un spot nuevo</b><span>+5 al aprobarse</span></Link>
            <Link href="/fotografos/cuenta/"><b>Ve tu nivel</b><span>Puntos, insignias y dónde sumar</span></Link>
          </div>
          <button type="button" className="fx-gana-x" aria-label="Cerrar Gana puntos" onClick={() => setAporta(null)}>✕</button>
        </div>
      )}

      <div className="fx-explorar-cuerpo">
        <div className="fx-explorar-lista">
          {sinFiltros && deSemana && (
            <Link href={`/fotografos/spots/${deSemana.slug}/`} className="fx-semana" onMouseEnter={() => setActivo(`s${deSemana.id}`)} onMouseLeave={() => setActivo(undefined)}>
              {deSemana.mini && <ImgEncuadre src={deSemana.mini.replace("t=1&", "")} alt="" loading="lazy" encuadre={deSemana.encuadre} />}
              <span><small>{etiquetaSemana}</small><b>{deSemana.nombre}</b><span>{[deSemana.ciudad, deSemana.entidad].filter(Boolean).join(", ")}</span></span>
            </Link>
          )}
          <div className="fx-explorar-cuenta fx-ancla" ref={lista}>
            <p><b>{filtrados.length}</b> {filtrados.length === 1 ? "lugar" : "lugares"}{yo && radio ? ` a menos de ${radio} km` : ""}
              <span className="fx-muted"> · {n.libre} libres · {n.renta} en renta</span></p>
            <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)} aria-label="Ordenar">
              {(Object.keys(ordenes) as Orden[]).filter((k) => k !== "cerca" || yo).map((k) => <option key={k} value={k}>{ordenes[k]}</option>)}
            </select>
          </div>

          {spots === null ? <p className="fx-muted">Cargando spots…</p> : filtrados.length === 0 ? (
            <div className="fx-empty">
              <p>No hay lugares con esos filtros{yo && radio ? ` a menos de ${radio} km` : ""}.</p>
              {yo && radio > 0 && radio < 150 && <button className="fx-btn fx-btn-ghost fx-btn-chico" onClick={() => setRadio(RADIOS[RADIOS.indexOf(radio) + 1])}>Buscar hasta {RADIOS[RADIOS.indexOf(radio) + 1]} km</button>}{" "}
              <button className="fx-btn fx-btn-ghost fx-btn-chico" onClick={limpiar}>Quitar filtros</button>
            </div>
          ) : (
            <div className="fx-spot-grid">
              {visibles.map((p) => (
                <article key={p.id} className={`fx-spot-card fx-spot-${p.tipo}${activo === p.id ? " is-activo" : ""}`} onMouseEnter={() => setActivo(p.id)} onMouseLeave={() => setActivo(undefined)}>
                  {p.mini ? <img src={p.mini} alt="" loading="lazy" width={320} height={220} /> : <span className="fx-spot-sinfoto">Sin fotos todavía</span>}
                  <div>
                    <span className="fx-spot-tipo">{p.tipo === "renta" ? "En renta" : "Spot libre"}{p.dist !== undefined && <> · {distTxt(p.dist)}</>}</span>
                    <h3><Link href={p.href + (aporta === "foto" ? "#sube-tu-foto" : aporta === "tips" ? "#completar" : "")} className="fx-stretch">{p.titulo}</Link></h3>
                    {aporta !== null && p.tipo === "libre" && (p.sinFoto || p.sinTips) && <p className="fx-gana-falta">{p.sinFoto ? "Sin fotos · +1" : ""}{p.sinFoto && p.sinTips ? " · " : ""}{p.sinTips ? "Faltan tips · +4" : ""}</p>}
                    {p.sub && <p className="fx-muted fx-small">{p.sub}</p>}
                    {p.tipo === "libre" && (p.fotos > 0 || p.fui > 0) && (
                      <p className="fx-spot-datos">{p.fotos > 0 && <span>{p.fotos} {p.fotos === 1 ? "foto" : "fotos"}</span>}{p.fui > 0 && <span>✓ {p.fui} ya {p.fui === 1 ? "fue" : "fueron"}</span>}</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
          {spots !== null && <Paginacion total={filtrados.length} pagina={pag} porPagina={tam} alCambiar={irA} alCambiarTam={setTam} acumula={celular} />}
        </div>

        <div className="fx-explorar-mapa">
          <Mapa puntos={puntos} alto="100%" resaltar={activo} enfoque={enfoque} />
        </div>
      </div>

      <button type="button" className="fx-explorar-cambiar" onClick={(e) => { setVista(vista === "lista" ? "mapa" : "lista"); (e.currentTarget.parentElement as HTMLElement).scrollIntoView(); }}>
        {vista === "lista" ? "Ver mapa" : "Ver lista"}
      </button>
    </section>
  );
}
