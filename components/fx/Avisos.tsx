"use client";
// Avisos dentro del sitio: la campanita del menú (cuántos hay sin ver) y «Novedades» en el panel.
// Solo se consulta si el navegador tiene la pista de sesión (cookie wm_hay): quien no ha entrado no hace ninguna llamada.
import Link from "next/link";
import { useEffect, useState } from "react";

export type Aviso = { id: number; texto: string; liga: string; creado: string; nuevo: boolean };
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
    <Link href="/fotografos/cuenta/#novedades" className="fx-campana" aria-label={`${n} ${n === 1 ? "aviso nuevo" : "avisos nuevos"}`} onClick={alAbrir}>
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
export function Novedades() {
  const [avisos, setAvisos] = useState<Aviso[] | null>(null);
  useEffect(() => {
    pedir().then((j) => {
      if (!j?.ok) return;
      setAvisos(j.avisos);
      if (j.nuevos > 0) fetch("/api/avisos.php", { method: "POST", credentials: "same-origin" }).then(() => dispatchEvent(new Event(EVENTO))).catch(() => {});
      if (location.hash === "#novedades") setTimeout(() => document.getElementById("novedades")?.scrollIntoView({ block: "start" }), 50);
    });
  }, []);
  if (!avisos?.length) return null;
  return (
    <section id="novedades" className="fx-novedades fx-ancla" aria-label="Novedades">
      <h2 className="fx-h3">Novedades</h2>
      <ul>
        {avisos.slice(0, 8).map((a) => (
          <li key={a.id} className={a.nuevo ? "is-nuevo" : ""}>
            {a.liga ? <Link href={a.liga}>{a.texto}</Link> : <span>{a.texto}</span>}
            <small className="fx-muted">{cuando(a.creado)}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}
