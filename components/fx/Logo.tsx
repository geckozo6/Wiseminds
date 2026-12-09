// Logo de Hora Dorada: cámara a línea dorada con un eclipse en el lente, su disco de luz y rayos.
// "conRayos" lo dibuja completo; sin rayos queda solo la cámara (para tamaños chicos).
import { useId } from "react";

export default function Logo({ className = "", conRayos = true, titulo }: { className?: string; conRayos?: boolean; titulo?: string }) {
  const u = useId().replace(/:/g, "");
  const id = (n: string) => `${n}-${u}`;
  const url = (n: string) => `url(#${id(n)})`;
  return (
    <svg className={className} viewBox={conRayos ? "0 -1 120 110" : "6 18 108 78"} fill="none" role={titulo ? "img" : undefined} aria-hidden={titulo ? undefined : true} aria-label={titulo}>
      <defs>
        <linearGradient id={id("oro")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f3cf86" /><stop offset="1" stopColor="#c8913f" /></linearGradient>
        <linearGradient id={id("disco")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffb347" stopOpacity="0" /><stop offset=".25" stopColor="#ffc061" stopOpacity=".55" />
          <stop offset=".5" stopColor="#fff1c9" /><stop offset=".75" stopColor="#ffc061" stopOpacity=".55" /><stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("rayo")} gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="24"><stop offset="0" stopColor="#e3b062" stopOpacity="0" /><stop offset="1" stopColor="#e3b062" /></linearGradient>
        <linearGradient id={id("rayo2")} gradientUnits="userSpaceOnUse" x1="0" y1="105" x2="0" y2="83"><stop offset="0" stopColor="#e3b062" stopOpacity="0" /><stop offset="1" stopColor="#e3b062" /></linearGradient>
        <radialGradient id={id("halo")} cx=".5" cy=".5" r=".5"><stop offset=".55" stopColor="#ff9d2e" stopOpacity="0" /><stop offset=".72" stopColor="#ffb347" stopOpacity=".55" /><stop offset="1" stopColor="#ff9d2e" stopOpacity="0" /></radialGradient>
        <filter id={id("brillo")} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <filter id={id("brillo2")} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      <g transform={conRayos ? "translate(0,6)" : undefined}>
        <g stroke={url("oro")} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M38 34 H19 a8 8 0 0 0 -8 8 v38 a8 8 0 0 0 8 8 H44 M76 88 H101 a8 8 0 0 0 8 -8 V42 a8 8 0 0 0 -8 -8 H82 l-7 -11 H45 l-7 11" />
          <path d="M18 34 v-3.5 a2 2 0 0 1 2 -2 h9 a2 2 0 0 1 2 2 V34" />
          <circle cx="60" cy="60" r="24" />
          <circle cx="60" cy="60" r="19.5" strokeWidth=".6" opacity=".55" />
        </g>
        <path d="M27 63 A33 6 -9 0 1 93 52.5" stroke={url("disco")} strokeWidth="1.4" filter={url("brillo")} opacity=".8" />
        <circle cx="60" cy="60" r="16" fill={url("halo")} filter={url("brillo2")} />
        <circle cx="60" cy="60" r="11" fill="#050403" />
        <circle cx="60" cy="60" r="11.6" stroke="#ffd58a" strokeWidth="1.6" filter={url("brillo")} />
        <path d="M50 54 A12 12 0 0 1 68 50.5" stroke="#fff3d6" strokeWidth=".9" opacity=".9" />
        <path d="M27 63 A33 6 -9 0 0 93 52.5" stroke={url("disco")} strokeWidth="2" filter={url("brillo")} />
        <path d="M33 64 A27 4 -9 0 0 87 55" stroke={url("disco")} strokeWidth=".7" opacity=".7" />
      </g>
      {conRayos && (
        <g strokeLinecap="round">
          <path d="M60 2 V24" stroke={url("rayo")} strokeWidth=".8" />
          <path d="M60 83 V105" stroke={url("rayo2")} strokeWidth=".8" />
          <g stroke="#e3b062" strokeWidth=".6" opacity=".8">
            <path d="M50 13 L53 21" /><path d="M70 13 L67 21" /><path d="M42 18 L47 24" /><path d="M78 18 L73 24" />
            <path d="M50 97 L53 89" /><path d="M70 97 L67 89" />
          </g>
        </g>
      )}
    </svg>
  );
}
