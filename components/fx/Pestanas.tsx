"use client";
// Barra de pestañas fija abajo, solo en el celular (ver .fx-pest en fotografos.css).
// Lo principal queda a un toque y al alcance del pulgar; lo demás sigue en el botón "Menú" de arriba.
// "Aportar" abre una hoja con lo que se puede sumar: un spot nuevo o una foto de uno que ya existe.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const Ico = {
  explorar: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></svg>,
  rutas: <svg viewBox="0 0 24 24"><circle cx="6" cy="18" r="2.2" /><circle cx="18" cy="6" r="2.2" /><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8" /></svg>,
  aportar: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></svg>,
  comunidad: <svg viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3" /><circle cx="17" cy="9.5" r="2.3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0M15 14.2a4.5 4.5 0 0 1 5.5 4.8" /></svg>,
};

const TABS = [
  { href: "/spots/", t: "Explorar", i: Ico.explorar, activa: (p: string) => p.startsWith("/spots") && !p.startsWith("/spots/agregar") || p.startsWith("/lugares-para") },
  { href: "/rutas/", t: "Rutas", i: Ico.rutas, activa: (p: string) => p.startsWith("/rutas") },
  { href: "", t: "Aportar", i: Ico.aportar, activa: (p: string) => p.startsWith("/spots/agregar") },
  { href: "/comunidad/", t: "Comunidad", i: Ico.comunidad, activa: (p: string) => p.startsWith("/comunidad") || p.startsWith("/f/") },
];

export default function Pestanas() {
  const ruta = usePathname() || "";
  const [hoja, setHoja] = useState(false);
  useEffect(() => {
    if (!hoja) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setHoja(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [hoja]);
  useEffect(() => setHoja(false), [ruta]);
  return (
    <>
      {hoja && (
        <div className="fx-hoja-fondo" onClick={() => setHoja(false)}>
          <div className="fx-hoja" role="dialog" aria-modal="true" aria-labelledby="fx-hoja-t" onClick={(e) => e.stopPropagation()}>
            <p id="fx-hoja-t" className="fx-hoja-t">¿Qué quieres aportar?</p>
            <Link href="/spots/agregar/" className="fx-hoja-op"><b>Un spot nuevo</b><span>Un lugar que no está en el mapa, con tus fotos.</span></Link>
            <Link href="/spots/" className="fx-hoja-op"><b>Tu foto de un spot que ya existe</b><span>Búscalo en el mapa y súbela en su ficha.</span></Link>
            <Link href="/spots/completar/" className="fx-hoja-op"><b>Datos de un spot que está incompleto</b><span>Tips, acceso o una foto para los que les falta algo.</span></Link>
            <button type="button" className="fx-hoja-cerrar" onClick={() => setHoja(false)}>Cancelar</button>
          </div>
        </div>
      )}
      <nav className="fx-pest" aria-label="Secciones">
        {TABS.map((x) => {
          const cls = `fx-pest-b ${x.activa(ruta) ? "is-activa" : ""}`;
          const dentro = <><span className="fx-pest-ico" aria-hidden="true">{x.i}</span><span>{x.t}</span></>;
          return x.href
            ? <Link key={x.t} href={x.href} className={cls} aria-current={x.activa(ruta) ? "page" : undefined}>{dentro}</Link>
            : <button key={x.t} type="button" className={cls} aria-haspopup="dialog" aria-expanded={hoja} onClick={() => setHoja(!hoja)}>{dentro}</button>;
        })}
      </nav>
    </>
  );
}
