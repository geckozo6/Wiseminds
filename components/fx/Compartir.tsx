"use client";
// Compartir un spot o una ruta: arma una imagen vertical (1080×1920, la medida de estados e historias) con la foto,
// una frase, el nombre y una dirección corta impresa (en estados e historias el link no se puede tocar), y abre una hoja
// con la vista previa: compartir con el menú del celular (WhatsApp, Instagram…), descargar, copiar link o mandar por WhatsApp.
import { useEffect, useRef, useState } from "react";

type Props = {
  url: string;        // dirección de la página (ruta relativa)
  corto: string;      // dirección corta que se imprime en la imagen (/r/…, /s/…)
  frase: string;      // "Mi ruta", "Agregué este spot"…
  titulo: string;
  sub?: string;       // lugar, número de paradas…
  foto?: string;      // foto del mismo sitio (para poder dibujarla)
  texto?: string;     // texto que acompaña al link al compartir
  etiqueta?: string;  // texto del botón
  clase?: string;
};

const ANCHO = 1080, ALTO = 1920;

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

async function dibujar(p: Props): Promise<Blob | null> {
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO; lienzo.height = ALTO;
  const c = lienzo.getContext("2d");
  if (!c) return null;
  await document.fonts?.ready;
  const ref = document.querySelector(".fx-h1, .fx-h2, .fx-brand");
  const display = ref ? getComputedStyle(ref).fontFamily : "Georgia, serif";
  const sans = getComputedStyle(document.body).fontFamily;
  c.fillStyle = "#0e0b09"; c.fillRect(0, 0, ANCHO, ALTO);
  const img = p.foto ? await cargar(p.foto) : null;
  const altoFoto = 1340;
  if (img) {
    const e = Math.max(ANCHO / img.width, altoFoto / img.height);
    const w = img.width * e, h = img.height * e;
    c.drawImage(img, (ANCHO - w) / 2, (altoFoto - h) / 2, w, h);
  } else {
    const g = c.createRadialGradient(300, 300, 50, 540, 700, 1200);
    g.addColorStop(0, "#5a3a20"); g.addColorStop(0.5, "#22170f"); g.addColorStop(1, "#0e0b09");
    c.fillStyle = g; c.fillRect(0, 0, ANCHO, altoFoto);
  }
  // Degradado para que el texto se lea sobre cualquier foto.
  const sombra = c.createLinearGradient(0, altoFoto - 640, 0, altoFoto + 20);
  sombra.addColorStop(0, "rgba(14,11,9,0)"); sombra.addColorStop(1, "rgba(14,11,9,1)");
  c.fillStyle = sombra; c.fillRect(0, altoFoto - 640, ANCHO, 660);
  const arriba = c.createLinearGradient(0, 0, 0, 260);
  arriba.addColorStop(0, "rgba(0,0,0,.55)"); arriba.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = arriba; c.fillRect(0, 0, ANCHO, 260);
  // Marca.
  c.fillStyle = "#f4ede3"; c.font = `400 54px ${display}`; c.textBaseline = "alphabetic";
  c.fillText("Hora Dorada", 80, 130);
  c.fillStyle = "#e8a35c"; c.beginPath(); c.arc(56, 112, 10, 0, Math.PI * 2); c.fill();
  // Frase, título y detalle.
  // Se acomoda de abajo hacia arriba para que nunca pise la píldora.
  c.font = `400 112px ${display}`;
  const lin = renglones(c, p.titulo, ANCHO - 160, 3);
  c.font = `400 44px ${sans}`;
  const sub = p.sub ? renglones(c, p.sub, ANCHO - 160, 2) : [];
  let y = 1630 - (sub.length ? 76 + (sub.length - 1) * 58 : 0) - lin.length * 116 - 40;
  c.fillStyle = "#e8a35c"; c.font = `600 40px ${sans}`;
  c.fillText(p.frase.toUpperCase(), 80, y);
  c.fillStyle = "#f4ede3"; c.font = `400 112px ${display}`;
  y += 40;
  for (const l of lin) { y += 116; c.fillText(l, 80, y); }
  if (sub.length) { y += 76; c.fillStyle = "rgba(244,237,227,.75)"; c.font = `400 44px ${sans}`; sub.forEach((l, i) => c.fillText(l, 80, y + i * 58)); }
  // Dirección corta en una píldora abajo.
  const dir = `${location.host}${p.corto}`.replace(/\/$/, "");
  c.font = `600 46px ${sans}`;
  const w = c.measureText(dir).width + 96;
  const px = (ANCHO - w) / 2, py = ALTO - 230;
  c.fillStyle = "#f4ede3"; c.beginPath(); c.roundRect(px, py, w, 100, 50); c.fill();
  c.fillStyle = "#1a1512"; c.textAlign = "center"; c.fillText(dir, ANCHO / 2, py + 66);
  c.fillStyle = "rgba(244,237,227,.6)"; c.font = `400 34px ${sans}`;
  c.fillText("Spots, rutas y la mejor luz de México", ANCHO / 2, ALTO - 70);
  return new Promise((ok) => lienzo.toBlob((b) => ok(b), "image/jpeg", 0.9));
}

