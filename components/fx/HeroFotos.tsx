"use client";

import { useEffect, useState } from "react";

type Foto = { url: string; lugar: string; hora: string; alt: string; enfoque: string };
const PRIMERA: Foto = { url: "/img/fotografos/hero-bernal.webp", lugar: "Peña de Bernal, Querétaro", hora: "7:12 p. m.", alt: "Atardecer sobre la Peña de Bernal y los techos del pueblo", enfoque: "50,40" };
const CADA_MS = 7000;
const posicion = (e: string) => { const [x, y] = e.split(",").map(Number); return `${x ?? 50}% ${y ?? 40}%`; };

// Fondo del hero: las fotos que se eligen en el backoffice, una tras otra con fundido. La primera llega ya en el HTML.
export default function HeroFotos() {
  const [fotos, setFotos] = useState<Foto[]>([PRIMERA]);
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  useEffect(() => {
    fetch("/api/hero.php").then((r) => (r.ok ? r.json() : null)).then((j) => j?.fotos?.length && setFotos(j.fotos)).catch(() => {});
    setPausa(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (fotos.length < 2 || pausa) return;
    // Precarga la siguiente para que el fundido no muestre una foto a medias.
    const sig = new Image(); sig.src = fotos[(i + 1) % fotos.length].url;
    const t = setTimeout(() => setI((i + 1) % fotos.length), CADA_MS);
    return () => clearTimeout(t);
  }, [i, fotos, pausa]);
  const actual = fotos[i] ?? PRIMERA;

  return (
    <>
      <div className="fx-hero-fotos">
        {fotos.map((f, k) => (
          k === 0 && f.url === PRIMERA.url ? (
            <picture key={f.url} className={k === i ? "is-on" : ""}>
              <source media="(max-width: 700px)" srcSet="/img/fotografos/hero-bernal-m.webp" />
              <img src={f.url} alt={k === i ? f.alt : ""} fetchPriority="high" width={1920} height={1080} style={{ objectPosition: posicion(f.enfoque) }} />
            </picture>
          ) : (
            <picture key={f.url} className={k === i ? "is-on" : ""}>
              {/* Solo se descargan cuando les toca (o la anterior las precarga). */}
              {(k === i || k === (i + 1) % fotos.length || k < i) && <img src={f.url} alt={k === i ? f.alt : ""} style={{ objectPosition: posicion(f.enfoque) }} />}
            </picture>
          )
        ))}
      </div>
      {fotos.length > 1 && (
        <div className="fx-hero-puntos" role="group" aria-label="Fotos del fondo">
          {fotos.map((f, k) => <button key={f.url} aria-label={f.lugar || `Foto ${k + 1}`} aria-current={k === i} onClick={() => { setI(k); setPausa(true); }} />)}
        </div>
      )}
      <p className="fx-credit" aria-live="off">{[actual.lugar, actual.hora].filter(Boolean).join(" · ")}</p>
    </>
  );
}
