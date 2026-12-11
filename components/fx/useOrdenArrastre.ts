"use client";
// Reordenar una lista arrastrando su asa (mouse o dedo). Cada elemento lleva data-orden={i};
// al pasar sobre otro, se mueve en vivo. Las flechas siguen ahí para quien no arrastra.
import { useRef, useState } from "react";

export function useOrdenArrastre(mover: (de: number, a: number) => void, alSoltar?: () => void) {
  const movio = useRef(false);
  const [arrastrando, setArrastrando] = useState<number | null>(null);
  const actual = useRef<number | null>(null);
  const asa = (i: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      // Si el asa es un renglón entero, sus botones y ligas siguen funcionando: no arrancan el arrastre.
      const t = e.target as HTMLElement;
      if (t !== e.currentTarget && t.closest("button, a, input, select, textarea, label")) return;
      if (e.button !== 0) return;
      e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
      actual.current = i; movio.current = false; setArrastrando(i);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (actual.current === null) return;
      // Cerca del borde de la pantalla, la página se recorre sola (para llevarla a una parada que no se ve).
      if (e.clientY > innerHeight - 70) scrollBy(0, 16); else if (e.clientY < 110) scrollBy(0, -16);
      const bajo = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-orden]");
      const j = bajo ? Number(bajo.dataset.orden) : NaN;
      if (Number.isNaN(j) || j === actual.current) return;
      mover(actual.current, j); actual.current = j; movio.current = true; setArrastrando(j);
    },
    onPointerUp: () => { const m = movio.current; actual.current = null; movio.current = false; setArrastrando(null); if (m) alSoltar?.(); },
    onPointerCancel: () => { actual.current = null; setArrastrando(null); },
    style: { touchAction: "none", cursor: "grab" } as React.CSSProperties,
  });
  return { arrastrando, asa };
}
