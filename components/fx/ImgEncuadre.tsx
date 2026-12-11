"use client";
// Foto con su encuadre «x,y,z» (centro del recorte en fracciones de la foto y zoom), igual que lo calcula el servidor
// para las miniaturas y como se ve en el editor, sea cual sea la proporción del marco donde se pinta.
// (object-position en % no sirve: «50% 27%» no es «centro en el 27%», y en una foto vertical recortaba cabezas.)
// La imagen debe llenar su marco con object-fit: cover; con zoom, el contenedor debe tener overflow: hidden.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ImgHTMLAttributes } from "react";
import { leer, relleno } from "./Encuadre";

export function estiloEncuadre(img: HTMLImageElement, e?: string | null): CSSProperties | undefined {
  if (!e) return undefined;
  // Foto completa: entera en el marco; el relleno lo pone el componente detrás (el img se posiciona para quedar encima).
  if (relleno(e)) return { objectFit: "contain", ...(getComputedStyle(img).position === "static" ? { position: "relative" } : {}) };
  const [x, y, z] = leer(e);
  const W = img.naturalWidth, H = img.naturalHeight, bw = img.clientWidth, bh = img.clientHeight;
  if (!W || !H || !bw || !bh) return undefined;
  const s = Math.max(bw / W, bh / H) * z;
  const L = Math.max(0, Math.min(W * s - bw, x * W * s - bw / 2));
  const T = Math.max(0, Math.min(H * s - bh, y * H * s - bh / 2));
  const r = (n: number) => Math.round(n * 10) / 10;
  if (z <= 1.001) return { objectPosition: `${-r(L)}px ${-r(T)}px` };
  // Con zoom: la foto a cover, corrida (p, q) dentro del marco, y escalada z veces alrededor de (ox, oy).
  // Lo que se ve tiene que salir de lo que el marco pinta sin escalar (object-fit recorta a la caja): con p = L/z
  // el origen queda en 0, pero p no puede pasar de lo que sobra de la foto; si pasa, el origen se corre (sigue en [0, ancho]).
  const s0 = s / z;
  const p = Math.min(L / z, W * s0 - bw), q = Math.min(T / z, H * s0 - bh);
  return { objectPosition: `${-r(p)}px ${-r(q)}px`, transform: `scale(${z})`, transformOrigin: `${r((L - p * z) / (z - 1))}px ${r((T - q * z) / (z - 1))}px` };
}

type Props = ImgHTMLAttributes<HTMLImageElement> & { encuadre?: string | null };

export default function ImgEncuadre({ encuadre, style, onLoad, ...resto }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [pos, setPos] = useState<CSSProperties | undefined>();
  const medir = useCallback(() => { if (ref.current) setPos(estiloEncuadre(ref.current, encuadre)); }, [encuadre]);
  useEffect(() => {
    const img = ref.current;
    if (!img) return;
    if (img.complete) medir();
    const ro = new ResizeObserver(medir);
    ro.observe(img);
    return () => ro.disconnect();
  }, [medir, resto.src]);
  const r = relleno(encuadre);
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  const img = <img ref={ref} {...resto} style={{ ...style, ...(r ? { objectFit: "contain" } : {}), ...pos }} onLoad={(ev) => { medir(); onLoad?.(ev); }} />;
  if (!r) return img;
  return <>
    <span className="img-relleno" aria-hidden="true" style={{ background: r === "b" ? "#fff" : "#0e0b09" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {r === "d" && <img src={resto.src} alt="" loading="lazy" />}
    </span>
    {img}
  </>;
}
