import type { NextConfig } from "next";

// Un repo, dos sitios. SITIO=hd arma horadorada.mx (archivos normales: page.tsx, layout.tsx…);
// SITIO=wm arma wiseminds.mx (archivos marcados: page.wm.tsx, layout.wm.tsx…). Cada uno en su carpeta de salida.
// Exportación estática: HTML/CSS/JS listos para subir a cualquier hosting.
const wm = process.env.SITIO === "wm";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  pageExtensions: wm ? ["wm.tsx", "wm.ts"] : ["tsx", "ts"],
};

export default nextConfig;
