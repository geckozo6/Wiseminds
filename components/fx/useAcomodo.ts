"use client";
// Acomodar una foto arrastrándola dentro de su marco (el mismo que ve la gente): centro (x, y) y zoom z, en vivo.
import { useRef, useState } from "react";
import { leer, relleno } from "./Encuadre";

export type Acomodo = { x: number; y: number; z: number };

export const textoAcomodo = (a: Acomodo) => `${a.x.toFixed(4)},${a.y.toFixed(4)},${a.z.toFixed(3)}`;

export function useAcomodo() {
  const [acomodo, setAcomodo] = useState<Acomodo | null>(null);
  const marco = useRef<HTMLElement | null>(null);
  const arrastre = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  // Medidas para pasar de pixeles arrastrados a fracciones de la foto, y no dejar que se salga del marco.
  const medidas = (z: number) => {
    const b = marco.current, img = b?.querySelector("img");
    if (!img || !b || !img.naturalWidth) return null;
    const s = Math.max(b.clientWidth / img.naturalWidth, b.clientHeight / img.naturalHeight) * z;
    return { W: img.naturalWidth * s, H: img.naturalHeight * s, bw: b.clientWidth, bh: b.clientHeight };
  };
  const ajustar = (x: number, y: number, z: number): Acomodo => {
    const m = medidas(z);
    if (!m) return { x, y, z };
    const hx = m.bw / (2 * m.W), hy = m.bh / (2 * m.H);
    return { x: Math.min(1 - hx, Math.max(hx, x)), y: Math.min(1 - hy, Math.max(hy, y)), z };
  };
  const empezar = (el: HTMLElement | null, encuadre?: string | null) => {
    marco.current = el;
    const [x, y, z] = relleno(encuadre) ? [0.5, 0.5, 1] : leer(encuadre);
    setAcomodo(ajustar(x, y, z));
  };
  const zoom = (z: number) => acomodo && setAcomodo(ajustar(acomodo.x, acomodo.y, z));
  const cancelar = () => { setAcomodo(null); arrastre.current = null; };
  // Se ponen en el marco que se está acomodando.
  const manejadores = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (!acomodo || e.currentTarget !== marco.current) return;
      e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
      arrastre.current = { px: e.clientX, py: e.clientY, x: acomodo.x, y: acomodo.y };
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const a = arrastre.current; if (!a || !acomodo) return;
      const m = medidas(acomodo.z); if (!m) return;
      setAcomodo(ajustar(a.x - (e.clientX - a.px) / m.W, a.y - (e.clientY - a.py) / m.H, acomodo.z));
    },
    onPointerUp: () => { arrastre.current = null; },
    onPointerCancel: () => { arrastre.current = null; },
  };
  return { acomodo, empezar, zoom, cancelar, manejadores, marco };
}