export default function Compartir(p: Props) {
  const [abierto, setAbierto] = useState(false);
  const [img, setImg] = useState<{ blob: Blob; url: string } | null>(null);
  const [msg, setMsg] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const completo = typeof location !== "undefined" ? `${location.origin}${p.url}` : p.url;
  const texto = `${p.texto ?? p.titulo} ${completo}`;
  const nombre = `hora-dorada-${p.corto.split("/").filter(Boolean).pop() ?? "compartir"}.jpg`;

  useEffect(() => {
    if (!abierto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [abierto]);
  useEffect(() => () => { if (img) URL.revokeObjectURL(img.url); }, [img]);

  const abrir = async () => {
    setAbierto(true); setMsg("");
    if (!img) {
      const b = await dibujar(p).catch(() => null);
      if (b) setImg({ blob: b, url: URL.createObjectURL(b) });
    }
  };
  const archivo = () => (img ? new File([img.blob], nombre, { type: "image/jpeg" }) : null);
  const puedeImagen = typeof navigator !== "undefined" && !!img && !!navigator.canShare?.({ files: [archivo()!] });
  const compartirImagen = async () => {
    const f = archivo();
    if (!f) return;
    // Al compartir un archivo, varias apps ignoran el link: va también en el texto (y la dirección corta, impresa en la imagen).
    try { await navigator.share({ files: [f], text: texto }); } catch { /* lo canceló */ }
  };
  const compartirLink = async () => {
    try { await navigator.share({ title: p.titulo, text: p.texto ?? p.titulo, url: completo }); } catch { /* lo canceló */ }
  };
  const copiar = async () => {
    try { await navigator.clipboard.writeText(completo); setMsg("Link copiado"); } catch { setMsg(completo); }
  };

  return (
    <>
      <button type="button" className={p.clase ?? "fx-btn fx-btn-ghost fx-compartir-btn"} onClick={abrir}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
        {p.etiqueta ?? "Compartir"}
      </button>
      {abierto && (
        <div className="fx-comp-fondo" onClick={() => setAbierto(false)}>
          <div className="fx-comp" role="dialog" aria-modal="true" aria-label="Compartir" ref={ref} onClick={(e) => e.stopPropagation()}>
            <div className="fx-comp-previa">{img ? <img src={img.url} alt="Imagen para compartir en estados e historias" /> : <span>Armando tu imagen…</span>}</div>
            <div className="fx-comp-acciones">
              <p className="fx-comp-t">Para tu estado o historia</p>
              {puedeImagen && <button type="button" className="fx-btn fx-btn-light" onClick={compartirImagen}>Compartir imagen</button>}
              {img && <a className="fx-btn fx-btn-ghost" href={img.url} download={nombre}>Descargar imagen</a>}
              <p className="fx-comp-t">O manda el link</p>
              <a className="fx-btn fx-btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener" data-externo>WhatsApp</a>
              {typeof navigator !== "undefined" && "share" in navigator && <button type="button" className="fx-btn fx-btn-ghost" onClick={compartirLink}>Más opciones</button>}
              <button type="button" className="fx-btn fx-btn-ghost" onClick={copiar}>Copiar link</button>
              {msg && <p className="fx-muted fx-small" role="status">{msg}</p>}
              <p className="fx-muted fx-small">En Instagram, agrega el link con el sticker de enlace. La dirección corta ya va en la imagen.</p>
              <button type="button" className="fx-comp-cerrar" onClick={() => setAbierto(false)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
