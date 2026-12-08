"use client";

import Link from "next/link";
import { contarSalida, type Autor } from "@/lib/spots";

// Crédito de quien tomó la foto o compartió el spot: su nombre (a su perfil) y su red verificada (a su Instagram, web…).
// La liga a su red es directa (les suma en Google) y se cuenta como visita que les mandamos.
export default function Credito({ autor, red = true }: { autor: Autor; red?: boolean }) {
  return (
    <>
      {autor.url ? <Link href={autor.url}>{autor.nombre}</Link> : autor.nombre}
      {red && autor.red && (
        <> · <a href={autor.red.url} target="_blank" rel="noopener" onClick={() => contarSalida(autor.red!.id)} className="fx-red" title="Verificado: es su cuenta">{autor.red.etiqueta} <span aria-label="verificado">✓</span></a></>
      )}
    </>
  );
}
