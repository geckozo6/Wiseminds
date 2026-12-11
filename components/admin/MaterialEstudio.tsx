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
  { id: "fbportada", w: 1640, h: 624, nombre: "Portada 1640×624", donde: "Portada de página de Facebook" },
  { id: "yt", w: 1280, h: 720, nombre: "Miniatura 1280×720", donde: "YouTube" },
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
  // En la portada de Facebook el celular recorta los lados: el texto va dentro del 68% del centro.
  const pad = f.id === "fbportada" ? f.w * 0.19 : u * 0.07;
  // En historias, fuera de la franja de arriba (perfil) y la de abajo (responder): 14% y 20%.
  const arriba = f.id === "9x16" ? f.h * 0.14 : pad, abajo = f.id === "9x16" ? f.h * 0.2 : pad;
  if (horizontal) { c.fillStyle = degradado(c, f.w, 0, 0, 0, 0.92); c.fillRect(0, 0, f.w, f.h); }
  else { c.fillStyle = degradado(c, 0, f.h * 0.25, 0, f.h, 0.94); c.fillRect(0, 0, f.w, f.h); }
  { const g = c.createLinearGradient(0, 0, 0, arriba + u * 0.2); g.addColorStop(0, "rgba(14,11,9,.55)"); g.addColorStop(1, "rgba(14,11,9,0)"); c.fillStyle = g; c.fillRect(0, 0, f.w, arriba + u * 0.2); }
  if (!chico) marca(c, pad, f.id === "fbportada" ? f.h * 0.1 : arriba, u * 0.045, fam);
  const ancho = horizontal ? f.w * (f.id === "fbportada" ? 0.5 : 0.58) : f.w - pad * 2;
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

// Para dónde es la pieza: cada destino ya sabe su medida (o medidas) y cómo se escribe el texto que la acompaña.
type Red = "ig" | "wa" | "fb" | "tt" | "yt" | "pin" | "li" | "google";
type Destino = { id: string; red: Red; nombre: string; formatos: string[]; nota: string };
const REDES: Record<Red, { nombre: string; color: string }> = {
  ig: { nombre: "Instagram", color: "#d6249f" }, wa: { nombre: "WhatsApp", color: "#25d366" }, fb: { nombre: "Facebook", color: "#1877f2" },
  tt: { nombre: "TikTok", color: "#111" }, yt: { nombre: "YouTube", color: "#ff0000" }, pin: { nombre: "Pinterest", color: "#e60023" },
  li: { nombre: "LinkedIn y X", color: "#0a66c2" }, google: { nombre: "Google Ads", color: "#fbbc04" },
};
const DESTINOS: Destino[] = [
  { id: "ig-post", red: "ig", nombre: "Publicación", formatos: ["4x5"], nota: "Vertical 4:5: es la que más espacio ocupa en el feed." },
  { id: "ig-historia", red: "ig", nombre: "Historia o Reel", formatos: ["9x16"], nota: "El texto queda fuera de las franjas que tapan el perfil y «Enviar mensaje»." },
  { id: "wa-estado", red: "wa", nombre: "Estado", formatos: ["9x16"], nota: "Pantalla completa. Pon la liga en el texto del estado." },
  { id: "wa-chat", red: "wa", nombre: "Para mandar en chats y grupos", formatos: ["1x1"], nota: "Cuadrada: se ve completa sin abrirla." },
  { id: "fb-post", red: "fb", nombre: "Publicación", formatos: ["4x5"], nota: "Vertical 4:5, igual que en Instagram." },
  { id: "fb-anuncio", red: "fb", nombre: "Anuncio con liga", formatos: ["191x1", "4x5"], nota: "Meta pide la horizontal para anuncios de liga y la 4:5 para el feed: sube las dos." },
  { id: "fb-historia", red: "fb", nombre: "Historia", formatos: ["9x16"], nota: "Con zonas seguras arriba y abajo." },
  { id: "fb-portada", red: "fb", nombre: "Portada de la página", formatos: ["fbportada"], nota: "En celular se recortan los lados: el texto va al centro." },
  { id: "tt", red: "tt", nombre: "Video o carrusel", formatos: ["9x16"], nota: "Úsala como portada o primera imagen." },
  { id: "yt", red: "yt", nombre: "Miniatura", formatos: ["yt"], nota: "1280×720, la medida que pide YouTube." },
  { id: "yt-short", red: "yt", nombre: "Short", formatos: ["9x16"], nota: "Vertical de pantalla completa." },
  { id: "pin", red: "pin", nombre: "Pin", formatos: ["2x3"], nota: "2:3, la proporción que Pinterest muestra completa." },
  { id: "li", red: "li", nombre: "Publicación con liga", formatos: ["191x1"], nota: "Horizontal 1.91:1, la de la vista previa de ligas." },
  { id: "google", red: "google", nombre: "Display (banners)", formatos: ["1x1", "191x1", "300x250", "336x280", "728x90", "320x100", "160x600"], nota: "Las dos primeras van al anuncio adaptable; las demás son las medidas fijas que más se usan." },
];
const porId = (id: string) => FORMATOS.find((f) => f.id === id)!;

