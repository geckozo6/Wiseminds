"use client";

import Paginacion, { useCelular } from "./Paginacion";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { entidades, tiposSesion } from "@/lib/spots";
import { money } from "@/lib/site";

export type Persona = {
  nombre: string; perfil: string; pagina: string; especialidad: string; ciudad: string; desde: number | null; foto: string; avatar: string; sesiones: string[]; disponible?: boolean;
  entidades: string[]; spots: number; fotos: number; datos: number; puntos: number; insignias: string[]; nivel?: { n: number; nombre: string }; creado: string; ejemplo?: boolean; fotos_estado?: Record<string, string>;
};

// Perfiles de ejemplo: llenan la comunidad mientras haya menos de 4 reales y se van solos cuando los hay.
// Van marcados como ejemplo, sin liga a perfil ni a reservas, y no presumen aportes al mapa que no existen.
const ej = (nombre: string, especialidad: string, ciudad: string, entidad: string, foto: string, sesiones: string[], desde: number): Persona => ({
  nombre, perfil: "", pagina: "", especialidad, ciudad, desde, foto: `/img/fotografos/comunidad/${foto}.webp`, avatar: "", sesiones, disponible: true,
  entidades: [entidad], spots: 0, fotos: 0, datos: 0, puntos: 0, insignias: [], creado: "", ejemplo: true,
});
export const EJEMPLOS: Persona[] = [
  ej("Valeria Ortega", "Bodas y playa", "Puerto Vallarta, Jalisco", "Jalisco", "vallarta-cenital", ["sociales", "pareja", "eventos"], 2400),
  ej("Rodrigo Salas", "Arquitectura y ciudad", "Ciudad de México", "Ciudad de México", "cdmx-reforma", ["corporativo", "inmobiliaria", "retrato"], 3200),
  ej("Camila Reyes", "Dron y paisaje", "Sayulita, Nayarit", "Nayarit", "vallarta-rocas", ["pareja", "familia", "publicidad"], 1800),
];
export const conEjemplos = (reales: Persona[]) => (reales.length >= 4 ? reales : [...reales, ...EJEMPLOS]);

// Relevancia: quien aporta más sube; tener página de reservas y foto ayuda a que la tarjeta sirva.
const relevancia = (p: Persona) => p.puntos + (p.pagina ? 25 : 0) + (p.foto ? 5 : 0);
const sinAcentos = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const ordenes = { relevancia: "Más relevantes", activos: "Más activos", nuevos: "Recién llegados", nombre: "Nombre (A–Z)" } as const;
type Orden = keyof typeof ordenes;
const PAGINA = 24;

export function usePersonas() {
  const [personas, setPersonas] = useState<Persona[] | null>(null);
  useEffect(() => {
    fetch("/api/directorio.php").then((r) => (r.ok ? r.json() : null)).then((j) => setPersonas(j?.personas ?? [])).catch(() => setPersonas([]));
  }, []);
  return personas;
}
export const ordenar = (l: Persona[]) => [...l].sort((a, b) => Number(!!a.ejemplo) - Number(!!b.ejemplo) || relevancia(b) - relevancia(a) || a.nombre.localeCompare(b.nombre, "es"));

