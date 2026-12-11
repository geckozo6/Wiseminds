"use client";

import { useEffect, useRef, useState } from "react";
import "./encuadre.css";

// Encuadre de la miniatura: «x,y,z» = centro del marco en fracciones de la foto y zoom (1 a 4).
// No recorta la foto: solo decide qué parte sale en la miniatura 3:2. El servidor hace el mismo cálculo.
export type Resultado = { encuadre: string | null; vista: string };

export function leer(e?: string | null): [number, number, number] {
  const p = (e ?? "").split(",").map(Number);
  return p.length >= 3 && p.slice(0, 3).every((n) => Number.isFinite(n)) ? [p[0], p[1], Math.min(4, Math.max(1, p[2]))] : [0.5, 0.5, 1];
}
// «Ver completa»: la foto entera en el marco y lo que sobra con relleno (d = la misma foto difuminada, b = blanco, n = negro).
export type Relleno = "d" | "b" | "n";
export const RELLENOS: [Relleno, string][] = [["d", "Difuminado"], ["b", "Blanco"], ["n", "Negro"]];
export function relleno(e?: string | null): Relleno | null {
  const m = (e ?? "").match(/,([dbn])$/);
  return m ? (m[1] as Relleno) : null;
}
const COLOR: Record<Relleno, string> = { d: "#1d1a16", b: "#ffffff", n: "#0e0b09" };

