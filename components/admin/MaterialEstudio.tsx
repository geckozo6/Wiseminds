"use client";
// Estudio de material: de cualquier contenido (spot, ruta, perfil, locación, experiencia o una tarjeta libre) arma las piezas
// en las medidas que piden las plataformas para pautar o distribuir. Todo se dibuja en el navegador (canvas) y se descarga en JPG.
// Las mismas piezas sirven para el «Destacado» de la portada: allá se usa la horizontal en compu y la vertical en celular.
import { useEffect, useMemo, useRef, useState } from "react";

export type Pieza = {
  tipo: string;      // "Spot", "Ruta fotográfica", "Taller"… (va como etiqueta arriba del título)
  titulo: string;
  sub?: string;      // lugar, paradas, fecha…
  foto?: string;     // dirección de la foto (mismo dominio, para poder dibujarla)
  href: string;      // página a la que lleva
  boton?: string;    // texto del botón
  ref?: { tipo: string; id: string }; // qué contenido es (para destacarlo en portada)
};

type Formato = { id: string; w: number; h: number; nombre: string; donde: string };
export const FORMATOS: Formato[] = [
  { id: "4x5", w: 1080, h: 1350, nombre: "Vertical 4:5", donde: "Instagram y Facebook (feed y anuncios)" },
  { id: "1x1", w: 1080, h: 1080, nombre: "Cuadrado 1:1", donde: "Instagram, Facebook, LinkedIn, Google Ads, WhatsApp" },
  { id: "9x16", w: 1080, h: 1920, nombre: "Historia 9:16", donde: "Historias, Reels, TikTok, Shorts, estados de WhatsApp" },
  { id: "191x1", w: 1200, h: 628, nombre: "Horizontal 1.91:1", donde: "Anuncios de link en Facebook, LinkedIn, X y Google Display" },
  { id: "16x9", w: 1920, h: 1080, nombre: "Panorámico 16:9", donde: "YouTube, X, presentaciones, portada del sitio" },
  { id: "2x3", w: 1000, h: 1500, nombre: "Pin 2:3", donde: "Pinterest" },
  { id: "300x250", w: 300, h: 250, nombre: "Rectángulo 300×250", donde: "Google Display (el que más inventario tiene)" },
  { id: "336x280", w: 336, h: 280, nombre: "Rectángulo grande 336×280", donde: "Google Display" },
  { id: "728x90", w: 728, h: 90, nombre: "Banner 728×90", donde: "Google Display en compu" },
  { id: "320x100", w: 320, h: 100, nombre: "Banner móvil 320×100", donde: "Google Display en celular" },
  { id: "160x600", w: 160, h: 600, nombre: "Rascacielos 160×600", donde: "Google Display en compu" },
];

const ORO = "#e8a35c", CREMA = "#f4ede3", FONDO = "#0e0b09";
const fotoGrande = (u?: string) => (u ? u.replace("t=1&", "") : "");

function cargar(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
}
function cubrir(c: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const e = Math.max(w / img.width, h / img.height), sw = w / e, sh = h / e;
  c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
function renglones(c: CanvasRenderingContext2D, t: string, ancho: number, n: number) {
  const r: string[] = []; let l = "";
  for (const p of t.split(/\s+/).filter(Boolean)) {
    const prueba = l ? `${l} ${p}` : p;
    if (c.measureText(prueba).width > ancho && l) { r.push(l); l = p; } else l = prueba;
  }
  if (l) r.push(l);
  if (r.length > n) { r.length = n; r[n - 1] = r[n - 1].replace(/\s*\S*$/, "") + "…"; }
  return r;
}
// Tamaño de letra que hace caber el texto en n renglones (de mayor a menor).
function ajustar(c: CanvasRenderingContext2D, t: string, ancho: number, n: number, max: number, min: number, peso: string, fam: string) {
  for (let s = max; s > min; s -= Math.max(1, Math.round(max / 30))) {
    c.font = `${peso} ${s}px ${fam}`;
    if (renglones(c, t, ancho, 99).length <= n) return s;
  }
  c.font = `${peso} ${min}px ${fam}`; return min;
}
function pastilla(c: CanvasRenderingContext2D, t: string, x: number, y: number, s: number, fam: string, alinear: "izq" | "der" = "izq") {
  c.font = `700 ${s}px ${fam}`;
  const w = c.measureText(t).width + s * 1.6, h = s * 2.1, x0 = alinear === "der" ? x - w : x;
  c.fillStyle = ORO; c.beginPath(); c.roundRect(x0, y, w, h, h / 2); c.fill();
  c.fillStyle = FONDO; c.textBaseline = "middle"; c.textAlign = "left"; c.fillText(t, x0 + s * 0.8, y + h / 2 + 1);
  return w;
}
function marca(c: CanvasRenderingContext2D, x: number, y: number, s: number, fam: string, color = CREMA) {
  c.fillStyle = ORO; c.beginPath(); c.arc(x + s * 0.45, y + s * 0.5, s * 0.42, 0, Math.PI * 2); c.fill();
  c.fillStyle = color; c.font = `700 ${s}px ${fam}`; c.textBaseline = "middle"; c.textAlign = "left";
  c.fillText("Hora Dorada", x + s * 1.2, y + s * 0.55);
}
function degradado(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, a: number) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, "rgba(14,11,9,0)"); g.addColorStop(0.45, `rgba(14,11,9,${a * 0.55})`); g.addColorStop(1, `rgba(14,11,9,${a})`);
  return g;
}

