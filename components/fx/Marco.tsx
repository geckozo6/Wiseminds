"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fx } from "@/lib/fotografos";
import { sl } from "@/lib/sitiolisto";
import Logo from "./Logo";
import HoraDoradaHoy from "./HoraDoradaHoy";
import Pestanas from "./Pestanas";
import { Campanita } from "./Avisos";

// Encabezado y pie del proyecto de fotógrafos. "sobre" = flota sobre la foto del hero.
// Al bajar, el menú se queda arriba con fondo (también cuando flota sobre el hero).
const LINKS: [string, string][] = [
  ["/comunidad/", "Comunidad"],
  ["/spots/", "Spots"],
  ["/rutas/", "Rutas"],
  ["/experiencias/", "Talleres"],
  ["/guias/", "Guías"],
  ["/calendario-fotografico/", "Escena"],
  ["/#para-fotografos", "Para fotógrafos"],
  ["/#renta-tu-espacio", "Renta tu espacio"],
];

// A qué sección del menú pertenece cada ruta (para marcar dónde estás).
const SECCION: [RegExp, string][] = [
  [/^\/comunidad\//, "/comunidad/"],
  [/^\/(spots|lugares-para-fotos|locaciones)\//, "/spots/"],
  [/^\/rutas\//, "/rutas/"],
  [/^\/experiencias\//, "/experiencias/"],
  [/^\/(guias|hora-dorada|via-lactea|fase-lunar|lugares-para-sesion-de-fotos)\//, "/guias/"],
  [/^\/(calendario-fotografico|convocatorias|ganadores)\//, "/calendario-fotografico/"],
  [/^\/(empezar|ejemplo|perfil)\//, "/#para-fotografos"],
  [/^\/publicar-locacion\//, "/#renta-tu-espacio"],
  [/^\/cuenta\//, "/cuenta/"],
];
function useSeccion() {
  const [s, setS] = useState("");
  useEffect(() => {
    const ver = () => {
      const p = location.pathname.endsWith("/") ? location.pathname : `${location.pathname}/`;
      setS(SECCION.find(([r]) => r.test(p))?.[1] ?? (p === "/" && location.hash ? `/${location.hash}` : ""));
    };
    ver();
    addEventListener("hashchange", ver); addEventListener("popstate", ver);
    return () => { removeEventListener("hashchange", ver); removeEventListener("popstate", ver); };
  }, []);
  return s;
}

export function Encabezado({ sobre = false }: { sobre?: boolean }) {
  const abajo = useScroll();
  const seccion = useSeccion();
  const activo = (h: string) => (seccion === h ? { "aria-current": "page" as const, className: "is-activo" } : {});
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    if (!abierto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [abierto]);
  const cerrar = () => setAbierto(false);
  // Alto real del menú, para que las migas se peguen justo debajo (cambia con el tamaño de pantalla).
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => document.documentElement.style.setProperty("--fx-nav-h", `${Math.round(el.getBoundingClientRect().height) - 1}px`);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <>
    <header ref={ref} className={`fx-nav ${sobre ? "is-over" : ""} ${abajo || abierto ? "is-abajo" : ""} ${abierto ? "is-menu" : ""}`}>
      <div className="fx-wrap fx-nav-bar">
        <Link href="/" className="fx-brand" onClick={cerrar}><Logo className="fx-brand-logo" />{fx.name}</Link>
        <nav className="fx-links" aria-label="Principal">
          {LINKS.map(([h, t]) => <Link key={h} href={h} {...activo(h)}>{t}</Link>)}
        </nav>
        <Campanita alAbrir={cerrar} />
        <Link href="/cuenta/" className={`fx-entrar${seccion === "/cuenta/" ? " is-activo" : ""}`} aria-current={seccion === "/cuenta/" ? "page" : undefined}>Mi panel</Link>
        <Link href="/#unete" className="fx-btn fx-btn-light" onClick={cerrar}>Únete</Link>
        <button type="button" className="fx-menu-btn" aria-expanded={abierto} aria-controls="fx-menu" onClick={() => setAbierto(!abierto)}>
          <span className="fx-menu-ico" aria-hidden="true"><i /><i /><i /></span>
          <span className="fx-menu-txt">{abierto ? "Cerrar" : "Menú"}</span>
        </button>
      </div>
      {abierto && (
        <nav id="fx-menu" className="fx-menu" aria-label="Menú">
          <div className="fx-wrap">
            {LINKS.map(([h, t]) => <Link key={h} href={h} onClick={cerrar} {...activo(h)}>{t}</Link>)}
            <Link href="/cuenta/" className="fx-menu-panel" onClick={cerrar}>Mi panel →</Link>
          </div>
        </nav>
      )}
    </header>
    <Pestanas />
    </>
  );
}

const mapa: { t: string; l: [string, string][] }[] = [
  { t: "Explora", l: [["/spots/", "Mapa de spots"], ["/spots/top/", "Top de la comunidad"], ["/comunidad/", "Fotógrafos de la comunidad"], ["/lugares-para-fotos/", "Lugares por ciudad"], ["/spots/agregar/", "Comparte un spot"]] },
  { t: "Guías", l: [["/hora-dorada/", "Hora dorada hoy"], ["/via-lactea/", "Vía Láctea"], ["/fase-lunar/", "Fase lunar"], ["/guias/permisos-para-fotografiar/", "Permisos para fotografiar"], ["/guias/drones-en-mexico/", "Drones en México"], ["/guias/", "Todas las guías"]] },
  { t: "Escena", l: [["/calendario-fotografico/", "Qué fotografiar cada mes"], ["/convocatorias/", "Concursos y convocatorias"], ["/ganadores/", "Ganadores"], ["/experiencias/", "Talleres y salidas"], ["/calendario-fotografico/#agregar-evento", "Agrega un evento"]] },
  { t: "Para fotógrafos", l: [["/empezar/", "Arma tu sitio"], ["/ejemplo/", "Sitio de ejemplo"], ["/cuenta/?tab=experiencias", "Publica un taller"], ["/lugares-para-sesion-de-fotos/boda/", "Lugares para sesiones"], ["/cuenta/", "Mi panel"]] },
  { t: "Espacios", l: [["/#locaciones", "Espacios en renta"], ["/publicar-locacion/", "Publica tu espacio"], ["/#renta-tu-espacio", "Cómo funciona"]] },
];

export function Pie() {
  return (
    <footer className="fx-footer">
      <div className="fx-wrap">
        <HoraDoradaHoy />
        <div className="fx-pie-grid">
          <div className="fx-pie-marca">
            <Logo className="fx-pie-logo" />
            <p className="fx-brand">{fx.name}</p>
            <p className="fx-muted">Fotógrafos, spots y la mejor luz de México. Un mapa que armamos entre todos.</p>
            <p><a className="fx-pie-correo" href={`mailto:${fx.correo}`}>{fx.correo}</a></p>
          </div>
          {mapa.map((c) => (
            <nav key={c.t} aria-label={c.t}>
              <p className="fx-eyebrow">{c.t}</p>
              <ul>{c.l.map(([h, t]) => <li key={h}><Link href={h}>{t}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
        <div className="fx-pie-base">
          <span suppressHydrationWarning>© {new Date().getFullYear()} {fx.name} · Un proyecto de {sl.name}</span>
          <span><Link href="/aviso-de-privacidad/">Aviso de privacidad</Link> · Hecho en México</span>
        </div>
      </div>
    </footer>
  );
}

// Etiqueta visible para contenido de muestra.
export const Ejemplo = ({ children = "Ejemplo" }: { children?: React.ReactNode }) => <span className="fx-ejemplo">{children}</span>;

export function useScroll(umbral = 40) {
  const [abajo, setAbajo] = useState(false);
  useEffect(() => {
    const ver = () => setAbajo(scrollY > umbral);
    ver();
    addEventListener("scroll", ver, { passive: true });
    return () => removeEventListener("scroll", ver);
  }, [umbral]);
  return abajo;
}
