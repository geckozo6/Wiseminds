"use client";

import Link from "next/link";
import { EJEMPLOS, ordenar, TarjetaPersona, usePersonas } from "./DirectorioComunidad";

// Sección «Comunidad» de la portada: los 4 perfiles más relevantes y la entrada al directorio.
// Mientras haya menos de 4 perfiles reales, los huecos se llenan con perfiles de ejemplo (marcados con discreción)
// y la tarjeta «Súmate»; en cuanto hay 4 reales, los de ejemplo desaparecen solos.
export default function ComunidadPortada() {
  const personas = usePersonas();
  const reales = personas ? ordenar(personas).slice(0, 4) : [];
  const huecos = Math.max(0, 3 - reales.length);
  return (
    <>
      <div className="fx-head">
        <div>
          <p className="fx-eyebrow">Comunidad</p>
          <h2 className="fx-h2">Fotógrafos <em>que se dejan encontrar</em></h2>
        </div>
        {personas && personas.length >= 4 && (
          <Link href="/fotografos/comunidad/" className="fx-btn fx-btn-ghost">Ver toda la comunidad ({personas.length}) →</Link>
        )}
      </div>
      {personas === null ? <div className="fx-people fx-people-carga" aria-busy="true">{[0, 1, 2, 3].map((i) => <span key={i} />)}</div> : (
        <div className="fx-people">
          {reales.map((p) => <TarjetaPersona key={p.perfil} p={p} />)}
          {EJEMPLOS.slice(0, huecos).map((p) => <TarjetaPersona key={p.nombre} p={p} />)}
          {reales.length < 4 && <Sumate total={personas.length} />}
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