function textoPara(d: Destino, p: Pieza, origen: string) {
  const liga = `${origen}${p.href}`, linea = `${p.titulo}${p.sub ? ` · ${p.sub}` : ""}`;
  if (d.red === "ig" || d.red === "tt") return `${linea}\n\nEncuéntralo en ${origen.replace(/^https?:\/\/(www\.)?/, "")} (liga en la bio) ✨\n\n#fotografia #horadorada #fotografiamexico`;
  if (d.red === "google") return `Títulos (máx. 30):\n${p.titulo.slice(0, 30)}\n${(p.tipo + " en Hora Dorada").slice(0, 30)}\n\nDescripción (máx. 90):\n${(`${p.titulo}${p.sub ? `, ${p.sub}` : ""}. ${p.boton || "Ver más"} en Hora Dorada.`).slice(0, 90)}\n\nLiga final: ${liga}`;
  if (d.red === "pin") return `${linea}\n${liga}`;
  return `${linea}\n👉 ${liga}`;
}

type Res = { etiqueta: string; titulo: string; sub: string; foto: string; href: string; boton: string; ref_tipo: string; ref_id: string };

// inline: se muestra como sección del back (Tráfico › Material), no como ventana.
export default function MaterialEstudio({ pieza, cerrar, destacar, inline }: { pieza?: Pieza | null; cerrar?: () => void; destacar?: (p: Pieza) => Promise<boolean>; inline?: boolean }) {
  const [p, setP] = useState<Pieza | null>(pieza ?? null);
  const [destino, setDestino] = useState<Destino | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null | undefined>(undefined);
  const [vistas, setVistas] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [buscar, setBuscar] = useState("");
  const [res, setRes] = useState<Res[] | null>(null);
  const dominio = typeof location !== "undefined" ? location.host.replace(/^www\./, "") : "horadorada.mx";
  const origen = typeof location !== "undefined" ? location.origin : "https://horadorada.mx";
  useEffect(() => { setImg(undefined); if (p) cargar(fotoGrande(p.foto)).then((i) => setImg(i)); }, [p?.foto]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setP(pieza ?? null); setDestino(null); setVistas({}); setMsg(""); }, [pieza]);
  useEffect(() => { if (inline || !cerrar) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [cerrar, inline]);
  useEffect(() => {
    if (buscar.trim().length < 2) { setRes(null); return; }
    const h = setTimeout(() => fetch(`/api/admin/destacado.php?buscar=${encodeURIComponent(buscar.trim())}`, { credentials: "same-origin" }).then((r) => r.json()).then((j) => setRes(j.resultados ?? [])).catch(() => setRes([])), 250);
    return () => clearTimeout(h);
  }, [buscar]);
  // Solo se dibujan las medidas del destino elegido (antes eran las 11 de golpe).
  const clave = useMemo(() => JSON.stringify([p?.tipo, p?.titulo, p?.sub, p?.boton, img?.src, destino?.id]), [p, img, destino]);
  const turno = useRef(0);
  useEffect(() => {
    if (img === undefined || !p || !destino) return;
    const t = ++turno.current;
    const h = setTimeout(async () => {
      const out: Record<string, string> = {};
      for (const id of destino.formatos) { if (t !== turno.current) return; out[id] = (await dibujarPieza(p, porId(id), img, dominio)).toDataURL("image/jpeg", 0.85); }
      if (t === turno.current) setVistas(out);
    }, 200);
    return () => clearTimeout(h);
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps

  const uno = async (f: Formato) => { if (!p) return; const b = await aBlob(await dibujarPieza(p, f, img ?? null, dominio), f.w < 800); if (b) bajar(b, `horadorada-${limpio(p.titulo)}-${destino?.id ?? f.id}-${f.w}x${f.h}.jpg`); };
  const todas = async () => { for (const id of destino?.formatos ?? []) { await uno(porId(id)); await new Promise((r) => setTimeout(r, 350)); } };
  const cambio = (k: keyof Pieza) => (e: React.ChangeEvent<HTMLInputElement>) => setP((x) => (x ? { ...x, [k]: e.target.value } : x));
  const elegir = (r: Res) => { setP({ tipo: r.etiqueta, titulo: r.titulo, sub: r.sub, foto: r.foto, href: r.href, boton: r.boton, ref: { tipo: r.ref_tipo, id: r.ref_id } }); setBuscar(""); setRes(null); setVistas({}); };
  const paso = !p ? 1 : !destino ? 2 : 3;
  const varias = (destino?.formatos.length ?? 0) > 1;

  return (
    <div className={inline ? "bo-est-inline" : "bo-modal"} onClick={(e) => { if (!inline && cerrar && e.target === e.currentTarget) cerrar(); }}>
      <div className={inline ? "bo-est bo-est-pagina" : "bo-modal-caja bo-est"} role={inline ? undefined : "dialog"} aria-label="Crear material">
        <div className="bo-modal-cab">
          {!inline && <h2>Crear material</h2>}
          <ol className="bo-est-pasos">
            {["Contenido", "¿Para dónde es?", "Tu pieza"].map((t, i) => (
              <li key={t} className={paso === i + 1 ? "is-on" : paso > i + 1 ? "is-hecho" : ""}>
                <button type="button" disabled={paso <= i + 1} onClick={() => { if (i === 0) { setP(null); setDestino(null); } else setDestino(null); setVistas({}); setMsg(""); }}><b>{i + 1}</b>{t}</button>
              </li>
            ))}
          </ol>
          {!inline && cerrar && <button type="button" className="bo-modal-x" onClick={cerrar} aria-label="Cerrar">×</button>}
        </div>

        {paso === 1 && (
          <div className="bo-est-paso">
            <p className="bo-est-pregunta">¿De qué quieres hacer la pieza?</p>
            <input className="bo-est-buscar" autoFocus value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Busca un spot, una ruta o un taller…" />
            {res && (res.length ? (
              <ul className="bo-est-res">
                {res.map((r) => (
                  <li key={r.ref_tipo + r.ref_id}><button type="button" onClick={() => elegir(r)}>
                    {r.foto ? <img src={r.foto.replace("m=2", "m=1")} alt="" /> : <i />}
                    <span><small>{r.etiqueta}</small><b>{r.titulo}</b><em>{r.sub}</em></span>
                  </button></li>
                ))}
              </ul>
            ) : <p className="sl-muted">Nada con «{buscar}».</p>)}
          </div>
        )}

        {p && (
          <div className="bo-est-contenido">
            {p.foto ? <img src={p.foto} alt="" /> : <i />}
            <span><small>{p.tipo}</small><b>{p.titulo}</b>{p.sub && <em>{p.sub}</em>}</span>
            <button type="button" className="bo-link" onClick={() => { setP(null); setDestino(null); setVistas({}); }}>Cambiar</button>
          </div>
        )}

        {paso === 2 && (
          <div className="bo-est-paso">
            <p className="bo-est-pregunta">¿Dónde lo vas a usar?</p>
            {img === null && <p className="bo-est-aviso">Este contenido no tiene foto: la pieza sale con fondo liso. Súbele una para que se vea mejor.</p>}
            <div className="bo-est-redes">
              {(Object.keys(REDES) as Red[]).map((r) => (
                <section key={r}>
                  <h3><i style={{ background: REDES[r].color }} />{REDES[r].nombre}</h3>
                  {DESTINOS.filter((d) => d.red === r).map((d) => {
                    const f = porId(d.formatos[0]);
                    return (
                      <button key={d.id} type="button" className="bo-est-destino" onClick={() => setDestino(d)}>
                        <span className="bo-est-forma"><span style={{ aspectRatio: `${f.w} / ${f.h}`, [f.w >= f.h ? "width" : "height"]: "100%" }} /></span>
                        <span><b>{d.nombre}</b><small>{d.formatos.length > 1 ? `${d.formatos.length} medidas` : `${f.w}×${f.h}`}</small></span>
                      </button>
                    );
                  })}
                </section>
              ))}
            </div>
          </div>
        )}

        {paso === 3 && destino && p && (
          <div className="bo-est-final">
            <div className={`bo-est-vista${varias ? " is-varias" : ""}`}>
              {destino.formatos.map((id) => {
                const f = porId(id);
                return (
                  <figure key={id} className={f.w / f.h >= 3 ? "is-tira" : f.w / f.h <= 0.4 ? "is-alto" : f.w / f.h < 0.9 ? "is-vertical" : ""}>
                    <button type="button" onClick={() => uno(f)} title="Descargar" className="bo-est-lienzo" style={{ aspectRatio: `${f.w} / ${f.h}` }}>
                      {vistas[id] ? <img src={vistas[id]} alt={`Pieza ${f.w}×${f.h}`} /> : <i>Creando…</i>}
                    </button>
                    {varias && <figcaption>{f.w}×{f.h} <button type="button" className="bo-link" onClick={() => uno(f)}>Descargar</button></figcaption>}
                  </figure>
                );
              })}
            </div>
            <aside className="bo-est-lado">
              <p className="bo-est-para"><i style={{ background: REDES[destino.red].color }} />{REDES[destino.red].nombre} · {destino.nombre}</p>
              <p className="sl-muted bo-est-nota">{destino.nota}</p>
              <button className="sl-btn sl-btn-primary" onClick={todas}>{varias ? `Descargar las ${destino.formatos.length}` : "Descargar imagen"}</button>
              <label className="bo-est-copy">Texto para acompañarla
                <textarea readOnly rows={destino.red === "google" ? 9 : 5} value={textoPara(destino, p, origen)} onFocus={(e) => e.target.select()} />
              </label>
              <button className="sl-btn sl-btn-ghost" onClick={() => navigator.clipboard?.writeText(textoPara(destino, p, origen)).then(() => setMsg("Texto copiado ✓"))}>Copiar texto</button>
              {destacar && <button className="sl-btn sl-btn-ghost" onClick={async () => setMsg((await destacar(p)) ? "Listo: ya es el destacado de la portada ✓" : "No se pudo guardar")}>★ Destacar en portada</button>}
              {msg && <p className="bo-est-ok" role="status">{msg}</p>}
              <details className="bo-est-editar">
                <summary>Cambiar los textos de la imagen</summary>
                <label>Etiqueta<input value={p.tipo} maxLength={30} onChange={cambio("tipo")} /></label>
                <label>Título<input value={p.titulo} maxLength={80} onChange={cambio("titulo")} /></label>
                <label>Detalle<input value={p.sub ?? ""} maxLength={90} onChange={cambio("sub")} placeholder="Lugar, fecha, precio…" /></label>
                <label>Botón<input value={p.boton ?? ""} maxLength={24} onChange={cambio("boton")} placeholder="Ver más" /></label>
              </details>
              <button type="button" className="bo-link" onClick={() => { setDestino(null); setVistas({}); setMsg(""); }}>← Otro formato</button>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
