"use client";

import "./zona.css";
import { useEffect, useRef, useState } from "react";

// Zona para soltar archivos (arrastrar y soltar o clic para elegir). Se usa en todo lo que sube archivos.
export default function ZonaArchivos({ accept, multiple = false, onArchivos, titulo, ayuda, compacta = false }: {
  accept: string; multiple?: boolean; onArchivos: (f: File[]) => void; titulo: string; ayuda?: React.ReactNode; compacta?: boolean;
}) {
  const [encima, setEncima] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // Evita que el navegador abra el archivo si se suelta fuera de la zona.
  useEffect(() => {
    const no = (e: DragEvent) => { if (e.dataTransfer?.types.includes("Files")) e.preventDefault(); };
    addEventListener("dragover", no); addEventListener("drop", no);
    return () => { removeEventListener("dragover", no); removeEventListener("drop", no); };
  }, []);
  const tomar = (l: FileList | null) => {
    if (!l?.length) return;
    const tipos = accept.split(",").map((t) => t.trim().toLowerCase());
    const ok = Array.from(l).filter((f) => tipos.some((t) => (t.startsWith(".") ? f.name.toLowerCase().endsWith(t) : t.endsWith("/*") ? f.type.startsWith(t.slice(0, -1)) : f.type === t)));
    if (ok.length) onArchivos(multiple ? ok : ok.slice(0, 1));
    if (input.current) input.current.value = "";
  };
  return (
    <label
      className={`zona ${compacta ? "zona-compacta" : ""} ${encima ? "is-encima" : ""}`}
      onDragEnter={(e) => { e.preventDefault(); setEncima(true); }}
      onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setEncima(false); }}
      onDrop={(e) => { e.preventDefault(); setEncima(false); tomar(e.dataTransfer.files); }}
    >
      <input ref={input} type="file" accept={accept} multiple={multiple} onChange={(e) => tomar(e.target.files)} />
      <b>{encima ? "Suelta aquí" : titulo}</b>
      {ayuda && <span>{ayuda}</span>}
    </label>
  );
}
