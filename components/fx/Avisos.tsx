"use client";
// Avisos dentro del sitio: la campanita del menú (cuántos hay sin ver) y «Novedades» en el panel.
// Solo se consulta si el navegador tiene la pista de sesión (cookie wm_hay): quien no ha entrado no hace ninguna llamada.
import Link from "next/link";
import { useEffect, useState } from "react";

export type Aviso = { id: number; texto: string; liga: string; creado: string; nuevo: boolean };
export const IR_NOVEDADES = "fx-ir-novedades"; // si ya está en el panel, la campanita abre la pestaña de novedades
const EVENTO = "fx-avisos"; // el panel avisa a la campanita cuando marca todo como visto

const haySesion = () => typeof document !== "undefined" && /(?:^|;\s*)wm_hay=1/.test(document.cookie);
const pedir = () => fetch("/api/avisos.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

export function Campanita({ alAbrir }: { alAbrir?: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!haySesion()) return;
    pedir().then((j) => j?.ok && setN(j.nuevos));
    const visto = () => setN(0);
    addEventListener(EVENTO, visto);
    return () => removeEventListener(EVENTO, visto);
  }, []);
  if (!n) return null;
  return (
    <Link href="/fotografos/cuenta/#novedades" className="fx-campana" aria-label={`${n} ${n === 1 ? "aviso nuevo" : "avisos nuevos"}`} onClick={() => { alAbrir?.(); dispatchEvent(new Event(IR_NOVEDADES)); }}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z" /></svg>
      <span>{n > 9 ? "9+" : n}</span>
    </Link>
  );
}

const cuando = (f: string) => {
  const d = new Date(f.replace(" ", "T"));
  const dias = Math.floor((Date.now() - d.getTime()) / 864e5);
  return dias < 1 ? "hoy" : dias === 1 ? "ayer" : dias < 7 ? `hace ${dias} días` : d.toLocaleDateString("es-MX", { day: "numeric", month: "short" });
};

// En el panel: lo último que pasó con lo que la persona aporta. Al verlo, se marca como visto.
// soloNuevos: versión corta para arriba del panel (solo lo que no ha visto, máximo 3); sin avisos nuevos no se pinta.
export function Novedades({ soloNuevos = false, alVerTodo }: { soloNuevos?: boolean; alVerTodo?: () => void } = {}) {
  const [avisos, setAvisos] = useState<Aviso[] | null>(null);
  useEffect(() => {
    pedir().then((j) => {
      if (!j?.ok) return;
      setAvisos(j.avisos);
      if (j.nuevos > 0) fetch("/api/avisos.php", { method: "POST", credentials: "same-origin" }).then(() => dispatchEvent(new Event(EVENTO))).catch(() => {});
      if (location.hash === "#novedades") setTimeout(() => document.getElementById("novedades")?.scrollIntoView({ block: "start" }), 50);
    });
  }, []);
  const lista = soloNuevos ? (avisos ?? []).filter((a) => a.nuevo) : avisos ?? [];
  if (!lista.length) return null;
  return (
    <section id={soloNuevos ? undefined : "novedades"} className={`fx-novedades fx-ancla${soloNuevos ? " is-corta" : ""}`} aria-label="Novedades">
      <h2 className="fx-h3">{soloNuevos ? `${lista.length === 1 ? "1 novedad" : `${lista.length} novedades`}` : "Novedades"}</h2>
      <ul>
        {lista.slice(0, soloNuevos ? 3 : 8).map((a) => (
          <li key={a.id} className={a.nuevo ? "is-nuevo" : ""}>
            {a.liga ? <Link href={a.liga}>{a.texto}</Link> : <span>{a.texto}</span>}
            <small className="fx-muted">{cuando(a.creado)}</small>
          </li>
        ))}
      </ul>
      {soloNuevos && alVerTodo && <button type="button" className="fx-link-btn fx-small" onClick={alVerTodo}>{lista.length > 3 ? `Ver las ${lista.length}` : "Ver todas"} y tu nivel</button>}
    </section>
  );
}

// Campana dentro de «Mi nivel»: las novedades se despliegan ahí mismo (no ocupan lugar en la página).
// Se abre sola si llegas desde la campanita del encabezado (#novedades). Al abrirla se marcan como vistas.
export function CampanaNovedades() {
  const [avisos, setAvisos] = useState<Aviso[] | null>(null);
  const [nuevos, setNuevos] = useState(0);
  const [abierta, setAbierta] = useState(false);
  const marcar = () => fetch("/api/avisos.php", { method: "POST", credentials: "same-origin" }).then(() => { setNuevos(0); dispatchEvent(new Event(EVENTO)); }).catch(() => {});
  useEffect(() => {
    pedir().then((j) => {
      if (!j?.ok) return;
      setAvisos(j.avisos); setNuevos(j.nuevos);
      if (location.hash === "#novedades") { setAbierta(true); if (j.nuevos > 0) marcar(); }
    });
    const ir = () => { setAbierta(true); marcar(); };
    addEventListener(IR_NOVEDADES, ir);
    return () => removeEventListener(IR_NOVEDADES, ir);
  }, []);
  useEffect(() => {
    if (!abierta) return;
    const cerrar = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as HTMLElement).closest(".fx-campana-nivel")) setAbierta(false);
    };
    addEventListener("click", cerrar); addEventListener("keydown", cerrar);
    return () => { removeEventListener("click", cerrar); removeEventListener("keydown", cerrar); };
  }, [abierta]);
  if (!avisos?.length) return null;
  const abrir = () => { setAbierta(!abierta); if (!abierta && nuevos > 0) marcar(); };
  return (
    <div className="fx-campana-nivel">
      <button type="button" aria-expanded={abierta} aria-label={nuevos ? `${nuevos} novedades nuevas` : "Novedades"} onClick={abrir}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z" /></svg>
        {nuevos > 0 && <span>{nuevos > 9 ? "9+" : nuevos}</span>}
      </button>
      {abierta && (
        <div className="fx-campana-pop" role="dialog" aria-label="Novedades">
          <p className="fx-campana-tit">Novedades</p>
          <ul>
            {avisos.slice(0, 12).map((a) => (
              <li key={a.id} className={a.nuevo ? "is-nuevo" : ""}>
                {a.liga ? <Link href={a.liga}>{a.texto}</Link> : <span>{a.texto}</span>}
                <small>{cuando(a.creado)}</small>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