export async function dibujarPieza(p: Pieza, f: Formato, img: HTMLImageElement | null, dominio: string): Promise<HTMLCanvasElement> {
  const cv = document.createElement("canvas"); cv.width = f.w; cv.height = f.h;
  const c = cv.getContext("2d")!;
  await document.fonts?.ready;
  const fam = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  const r = f.w / f.h, u = Math.min(f.w, f.h);
  const boton = p.boton || "Ver más";
  c.fillStyle = FONDO; c.fillRect(0, 0, f.w, f.h);

  if (r >= 3) { // Banner delgado: foto a la izquierda, título al centro, botón a la derecha.
    const fw = Math.round(f.h * 1.5);
    if (img) cubrir(c, img, 0, 0, fw, f.h);
    const pad = f.h * 0.14, bs = Math.round(f.h * 0.17);
    c.font = `700 ${bs}px ${fam}`; const bw = c.measureText(boton).width + bs * 1.6;
    const x = fw + pad, ancho = f.w - x - bw - pad * 2;
    const ts = ajustar(c, p.titulo, ancho, 2, f.h * 0.3, f.h * 0.16, "700", fam);
    const lin = renglones(c, p.titulo, ancho, 2);
    const kick = Math.round(f.h * 0.13);
    const alto = kick * 1.4 + lin.length * ts * 1.1;
    let y = (f.h - alto) / 2;
    c.fillStyle = ORO; c.font = `700 ${kick}px ${fam}`; c.textBaseline = "top"; c.textAlign = "left"; c.fillText(p.tipo.toUpperCase(), x, y); y += kick * 1.4;
    c.fillStyle = CREMA; c.font = `700 ${ts}px ${fam}`; lin.forEach((l) => { c.fillText(l, x, y); y += ts * 1.1; });
    pastilla(c, boton, f.w - pad, (f.h - bs * 2.1) / 2, bs, fam, "der");
    return cv;
  }
  if (r <= 0.4) { // Rascacielos: foto arriba, texto y botón abajo.
    const fh = Math.round(f.h * 0.5);
    if (img) cubrir(c, img, 0, 0, f.w, fh);
    const pad = f.w * 0.1; let y = fh + pad;
    marca(c, pad, pad * 0.8, f.w * 0.1, fam);
    const kick = Math.round(f.w * 0.075);
    c.fillStyle = ORO; c.font = `700 ${kick}px ${fam}`; c.textBaseline = "top"; c.textAlign = "left"; c.fillText(p.tipo.toUpperCase(), pad, y); y += kick * 1.6;
    const ts = ajustar(c, p.titulo, f.w - pad * 2, 5, f.w * 0.15, f.w * 0.09, "700", fam);
    c.fillStyle = CREMA; renglones(c, p.titulo, f.w - pad * 2, 5).forEach((l) => { c.fillText(l, pad, y); y += ts * 1.12; });
    if (p.sub) { y += ts * 0.3; c.font = `400 ${Math.round(f.w * 0.075)}px ${fam}`; c.fillStyle = "rgba(244,237,227,.75)"; renglones(c, p.sub, f.w - pad * 2, 3).forEach((l) => { c.fillText(l, pad, y); y += f.w * 0.095; }); }
    pastilla(c, boton, pad, f.h - pad - f.w * 0.09 * 2.1, Math.round(f.w * 0.09), fam);
    return cv;
  }
  // Vertical, cuadrado y horizontal: foto completa con degradado y el texto encima.
  if (img) cubrir(c, img, 0, 0, f.w, f.h);
  const horizontal = r > 1.2, chico = u < 400;
  const pad = u * (chico ? 0.07 : 0.07);
  // En historias, fuera de la franja de arriba (perfil) y la de abajo (responder): 14% y 20%.
  const arriba = f.id === "9x16" ? f.h * 0.14 : pad, abajo = f.id === "9x16" ? f.h * 0.2 : pad;
  if (horizontal) { c.fillStyle = degradado(c, f.w, 0, 0, 0, 0.92); c.fillRect(0, 0, f.w, f.h); }
  else { c.fillStyle = degradado(c, 0, f.h * 0.25, 0, f.h, 0.94); c.fillRect(0, 0, f.w, f.h); }
  { const g = c.createLinearGradient(0, 0, 0, arriba + u * 0.2); g.addColorStop(0, "rgba(14,11,9,.55)"); g.addColorStop(1, "rgba(14,11,9,0)"); c.fillStyle = g; c.fillRect(0, 0, f.w, arriba + u * 0.2); }
  if (!chico) marca(c, pad, arriba, u * 0.045, fam);
  const ancho = horizontal ? f.w * 0.58 : f.w - pad * 2;
  const k = horizontal ? 1.45 : 1; // en horizontal la medida chica es la altura: todo un poco más grande
  const bs = Math.round(u * (chico ? 0.075 : 0.042) * k), bh = bs * 2.1;
  const ts = ajustar(c, p.titulo, ancho, chico ? 3 : 3, u * (horizontal ? 0.13 : chico ? 0.12 : 0.085), u * (chico ? 0.07 : 0.05) * k, "700", fam);
  const lin = renglones(c, p.titulo, ancho, 3);
  const kick = Math.round(u * (chico ? 0.055 : 0.03) * k), subS = Math.round(u * (chico ? 0.05 : 0.032) * k);
  const sub = p.sub && !chico ? renglones((c.font = `400 ${subS}px ${fam}`, c), p.sub, ancho, 2) : [];
  const url = !chico ? dominio : "";
  const alto = kick * 1.7 + lin.length * ts * 1.08 + (sub.length ? subS * 0.6 + sub.length * subS * 1.35 : 0) + bh + (url ? subS * 0.6 : 0);
  let y = horizontal ? (f.h - alto) / 2 : f.h - abajo - alto;
  c.textBaseline = "top"; c.textAlign = "left";
  c.fillStyle = ORO; c.font = `700 ${kick}px ${fam}`; c.fillText(p.tipo.toUpperCase(), pad, y); y += kick * 1.7;
  c.fillStyle = CREMA; c.font = `700 ${ts}px ${fam}`; lin.forEach((l) => { c.fillText(l, pad, y); y += ts * 1.08; });
  if (sub.length) { y += subS * 0.6; c.font = `400 ${subS}px ${fam}`; c.fillStyle = "rgba(244,237,227,.82)"; sub.forEach((l) => { c.fillText(l, pad, y); y += subS * 1.35; }); }
  y += subS * 0.6;
  const bw = pastilla(c, boton, pad, y, bs, fam);
  if (url) { c.font = `500 ${subS * 0.85}px ${fam}`; c.fillStyle = "rgba(244,237,227,.85)"; c.textBaseline = "middle"; c.fillText(url, pad + bw + bs * 0.8, y + bh / 2); }
  if (chico) marca(c, pad, pad * 0.9, u * 0.07, fam);
  return cv;
}

