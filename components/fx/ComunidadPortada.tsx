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
              <Sumate total={personas?.length ?? 0} />
            )}
          </div>
        )}
      <p className="fx-centro"><Link href="/fotografos/comunidad/">Explorar la comunidad: busca por estado, especialidad o quién aporta más →</Link></p>
    </>
  );
}

// Tarjeta «este lugar es tuyo»: se ve como un perfil sin dueño (foto, avatar vacío, nombre por escribir)
// para que quien la vea se imagine ahí, no como un aviso más.
function Sumate({ total }: { total: number }) {
  const fondo = "/img/fotografos/hero-calixtlahuaca.webp";
  return (
    <Link href="/fotografos/#unete" className="fx-person fx-sumate">
      <span className="fx-sumate-foto">
        <img src={fondo} alt="" loading="lazy" />
        <span className="fx-sumate-sello">Disponible</span>
      </span>
      <span className="fx-sumate-avatar" aria-hidden="true">+</span>
      <span className="fx-sumate-nombre">Tu nombre aquí</span>
      <span className="fx-sumate-fantasma" aria-hidden="true"><i /> <i /></span>
      <span className="fx-sumate-texto">Quien busca fotógrafo en tu ciudad ya está mirando esta lista. Falta tu foto.</span>
      <span className="fx-btn fx-btn-accent fx-sumate-cta">Crear mi perfil →</span>
      <small className="fx-sumate-micro">Toma un minuto. Solo tu correo{total > 1 ? ` · ya somos ${total}` : ""}.</small>
    </Link>
  );
}
