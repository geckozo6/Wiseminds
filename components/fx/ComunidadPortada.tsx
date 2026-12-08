"use client";

import Link from "next/link";
import { ordenar, TarjetaPersona, usePersonas } from "./DirectorioComunidad";

// Sección «Comunidad» de la portada: los 4 perfiles más relevantes y la entrada al directorio.
// Mientras no haya perfiles reales se ven los de muestra (marcados como tales).
export default function ComunidadPortada({ muestra, etiqueta }: { muestra: React.ReactNode; etiqueta: React.ReactNode }) {
  const personas = usePersonas();
  const reales = personas ? ordenar(personas).slice(0, 4) : [];
  const conMuestra = personas !== null && reales.length === 0;
  return (
    <>
      <div className="fx-head">
        <div>
          <p className="fx-eyebrow">Comunidad</p>
          <h2 className="fx-h2">Fotógrafos <em>que se dejan encontrar</em></h2>
        </div>
        {conMuestra ? etiqueta : personas && personas.length > 0 && (
          <Link href="/fotografos/comunidad/" className="fx-btn fx-btn-ghost">Ver toda la comunidad ({personas.length}) →</Link>
        )}
      </div>
      {personas === null ? <div className="fx-people fx-people-carga" aria-busy="true">{[0, 1, 2, 3].map((i) => <span key={i} />)}</div>
        : conMuestra ? muestra : (
          <div className="fx-people">
            {reales.map((p) => <TarjetaPersona key={p.perfil} p={p} />)}
            {reales.length < 4 && (
              <Link href="/fotografos/#unete" className="fx-person fx-miembro-sumate">
                <span>Tu perfil puede estar aquí</span>
                <small>Comparte un spot o arma tu página de reservas y apareces en la comunidad.</small>
              </Link>
            )}
          </div>
        )}
      <p className="fx-centro"><Link href="/fotografos/comunidad/">Explorar la comunidad: busca por estado, especialidad o quién aporta más →</Link></p>
    </>
  );
}
