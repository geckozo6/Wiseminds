// Cámara dibujada a línea (original del sitio). Hereda el color del texto; el lente lleva el acento.
export default function Camara({ className = "", titulo }: { className?: string; titulo?: string }) {
  return (
    <svg className={className} viewBox="0 0 240 170" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" role={titulo ? "img" : undefined} aria-hidden={titulo ? undefined : true} aria-label={titulo}>
      {/* cuerpo y joroba del visor */}
      <path d="M22 52 h52 l14 -22 h64 l14 22 h52 a12 12 0 0 1 12 12 v80 a12 12 0 0 1 -12 12 H22 a12 12 0 0 1 -12 -12 V64 a12 12 0 0 1 12 -12 Z" />
      <path d="M96 30 v-6 a4 4 0 0 1 4 -4 h40 a4 4 0 0 1 4 4 v6" />
      {/* disparador, dial y flash */}
      <rect x="26" y="40" width="26" height="12" rx="3" />
      <circle cx="198" cy="44" r="6" />
      <rect x="180" y="66" width="26" height="12" rx="2" />
      {/* correa */}
      <path d="M10 76 h-6 M230 76 h6" />
      {/* lente */}
      <g style={{ color: "var(--sl-accent, #e9a35a)" }} stroke="currentColor">
        <circle cx="120" cy="104" r="44" />
        <circle cx="120" cy="104" r="34" />
        <circle cx="120" cy="104" r="20" strokeWidth="1.6" />
        <path d="M106 92 a18 18 0 0 1 14 -6" strokeWidth="1.6" />
      </g>
      {/* agarre */}
      <path d="M38 70 v58" strokeWidth="1.4" opacity=".5" />
    </svg>
  );
}