const aBlob = (cv: HTMLCanvasElement, chico: boolean) => new Promise<Blob | null>((ok) => cv.toBlob(ok, "image/jpeg", chico ? 0.86 : 0.9));
function bajar(b: Blob, nombre: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const limpio = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "pieza";

export default function MaterialEstudio({ pieza, cerrar, destacar }: { pieza: Pieza; cerrar: () => void; destacar?: (p: Pieza) => Promise<boolean> }) {
  const [p, setP] = useState<Pieza>(pieza);
  const [img, setImg] = useState<HTMLImageElement | null | undefined>(undefined);
  const [vistas, setVistas] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const dominio = typeof location !== "undefined" ? location.host.replace(/^www\./, "") : "wiseminds.mx";
  useEffect(() => { cargar(fotoGrande(pieza.foto)).then((i) => setImg(i ?? (pieza.foto ? null : null))); }, [pieza.foto]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [cerrar]);
  const clave = useMemo(() => JSON.stringify([p.tipo, p.titulo, p.sub, p.boton, img?.src]), [p, img]);
  const turno = useRef(0);
  useEffect(() => {
    if (img === undefined) return;
    const t = ++turno.current;
    const h = setTimeout(async () => {
      const out: Record<string, string> = {};
      for (const f of FORMATOS) { if (t !== turno.current) return; out[f.id] = (await dibujarPieza(p, f, img, dominio)).toDataURL("image/jpeg", 0.8); }
      if (t === turno.current) setVistas(out);
    }, 250);
    return () => clearTimeout(h);
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  const uno = async (f: Formato) => { const b = await aBlob(await dibujarPieza(p, f, img ?? null, dominio), f.w < 800); if (b) bajar(b, `horadorada-${limpio(p.titulo)}-${f.w}x${f.h}.jpg`); };
  const todos = async () => { for (const f of FORMATOS) { await uno(f); await new Promise((r) => setTimeout(r, 350)); } };
  const cambio = (k: keyof Pieza) => (e: React.ChangeEvent<HTMLInputElement>) => setP((x) => ({ ...x, [k]: e.target.value }));
  const copy = `${p.titulo}${p.sub ? ` · ${p.sub}` : ""}\n${location.origin}${p.href}`;

  return (
    <div className="bo-modal" onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}>
      <div className="bo-modal-caja bo-est" role="dialog" aria-label="Crear material">
        <div className="bo-modal-cab"><h2>Crear material · {pieza.titulo}</h2><button type="button" className="bo-modal-x" onClick={cerrar} aria-label="Cerrar">×</button></div>
        <div className="bo-est-cuerpo">
          <aside className="bo-est-form">
            <label>Etiqueta<input value={p.tipo} maxLength={30} onChange={cambio("tipo")} /></label>
            <label>Título<input value={p.titulo} maxLength={80} onChange={cambio("titulo")} /></label>
            <label>Detalle<input value={p.sub ?? ""} maxLength={90} onChange={cambio("sub")} placeholder="Lugar, fecha, precio…" /></label>
            <label>Botón<input value={p.boton ?? ""} maxLength={24} onChange={cambio("boton")} placeholder="Ver más" /></label>
            {img === null && <p className="bo-est-aviso">Este contenido no tiene foto: las piezas salen con fondo liso. Súbele una para que se vean mejor.</p>}
            <div className="bo-est-acciones">
              <button className="sl-btn sl-btn-primary" onClick={todos}>Descargar las {FORMATOS.length}</button>
              {destacar && <button className="sl-btn sl-btn-ghost" onClick={async () => setMsg((await destacar(p)) ? "Listo: ya es el destacado de la portada ✓" : "No se pudo guardar")}>★ Destacar en portada</button>}
              <button className="sl-btn sl-btn-ghost" onClick={() => navigator.clipboard?.writeText(copy).then(() => setMsg("Texto y liga copiados ✓"))}>Copiar texto + liga</button>
            </div>
            {msg && <p className="bo-est-ok" role="status">{msg}</p>}
            <p className="bo-est-nota">Consejo para pautar: usa la misma pieza en 4:5 y 9:16 para Meta; en Google Display sube 1.91:1 + 1:1 (anuncio adaptable) y los rectángulos si quieres medidas fijas. Mide con la liga que copias: las visitas se ven aquí en Vistas.</p>
          </aside>
          <ul className="bo-est-grid">
            {FORMATOS.map((f) => (
              <li key={f.id} className={f.w / f.h >= 3 ? "is-tira" : f.w / f.h <= 0.4 ? "is-alto" : ""}>
                <button type="button" onClick={() => uno(f)} title="Descargar">
                  <span className="bo-est-lienzo" style={{ aspectRatio: `${f.w} / ${f.h}` }}>{vistas[f.id] ? <img src={vistas[f.id]} alt="" /> : <i>…</i>}</span>
                </button>
                <b>{f.nombre}</b><small>{f.w}×{f.h} · {f.donde}</small>
                <button type="button" className="bo-est-bajar" onClick={() => uno(f)}>Descargar ↓</button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
