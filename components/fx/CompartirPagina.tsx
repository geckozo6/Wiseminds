"use client";
// Botón de compartir para guías y herramientas: toma el título de la página (su h1) y hasta 3 fotos que ya muestra,
// para armar la misma imagen vertical que los spots y las rutas. La dirección impresa es corta: /g/<página>.
import { useEffect, useState } from "react";
import Compartir from "./Compartir";

// Alias para que la dirección impresa quepa y se pueda teclear (corto.php tiene los mismos).
const ALIAS: Record<string, string> = {
  "guias/permisos-para-fotografiar": "permisos",
  "guias/drones-en-mexico": "drones",
  "calendario-fotografico": "calendario",
  "lugares-para-sesion-de-fotos": "sesiones",
};

// fotos: las de la guía si la página no muestra ninguna (permisos, dron).
export default function CompartirPagina({ frase, sub = "Guía para fotógrafos en México", geo, fotos: base = [], clase }: { frase: string; sub?: string; geo?: { lat: number; lng: number; entidad?: string }; fotos?: string[]; clase?: string }) {
  const [d, setD] = useState<{ url: string; corto: string; titulo: string; fotos: string[] } | null>(null);
  useEffect(() => {
    const leer = () => {
    const url = location.pathname;
    let resto = url.replace(/^\/fotografos\/?/, "").replace(/\/$/, "");
    for (const [largo, corto] of Object.entries(ALIAS)) if (resto === largo || resto.startsWith(largo + "/")) resto = corto + resto.slice(largo.length);
    const main = document.querySelector("main");
    const titulo = (main?.querySelector("h1")?.textContent ?? document.title).replace(/\s+/g, " ").trim();
    // Fotos del contenido (no del menú ni de los íconos); las miniaturas de spots, en grande.
    const fotos = [...new Set([...(main?.querySelectorAll<HTMLImageElement>("img") ?? [])]
      .filter((i) => !i.closest("nav, header, .fx-comp") && /^\/(img\/(guias|fotografos)|api\/(spot-foto|img)\.php)/.test(i.getAttribute("src") ?? "") && !/\.svg/.test(i.getAttribute("src") ?? ""))
      .map((i) => (i.getAttribute("src") ?? "").replace("&t=1", "").replace("t=1&", "")))].slice(0, 3);
    setD({ url, corto: resto ? `/g/${resto}` : "/fotografos", titulo, fotos: fotos.length ? fotos : base });
    };
    // Varias páginas cargan sus spots después: se vuelven a buscar fotos un par de veces.
    leer();
    const t = [setTimeout(leer, 1500), setTimeout(leer, 4000)];
    return () => t.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return null;
  return <Compartir url={d.url} corto={d.corto} frase={frase} titulo={d.titulo} sub={sub} fotos={d.fotos} geo={geo}
    clase={clase ?? "fx-btn fx-btn-ghost fx-compartir-btn"} />;
}