export function TarjetaPersona({ p, estado }: { p: Persona; estado?: string }) {
  const lugar = p.ciudad || p.entidades[0] || "";
  const img = (estado && p.fotos_estado?.[estado]) || p.foto;
  const resumen = [p.spots && `${p.spots} ${p.spots === 1 ? "spot" : "spots"}`, p.fotos && `${p.fotos} ${p.fotos === 1 ? "foto" : "fotos"}`].filter(Boolean).join(" · ");
  const foto = (
    <>
      {img ? <img src={img} alt="" loading="lazy" width={592} height={658} /> : <span className="fx-miembro-inicial" aria-hidden="true">{p.nombre.slice(0, 1)}</span>}
      {p.pagina ? <span className="fx-miembro-sello">Reserva sesiones</span> : p.disponible ? <span className="fx-miembro-sello">● Disponible</span> : null}
    </>
  );
  return (
    <article className={`fx-person fx-miembro${p.ejemplo ? " fx-person-ejemplo" : ""}`}>
      {p.ejemplo ? <span className="fx-miembro-foto">{foto}</span> : <Link href={p.perfil} className="fx-miembro-foto" aria-label={`Perfil de ${p.nombre}`}>{foto}</Link>}
      {p.avatar && <img src={p.avatar} alt="" className="fx-miembro-avatar" width={56} height={56} loading="lazy" />}
      <div>
        <h3>{p.ejemplo ? p.nombre : <Link href={p.perfil}>{p.nombre}</Link>}</h3>
        {(p.especialidad || lugar) && <p className="fx-muted">{[p.especialidad, lugar].filter(Boolean).join(" · ")}</p>}
        {p.sesiones?.length > 0 && <p className="fx-small fx-miembro-sesiones">{p.sesiones.slice(0, 3).map((x) => (tiposSesion[x] ?? x).replace(/ \(.*\)$/, "")).join(" · ")}{p.sesiones.length > 3 ? ` +${p.sesiones.length - 3}` : ""}</p>}
        {resumen && <p className="fx-small">{resumen} en el mapa</p>}
        {p.desde ? <p className="fx-small">Sesiones desde <b data-ejemplo={p.ejemplo ? "" : undefined}>{money(p.desde)}</b></p> : null}
        {p.nivel && p.nivel.n > 1 && <p><span className="fx-nivel-chip">Nivel {p.nivel.n} · {p.nivel.nombre}</span></p>}
        {p.insignias.length > 0 && <ul className="fx-insignias">{p.insignias.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul>}
        {p.ejemplo ? <p className="fx-ejemplo-nota">Perfil de ejemplo</p> : (
          <p className="fx-miembro-ligas">
            <Link href={p.perfil}>Ver perfil</Link>
            {p.pagina && <Link href={p.pagina} className="fx-miembro-reservar">Reservar sesión →</Link>}
          </p>
        )}
      </div>
    </article>
  );
}

// Directorio completo: buscar, filtrar por estado y tipo, ordenar y ver de 24 en 24.
export default function DirectorioComunidad() {
  const reales = usePersonas();
  const personas = useMemo(() => (reales ? conEjemplos(reales) : null), [reales]);
  const [q, setQ] = useState("");
  const [entidad, setEntidad] = useState("");
  const [tipo, setTipo] = useState<"todos" | "pagina" | "mapa">("todos");
  const [orden, setOrden] = useState<Orden>("relevancia");
  const [sesion, setSesion] = useState("");
  const [pagina, setPagina] = useState(1);
  const [tam, setTam] = useState(PAGINA);
  const celular = useCelular();
  useEffect(() => setPagina(1), [q, entidad, tipo, orden, sesion, tam]);

  const filtrados = useMemo(() => {
    const t = sinAcentos(q.trim());
    const l = (personas ?? []).filter((p) =>
      (tipo === "todos" || (tipo === "pagina" ? !!p.pagina : p.spots + p.fotos > 0)) &&
      (!sesion || p.sesiones?.includes(sesion)) &&
      (!entidad || p.entidades.includes(entidad) || sinAcentos(p.ciudad).includes(sinAcentos(entidad))) &&
      (!t || sinAcentos([p.nombre, p.especialidad, p.ciudad, ...p.entidades, ...p.insignias, ...(p.sesiones ?? []).map((x) => tiposSesion[x] ?? x)].join(" ")).includes(t)));
    if (orden === "relevancia") return ordenar(l);
    return l.sort((a, b) => (orden === "activos" ? b.puntos - a.puntos : orden === "nuevos" ? b.creado.localeCompare(a.creado) : 0) || a.nombre.localeCompare(b.nombre, "es"));
  }, [personas, q, entidad, tipo, orden, sesion]);

  // Solo los estados donde hay alguien, para no ofrecer filtros vacíos.
  const conGente = useMemo(() => entidades.filter((e) => personas?.some((p) => p.entidades.includes(e) || sinAcentos(p.ciudad).includes(sinAcentos(e)))), [personas]);
  const nPagina = personas?.filter((p) => p.pagina).length ?? 0;
  const conSesion = useMemo(() => Object.keys(tiposSesion).filter((k) => personas?.some((p) => p.sesiones?.includes(k))), [personas]);

  if (personas === null) return <p className="fx-muted">Cargando la comunidad…</p>;
  if (!personas.length) return (
    <div className="fx-empty"><p>Todavía no hay perfiles en la comunidad. Sé de los primeros: comparte un spot y tu perfil aparece aquí.</p>
      <Link href="/fotografos/spots/agregar/" className="fx-btn fx-btn-accent">+ Comparte un spot</Link></div>
  );

  return (
    <section className="fx-directorio">
      <div className="fx-explorar-filtros">
        <input type="search" placeholder="Buscar por nombre, especialidad o ciudad" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar en la comunidad" />
        <div className="fx-explorar-chips">
          <select value={entidad} onChange={(e) => setEntidad(e.target.value)} aria-label="Estado"><option value="">Todo México</option>{conGente.map((x) => <option key={x}>{x}</option>)}</select>
          {conSesion.length > 0 && <select value={sesion} onChange={(e) => setSesion(e.target.value)} aria-label="Tipo de sesión"><option value="">Cualquier sesión</option>{conSesion.map((k) => <option key={k} value={k}>{tiposSesion[k]}</option>)}</select>}
          <div className="fx-tabs" role="tablist" aria-label="Tipo de perfil">
            <button role="tab" aria-selected={tipo === "todos"} onClick={() => setTipo("todos")}>Todos <b>{personas.length}</b></button>
            <button role="tab" aria-selected={tipo === "pagina"} onClick={() => setTipo("pagina")}>Reservan sesiones <b>{nPagina}</b></button>
            <button role="tab" aria-selected={tipo === "mapa"} onClick={() => setTipo("mapa")}>Aportan al mapa</button>
          </div>
          <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)} aria-label="Ordenar">{Object.entries(ordenes).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
      </div>
      <p className="fx-muted fx-small" role="status">{filtrados.length} {filtrados.length === 1 ? "perfil" : "perfiles"}</p>
      {filtrados.length === 0 ? (
        <div className="fx-empty"><p>Nadie coincide con esa búsqueda.</p><button className="fx-btn fx-btn-ghost" onClick={() => { setQ(""); setEntidad(""); setTipo("todos"); setSesion(""); }}>Ver a todos</button></div>
      ) : (
        <div className="fx-people fx-people-lista">{filtrados.slice(celular ? 0 : (pagina - 1) * tam, pagina * tam).map((p) => <TarjetaPersona key={p.perfil} p={p} estado={entidad} />)}</div>
      )}
      <Paginacion total={filtrados.length} pagina={pagina} porPagina={tam} cosa="personas" alCambiar={(p) => { setPagina(p); if (!celular) scrollTo({ top: 0, behavior: "smooth" }); }} alCambiarTam={setTam} acumula={celular} />
    </section>
  );
}
