"use client";

import { useEffect, useState } from "react";

const LLAVE = "fx-guardadas";
const EVENTO = "fx-guardadas";

export function leerGuardadas(): string[] {
  try { return JSON.parse(localStorage.getItem(LLAVE) ?? "[]"); } catch { return []; }
}

export function useGuardadas() {
  const [g, setG] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setG(leerGuardadas());
    sync();
    window.addEventListener(EVENTO, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVENTO, sync); window.removeEventListener("storage", sync); };
  }, []);
  const toggle = (slug: string) => {
    const nuevas = leerGuardadas().includes(slug) ? leerGuardadas().filter((s) => s !== slug) : [...leerGuardadas(), slug];
    localStorage.setItem(LLAVE, JSON.stringify(nuevas));
    window.dispatchEvent(new Event(EVENTO));
  };
  return { guardadas: g, toggle };
}

// Botón de corazón para guardar una locación (se guarda en este navegador).
export default function Guardar({ slug, name }: { slug: string; name: string }) {
  const { guardadas, toggle } = useGuardadas();
  const on = guardadas.includes(slug);
  return (
    <button type="button" className={`fx-save ${on ? "is-on" : ""}`} aria-pressed={on} aria-label={on ? `Quitar ${name} de guardadas` : `Guardar ${name}`} onClick={() => toggle(slug)}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" /></svg>
    </button>
  );
}
