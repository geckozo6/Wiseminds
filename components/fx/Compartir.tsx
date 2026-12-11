"use client";
// Compartir un spot o una ruta: arma una imagen vertical (1080×1920, la medida de estados e historias) con la foto,
// una frase, el nombre, quién la comparte, el trazo (rutas), la hora dorada de hoy y una dirección corta impresa (en estados e historias el link no se puede tocar), y abre una hoja
// con la vista previa: compartir con el menú del celular (WhatsApp, Instagram…), descargar, copiar link o mandar por WhatsApp.
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { hora, horasDelSol, hoyEn, mediodiaDe, zonaDe } from "@/lib/horaDorada";

type Punto = { lat: number; lng: number };
type Props = {
  url: string;        // dirección de la página (ruta relativa)
  corto: string;      // dirección corta que se imprime en la imagen (/r/…, /s/…)
  frase: string;      // "Mi ruta", "Agregué este spot"…
  titulo: string;
  sub?: string;       // lugar, número de paradas…
  fotos?: string[];   // fotos del mismo sitio (hasta 3, para poder dibujarlas)
  puntos?: Punto[];   // paradas de una ruta: se dibuja su trazo
  geo?: Punto & { entidad?: string }; // para la hora dorada de hoy en ese lugar
  autor?: string;     // de quién es (si quien comparte no tiene sesión)
  texto?: string;     // ya no se usa: al compartir solo va la imagen (el link va impreso)
  etiqueta?: string;  // texto del botón
  clase?: string;
};
type Quien = { nombre: string; avatar: string; ref: string } | null;

// Con sesión, la dirección corta lleva al final el código de quien comparte (/s/12/k3): las visitas que traiga suman a sus logros.
const conRef = (corto: string, ref?: string) => (ref && !corto.startsWith("/g/") ? `${corto.replace(/\/$/, "")}/${ref}` : corto);

const ANCHO = 1080, ALTO = 1920, ORO = "#e8a35c", CREMA = "#f4ede3", FONDO = "#0e0b09";

function cargar(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
}

// Parte un texto en renglones que quepan en el ancho dado (máximo n renglones, con … al final si sobra).
function renglones(c: CanvasRenderingContext2D, t: string, ancho: number, n: number) {
  const pal = t.split(/\s+/); const r: string[] = []; let l = "";
  for (const p of pal) {
    const prueba = l ? `${l} ${p}` : p;
    if (c.measureText(prueba).width > ancho && l) { r.push(l); l = p; } else l = prueba;
  }
  if (l) r.push(l);
  if (r.length > n) { r.length = n; r[n - 1] = r[n - 1].replace(/\s*\S*$/, "") + "…"; }
  return r;
}

