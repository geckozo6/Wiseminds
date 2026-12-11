import { site } from "@/lib/site";

// sitemap.xml de wiseminds.mx (como ruta por la misma razón que robots.txt). Hora Dorada tiene el suyo en horadorada.mx.
export const dynamic = "force-static";

const paginas = [
  { ruta: "/", frecuencia: "monthly", prioridad: 1 },
  { ruta: "/preguntas-frecuentes/", frecuencia: "monthly", prioridad: 0.8 },
  { ruta: "/aviso-de-privacidad/", frecuencia: "yearly", prioridad: 0.2 },
];

export function GET() {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paginas
    .map((p) => `<url>\n<loc>${site.url}${p.ruta}</loc>\n<changefreq>${p.frecuencia}</changefreq>\n<priority>${p.prioridad}</priority>\n</url>`)
    .join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