export default function Encuadre({ src, inicial, alListo, alCancelar, estilo: tema = "fx", razon: RAZON = 1.5, titulo = "Ajusta cómo se ve en la miniatura", ayuda, sinCompleta = false }: {
  src: string; inicial?: string | null; alListo: (r: Resultado) => void; alCancelar: () => void; estilo?: "fx" | "sl"; razon?: number; titulo?: string; ayuda?: string; sinCompleta?: boolean;
}) {
  const btn = (tipo: "ghost" | "accent") => (tema === "fx" ? `fx-btn fx-btn-${tipo}` : `sl-btn sl-btn-${tipo === "accent" ? "primary" : "ghost"}`);
  const marco = useRef<HTMLDivElement>(null);
  const foto = useRef<HTMLImageElement>(null);
  const [tam, setTam] = useState<{ iw: number; ih: number; F: number } | null>(null);
  const [[x, y, z], setE] = useState(() => leer(inicial));
  const [completa, setCompleta] = useState<Relleno | null>(() => (sinCompleta ? null : relleno(inicial)));
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const pellizco = useRef<{ d: number; z: number } | null>(null);

  // Tamaño del marco (cambia al girar el celular).
  useEffect(() => {
    const m = marco.current;
    if (!m) return;
    const ro = new ResizeObserver(() => setTam((t) => (t ? { ...t, F: m.clientWidth } : t)));
    ro.observe(m);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const cerrar = (e: KeyboardEvent) => e.key === "Escape" && alCancelar();
    window.addEventListener("keydown", cerrar);
    return () => window.removeEventListener("keydown", cerrar);
  }, [alCancelar]);

  // Medidas en pantalla y límites para que la foto siempre cubra el marco.
  const medidas = (zz: number) => {
    if (!tam) return null;
    const { iw, ih, F } = tam;
    const Fh = F / RAZON;
    const s = Math.max(F / iw, Fh / ih) * zz;
    return { F, Fh, dw: iw * s, dh: ih * s };
  };
  const ajustar = (xx: number, yy: number, zz: number): [number, number, number] => {
    zz = Math.min(4, Math.max(1, zz));
    const m = medidas(zz);
    if (!m) return [xx, yy, zz];
    const mx = m.F / 2 / m.dw, my = m.Fh / 2 / m.dh;
    return [Math.min(1 - mx, Math.max(mx, xx)), Math.min(1 - my, Math.max(my, yy)), zz];
  };
  // Al conocer el tamaño, el encuadre guardado se ajusta a los límites.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setE(([xx, yy, zz]) => ajustar(xx, yy, zz)), [tam]);
  const mover = (dx: number, dy: number) => {
    const m = medidas(z);
    if (m && !completa) setE(ajustar(x - dx / m.dw, y - dy / m.dh, z));
  };
  const zoom = (zz: number) => { if (!completa) setE(ajustar(x, y, zz)); };

  const abajo = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedos.current.size === 2) {
      const [a, b] = [...dedos.current.values()];
      pellizco.current = { d: Math.hypot(a.x - b.x, a.y - b.y), z };
    }
  };
  const mueve = (e: React.PointerEvent) => {
    const antes = dedos.current.get(e.pointerId);
    if (!antes) return;
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedos.current.size === 2 && pellizco.current) {
      const [a, b] = [...dedos.current.values()];
      zoom(pellizco.current.z * (Math.hypot(a.x - b.x, a.y - b.y) / pellizco.current.d));
    } else if (dedos.current.size === 1) mover(e.clientX - antes.x, e.clientY - antes.y);
  };
  const arriba = (e: React.PointerEvent) => {
    dedos.current.delete(e.pointerId);
    if (dedos.current.size < 2) pellizco.current = null;
  };
  const teclas = (e: React.KeyboardEvent) => {
    const paso = 12;
    const k: Record<string, () => void> = {
      ArrowLeft: () => mover(paso, 0), ArrowRight: () => mover(-paso, 0), ArrowUp: () => mover(0, paso), ArrowDown: () => mover(0, -paso),
      "+": () => zoom(z + 0.1), "=": () => zoom(z + 0.1), "-": () => zoom(z - 0.1),
    };
    if (k[e.key]) { e.preventDefault(); k[e.key](); }
  };

  // La rueda del ratón hace zoom (con listener no pasivo para que no se mueva la página).
  useEffect(() => {
    const m = marco.current;
    if (!m) return;
    const rueda = (e: WheelEvent) => { e.preventDefault(); if (!completa) setE(([xx, yy, zz]) => ajustar(xx, yy, zz * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); };
    m.addEventListener("wheel", rueda, { passive: false });
    return () => m.removeEventListener("wheel", rueda);
  });

  const guardar = () => {
    const img = foto.current;
    const m = medidas(z);
    if (!img || !m || !tam) return;
    // Vista previa local (la miniatura real la genera el servidor con el mismo encuadre).
    const c = document.createElement("canvas");
    c.width = 300; c.height = Math.round(300 / RAZON);
    const g = c.getContext("2d");
    if (g && completa) {
      g.fillStyle = COLOR[completa]; g.fillRect(0, 0, c.width, c.height);
      if (completa === "d") { g.filter = "blur(12px) brightness(.7)"; const k = Math.max(c.width / tam.iw, c.height / tam.ih); g.drawImage(img, (c.width - tam.iw * k) / 2, (c.height - tam.ih * k) / 2, tam.iw * k, tam.ih * k); g.filter = "none"; }
      const k = Math.min(c.width / tam.iw, c.height / tam.ih);
      g.drawImage(img, (c.width - tam.iw * k) / 2, (c.height - tam.ih * k) / 2, tam.iw * k, tam.ih * k);
    } else if (g) {
      const w = (m.F / m.dw) * tam.iw, h = (m.Fh / m.dh) * tam.ih;
      g.drawImage(img, x * tam.iw - w / 2, y * tam.ih - h / 2, w, h, 0, 0, c.width, c.height);
    }
    let vista = "";
    try { vista = c.toDataURL("image/jpeg", 0.8); } catch { /* sin vista previa */ }
    alListo({ encuadre: completa ? `0.5,0.5,1,${completa}` : `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(3)}`, vista });
  };

  const m = medidas(z);
  // Completa: la foto contenida y centrada; si no, a cover en el punto elegido.
  const kc = tam ? Math.min(tam.F / tam.iw, tam.F / RAZON / tam.ih) : 0;
  const estilo = !m ? { opacity: 0 } : completa && tam
    ? { width: tam.iw * kc, height: tam.ih * kc, left: (tam.F - tam.iw * kc) / 2, top: (tam.F / RAZON - tam.ih * kc) / 2 }
    : { width: m.dw, height: m.dh, left: m.F / 2 - x * m.dw, top: m.Fh / 2 - y * m.dh };

  return (
    <div className="fx-encuadre-fondo" role="dialog" aria-modal="true" aria-labelledby="fx-encuadre-titulo" onClick={(e) => e.target === e.currentTarget && alCancelar()}>
      <div className="fx-encuadre">
        <h3 id="fx-encuadre-titulo">{titulo}</h3>
        <p className="fx-encuadre-ayuda">{ayuda ?? "Arrastra para mover y usa el control (o pellizca en el celular) para acercar. La foto no se recorta: al abrirla se ve completa."}</p>
        <div ref={marco} className="fx-encuadre-marco" style={{ aspectRatio: String(RAZON), background: completa ? COLOR[completa] : undefined }} data-completa={completa || undefined} data-redondo={RAZON === 1 || undefined} tabIndex={0} aria-label="Encuadre de la miniatura. Flechas para mover, + y − para acercar."
          onPointerDown={abajo} onPointerMove={mueve} onPointerUp={arriba} onPointerCancel={arriba} onKeyDown={teclas}>
          {completa === "d" && <img src={src} alt="" aria-hidden="true" className="fx-encuadre-difuso" draggable={false} />}
          <img ref={foto} src={src} alt="" draggable={false} style={estilo} crossOrigin="anonymous"
            onLoad={(e) => {
              const i = e.currentTarget;
              setTam({ iw: i.naturalWidth, ih: i.naturalHeight, F: marco.current?.clientWidth ?? 400 });
            }} />
          <span className="fx-encuadre-guias" aria-hidden="true" />
        </div>
        {completa ? (
          <div className="fx-encuadre-relleno" role="radiogroup" aria-label="Relleno">
            <span>Relleno</span>
            {RELLENOS.map(([k, t]) => <button key={k} type="button" role="radio" aria-checked={completa === k} className={completa === k ? "is-activo" : ""} onClick={() => setCompleta(k)}><i data-r={k} aria-hidden="true" />{t}</button>)}
          </div>
        ) : <label className="fx-encuadre-zoom">
          <span aria-hidden="true">−</span>
          <input type="range" min={1} max={4} step={0.01} value={z} onChange={(e) => zoom(Number(e.target.value))} aria-label="Acercar" />
          <span aria-hidden="true">+</span>
        </label>}
        <div className="fx-encuadre-botones">
          {RAZON !== 1 && !sinCompleta ? <button type="button" className={btn("ghost")} onClick={() => setCompleta(completa ? null : "d")}>{completa ? "Recortar" : "Ver completa"}</button> : <span />}
          <span />
          <button type="button" className={btn("ghost")} onClick={alCancelar}>Cancelar</button>
          <button type="button" className={btn("accent")} onClick={guardar} disabled={!tam}>Listo</button>
        </div>
      </div>
    </div>
  );
}
