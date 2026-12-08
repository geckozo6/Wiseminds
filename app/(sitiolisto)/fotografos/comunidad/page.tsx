import type { Metadata } from "next";
import Link from "next/link";
import DirectorioComunidad from "@/components/fx/DirectorioComunidad";
import { Encabezado, Pie } from "@/components/fx/Marco";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = {
  title: { absolute: `Comunidad de fotógrafos en México | ${fx.name}` },
  description: "Fotógrafos de la comunidad Hora Dorada: búscalos por estado o especialidad, mira los spots y fotos que han compartido y reserva una sesión con quienes tienen página.",
  alternates: { canonical: "/fotografos/comunidad/" },
};

export default function Page() {
  return (
    <div className="sl sl-fotografos fx">
      <Encabezado />
      <main id="contenido" className="fx-detail">
        <div className="fx-wrap">
          <nav className="fx-crumbs" aria-label="Ruta"><Link href="/fotografos/">Hora Dorada</Link> / <span>Comunidad</span></nav>
          <div className="fx-detail-head">
            <div>
              <p className="fx-eyebrow">Comunidad</p>
              <h1 className="fx-h1">Fotógrafos <em>que se dejan encontrar</em></h1>
              <p className="fx-lead fx-lead-dark">Cada perfil muestra lo que esa persona ha aportado al mapa y, si tiene página, dónde reservarle una sesión.</p>
            </div>
            <div className="fx-detail-actions">
              <Link href="/fotografos/spots/top/" className="fx-btn fx-btn-ghost">Top del mes</Link>
              <Link href="/fotografos/#unete" className="fx-btn fx-btn-accent">Súmate</Link>
            </div>
          </div>
          <DirectorioComunidad />
        </div>
      </main>
      <Pie />
    </div>
  );
}