// Dibuja la imagen cubriendo el rectángulo (como object-fit: cover).
function cubrir(c: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const e = Math.max(w / img.width, h / img.height);
  const sw = w / e, sh = h / e;
  c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

// Trazo de la ruta: línea punteada dorada con las paradas numeradas, escalado al recuadro.
function trazo(c: CanvasRenderingContext2D, pts: Punto[], x: number, y: number, w: number, h: number, sans: string, r = 26) {
  const cosLat = Math.cos((pts.reduce((a, p) => a + p.lat, 0) / pts.length) * Math.PI / 180);
  const xs = pts.map((p) => p.lng * cosLat), ys = pts.map((p) => -p.lat);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const e = Math.min((w - 2 * r) / (x1 - x0 || 1e-9), (h - 2 * r) / (y1 - y0 || 1e-9));
  const ox = x + (w - (x1 - x0) * e) / 2, oy = y + (h - (y1 - y0) * e) / 2;
  const P = pts.map((_, i) => [ox + (xs[i] - x0) * e, oy + (ys[i] - y0) * e]);
  c.save();
  c.strokeStyle = ORO; c.lineWidth = r / 4; c.setLineDash([r / 1.6, r / 2.2]); c.lineCap = "round";
  c.beginPath(); P.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
  c.setLineDash([]);
  c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 ${Math.round(r * 0.95)}px ${sans}`;
  P.forEach(([px, py], i) => {
    c.fillStyle = ORO; c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = FONDO; c.lineWidth = 4; c.stroke();
    c.fillStyle = FONDO; c.fillText(String(i + 1), px, py + 1);
  });
  c.restore();
}

function doradaTexto(g: Props["geo"]) {
  if (!g) return "";
  const tz = zonaDe(g.entidad ?? "", g.lng);
  const [y, m, d] = hoyEn(tz);
  let sol = horasDelSol(mediodiaDe(y, m, d, g.lng), g.lat, g.lng), cuando = "hoy";
  if (sol && sol.doradaTarde.fin.valueOf() < Date.now()) { sol = horasDelSol(mediodiaDe(y, m, d + 1, g.lng), g.lat, g.lng); cuando = "mañana"; }
  return sol ? `Hora dorada ${cuando}: ${hora(sol.doradaTarde.inicio, tz)} – ${hora(sol.doradaTarde.fin, tz)}` : "";
}

async function dibujar(p: Props, quien: Quien): Promise<Blob | null> {
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO; lienzo.height = ALTO;
  const c = lienzo.getContext("2d");
  if (!c) return null;
  await document.fonts?.ready;
  const ref = document.querySelector(".fx-h1, .fx-h2, .fx-brand");
  const display = ref ? getComputedStyle(ref).fontFamily : "Georgia, serif";
  const sans = getComputedStyle(document.body).fontFamily;
  c.fillStyle = FONDO; c.fillRect(0, 0, ANCHO, ALTO);
  const imgs = (await Promise.all((p.fotos ?? []).filter(Boolean).slice(0, 3).map(cargar))).filter((i): i is HTMLImageElement => !!i);
  const pts = p.puntos && p.puntos.length > 1 ? p.puntos : null;
  const altoFoto = 1300;

  // Fotos: una a todo lo ancho; dos o tres en mosaico con una rendija.
  if (imgs.length === 1) cubrir(c, imgs[0], 0, 0, ANCHO, altoFoto);
  else if (imgs.length === 2) { cubrir(c, imgs[0], 0, 0, ANCHO, 780); cubrir(c, imgs[1], 0, 788, ANCHO, altoFoto - 788); }
  else if (imgs.length === 3) { cubrir(c, imgs[0], 0, 0, ANCHO, 820); cubrir(c, imgs[1], 0, 828, 536, altoFoto - 828); cubrir(c, imgs[2], 544, 828, 536, altoFoto - 828); }
  else {
    // Sin fotos: cielo de atardecer con un sol que se pone.
    const g = c.createLinearGradient(0, 0, 0, altoFoto);
    g.addColorStop(0, "#1c1410"); g.addColorStop(0.55, "#6b3c1c"); g.addColorStop(0.8, "#c46d2e"); g.addColorStop(1, "#2a1a10");
    c.fillStyle = g; c.fillRect(0, 0, ANCHO, altoFoto);
    const sol = c.createRadialGradient(540, 1060, 10, 540, 1060, 520);
    sol.addColorStop(0, "rgba(255,214,150,.95)"); sol.addColorStop(0.18, "rgba(240,160,80,.7)"); sol.addColorStop(1, "rgba(240,160,80,0)");
    c.fillStyle = sol; c.fillRect(0, 400, ANCHO, altoFoto - 400);
  }
  // Degradados para que se lea el texto sobre cualquier foto.
  const sombra = c.createLinearGradient(0, altoFoto - 560, 0, altoFoto + 10);
  sombra.addColorStop(0, "rgba(14,11,9,0)"); sombra.addColorStop(1, "rgba(14,11,9,1)");
  c.fillStyle = sombra; c.fillRect(0, altoFoto - 560, ANCHO, 580);
  const arriba = c.createLinearGradient(0, 0, 0, 340);
  arriba.addColorStop(0, "rgba(0,0,0,.6)"); arriba.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = arriba; c.fillRect(0, 0, ANCHO, 340);

  // Trazo de la ruta: grande si no hay fotos; si las hay, en una tarjeta en la esquina.
  if (pts) {
    if (!imgs.length) trazo(c, pts, 140, 300, ANCHO - 280, 640, sans, 34);
    else {
      const tx = ANCHO - 72 - 340, ty = 190; // arriba a la derecha, debajo de quien comparte: nunca pisa el título
      c.fillStyle = "rgba(14,11,9,.72)"; c.beginPath(); c.roundRect(tx, ty, 340, 340, 32); c.fill();
      c.strokeStyle = "rgba(232,163,92,.5)"; c.lineWidth = 2; c.stroke();
      trazo(c, pts, tx + 20, ty + 20, 300, 300, sans, 22);
    }
  }

  // Marca arriba a la izquierda; quien comparte, arriba a la derecha.
  c.textBaseline = "alphabetic";
  c.fillStyle = ORO; c.beginPath(); c.arc(92, 112, 11, 0, Math.PI * 2); c.fill();
  c.fillStyle = CREMA; c.font = `400 56px ${display}`; c.fillText("Hora Dorada", 120, 130);
  const nombre = quien?.nombre || p.autor || "";
  if (nombre) {
    const av = quien?.avatar ? await cargar(quien.avatar) : null;
    c.font = `600 34px ${sans}`;
    const etiqueta = renglones(c, nombre, 380, 1)[0];
    const w = 76 + c.measureText(etiqueta).width + 34;
    const x = ANCHO - 72 - w, y = 72;
    c.fillStyle = "rgba(14,11,9,.55)"; c.beginPath(); c.roundRect(x, y, w, 76, 38); c.fill();
    c.save(); c.beginPath(); c.arc(x + 38, y + 38, 30, 0, Math.PI * 2); c.clip();
    if (av) cubrir(c, av, x + 8, y + 8, 60, 60);
    else { c.fillStyle = ORO; c.fillRect(x + 8, y + 8, 60, 60); c.fillStyle = FONDO; c.font = `700 30px ${sans}`; c.textAlign = "center"; c.fillText(nombre.trim()[0]?.toUpperCase() ?? "", x + 38, y + 49); c.textAlign = "left"; }
    c.restore();
    c.fillStyle = CREMA; c.font = `600 34px ${sans}`; c.fillText(etiqueta, x + 80, y + 50);
  }

  // Frase, título, detalle y hora dorada: se acomodan de abajo hacia arriba para no pisar la píldora.
  c.font = `400 112px ${display}`;
  const lin = renglones(c, p.titulo, ANCHO - 160, 3);
  c.font = `400 44px ${sans}`;
  const sub = p.sub ? renglones(c, p.sub, ANCHO - 160, 2) : [];
  const dorada = doradaTexto(p.geo);
  let y = 1640 - (dorada ? 92 : 0) - (sub.length ? 76 + (sub.length - 1) * 58 : 0) - lin.length * 116 - 40;
  c.fillStyle = ORO; c.font = `600 40px ${sans}`;
  const frase = p.frase.toUpperCase().split("").join(String.fromCharCode(8202));
  c.fillRect(80, y - 14, 48, 4); c.fillText(frase, 148, y);
  c.fillStyle = CREMA; c.font = `400 112px ${display}`;
  y += 40;
  for (const l of lin) { y += 116; c.fillText(l, 80, y); }
  if (sub.length) { y += 76; c.fillStyle = "rgba(244,237,227,.78)"; c.font = `400 44px ${sans}`; sub.forEach((l, i) => c.fillText(l, 80, y + i * 58)); y += (sub.length - 1) * 58; }
  if (dorada) {
    y += 92; c.fillStyle = ORO; c.font = `600 40px ${sans}`;
    c.beginPath(); c.arc(100, y - 13, 15, Math.PI, 0); c.fill(); c.fillRect(78, y - 10, 44, 4);
    c.fillText(dorada, 140, y);
  }
  // Dirección corta en una píldora abajo.
  const dir = `${location.host}${conRef(p.corto, quien?.ref)}`.replace(/\/$/, "");
  // Se achica la letra si una dirección larga no cabe (máximo el ancho del marco).
  let talla = 46;
  do { c.font = `600 ${talla}px ${sans}`; } while (c.measureText(dir).width + 96 > ANCHO - 120 && --talla > 26);
  const w = Math.min(c.measureText(dir).width + 96, ANCHO - 120);
  const px = (ANCHO - w) / 2, py = ALTO - 220;
  c.fillStyle = ORO; c.beginPath(); c.roundRect(px, py, w, 100, 50); c.fill();
  c.fillStyle = FONDO; c.textAlign = "center"; c.fillText(dir, ANCHO / 2, py + 50 + talla * 0.35, ANCHO - 200);
  c.fillStyle = "rgba(244,237,227,.6)"; c.font = `400 34px ${sans}`;
  c.fillText("Spots, rutas y la mejor luz de México", ANCHO / 2, ALTO - 62);
  // Marco fino dorado.
  c.strokeStyle = "rgba(232,163,92,.45)"; c.lineWidth = 3; c.strokeRect(28, 28, ANCHO - 56, ALTO - 56);
  return new Promise((ok) => lienzo.toBlob((b) => ok(b), "image/jpeg", 0.9));
}

export default function Compartir(p: Props) {
  const [abierto, setAbierto] = useState(false);
  const [img, setImg] = useState<{ blob: Blob; url: string } | null>(null);
  const [msg, setMsg] = useState("");
  const [mio, setMio] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const completo = typeof location !== "undefined" ? `${location.origin}${mio ? conRef(p.corto, mio) : p.url}` : p.url;
  const nombre = `hora-dorada-${p.corto.split("/").filter(Boolean).pop() ?? "compartir"}.jpg`;

  useEffect(() => {
    if (!abierto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [abierto]);
  useEffect(() => () => { if (img) URL.revokeObjectURL(img.url); }, [img]);

  const abrir = async () => {
    setAbierto(true); setMsg(""); contado.current = false;
    if (!img) {
      // Quien comparte firma la imagen (si tiene sesión); si no, va el autor que se haya pasado.
      const quien: Quien = await fetch("/api/mi-perfil.php", { credentials: "same-origin" })
        .then((r) => (r.ok ? r.json() : null)).then((d) => (d?.ok ? { nombre: String(d.nombre || ""), avatar: String(d.avatar || ""), ref: String(d.ref || "") } : null)).catch(() => null);
      if (quien?.ref) setMio(quien.ref);
      const b = await dibujar(p, quien).catch(() => null);
      if (b) setImg({ blob: b, url: URL.createObjectURL(b) });
    }
  };
  // Cuenta que se compartió (una vez por cada vez que se abre el cuadro): sirve para ordenar por «más compartidas».
  const contado = useRef(false);
  const contar = () => {
    if (contado.current) return;
    contado.current = true;
    const destino = p.url.split(/[?#]/)[0];
    if (destino.startsWith("/fotografos/")) fetch("/api/compartido.php", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ destino }) }).catch(() => {});
  };
  const archivo = () => (img ? new File([img.blob], nombre, { type: "image/jpeg" }) : null);
  const puedeImagen = typeof navigator !== "undefined" && !!img && !!navigator.canShare?.({ files: [archivo()!] });
  const compartirImagen = async () => {
    const f = archivo();
    if (!f) return;
    // Solo el archivo: si va con texto, WhatsApp en iPhone publica el texto como estado y tira la imagen.
    // La dirección corta ya va impresa en la imagen.
    try { await navigator.share({ files: [f] }); contar(); } catch { /* lo canceló */ }
  };
  const copiar = async () => {
    contar();
    try { await navigator.clipboard.writeText(completo); setMsg("Link copiado"); } catch { setMsg(completo); }
  };

  return (
    <>
      <button type="button" className={p.clase ?? "fx-btn fx-btn-ghost fx-compartir-btn"} onClick={abrir}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
        {p.etiqueta ?? "Compartir"}
      </button>
      {/* En el body: dentro de un panel con transform, el fondo fijo quedaba recortado. «fx» trae los colores. */}
      {abierto && createPortal(<div className="fx">
        <div className="fx-comp-fondo" onClick={() => setAbierto(false)}>
          <div className="fx-comp" role="dialog" aria-modal="true" aria-label="Compartir" ref={ref} onClick={(e) => e.stopPropagation()}>
            <div className="fx-comp-previa">{img ? <img src={img.url} alt="Imagen para compartir en estados e historias" /> : <span>Armando tu imagen…</span>}</div>
            <div className="fx-comp-acciones">
              <p className="fx-comp-t">Estado, historia, publicación o chat</p>
              {puedeImagen && <button type="button" className="fx-btn fx-btn-light" onClick={compartirImagen}>Compartir imagen</button>}
              {img && <a className={puedeImagen ? "fx-btn fx-btn-ghost" : "fx-btn fx-btn-light"} href={img.url} download={nombre} onClick={contar}>Descargar imagen</a>}
              <button type="button" className="fx-btn fx-btn-ghost" onClick={copiar}>Copiar link</button>
              {msg && <p className="fx-muted fx-small" role="status">{msg}</p>}
              <p className="fx-muted fx-small">Siempre va la imagen: el link ya viene impreso en ella. En WhatsApp elige <b>Mi estado</b> o un chat; en Instagram, Historia o Publicación (en la historia puedes sumar el sticker de enlace).</p>
              <button type="button" className="fx-comp-cerrar" onClick={() => setAbierto(false)}>Cerrar</button>
            </div>
          </div>
        </div></div>, document.body
      )}
    </>
  );
}
