import type { NextConfig } from "next";

// Exportación estática: genera HTML/CSS/JS en `out/`, listo para subir a cualquier hosting.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
