"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { contarSalida, type Insignia, type Liga, type Spot, type SpotFoto } from "@/lib/spots";

type Perfil = {
  nombre: string; bio: string; slug: string; ligas: Liga[]; insignias: Insignia[]; pagina: string; desde: string; vacio: boolean;
  spots: Spot[]; fotos: (SpotFoto & { spot: string; slug: string })[];
};
const meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// Perfil público de un miembro: el puente de Hora Dorada hacia sus redes, su sitio y su página de reservas.
export default function PerfilComunidad() {
  const [p, setP] = useState<Perfil | null | undefined>(undefined);
  useEffect(() => {
    const partes = location.pathname.split("/").filter(Boolean);
    const slug = new URLSearchParams(location.search).get("s") || (partes[2] !== "perfil" ? partes[2] : "") || "";
    if (!slug) return setP(null);
    fetch(`/api/miembro.php?s=${encodeURIComponent(slug)}`).then((r) => (r.ok ? r.json() : null)).then((j) => {
      setP(j?.perfil ?? null);
      if (j?.perfil) document.title = `${j.perfil.nombre} · Comunidad | Hora Dorada`;
    }).catch(() => setP(null));
  }, []);
  if (p === undefined) return <p className="fx-muted">Cargando…</p>;
  if (p === null) return <div className="fx-empty"><p>No encontramos este perfil.</p><Link href="/fotografos/spots/" className="fx-btn fx-btn-ghost">Ver el mapa de spots</Link></div>;
  const [anio, mes] = p.desde.split("-");

  return (
    <>
      <nav className="fx-crumbs" aria-label="Ruta"><Link href="/fotografos/spots/">Spots</Link> / <Link href="/fotografos/spots/top/">Comunidad</Link> / <span>{p.nombre}</span></nav>
      <div className="fx-detail-head fx-perfil-head">
        <div>
          <p className="fx-eyebrow">Comunidad · desde {meses[+mes - 1]} {anio}</p>
          <h1 className="fx-h1">{p.nombre}</h1>
          {p.bio && <p className="fx-lead fx-lead-dark">{p.bio}</p>}
          {p.insignias.length > 0 && <ul className="fx-insignias">{p.insignias.map((x) => <li key={x.nombre} title={x.detalle} className={`fx-insignia-${x.id}`}>{x.nombre}</li>)}</ul>}
        </div>
        <div className="fx-detail-actions fx-perfil-acciones">
          {p.pagina && <Link href={p.pagina} className="fx-btn fx-btn-accent">Ver su página y reservar</Link>}
          {p.ligas.map((l) => (
            <a key={l.id} href={l.url} target="_blank" rel="noopener me" className="fx-btn fx-btn-ghost fx-liga-btn" onClick={() => contarSalida(l.id)}>
              <small>{l.red}</small> {l.etiqueta} <span title="Verificamos que es su cuenta">✓</span>
            </a>
          ))}
        </div>
      </div>
      {p.ligas.length > 0 && <p className="fx-muted fx-small">✓ Cuentas verificadas: confirmamos que son de {p.nombre}.</p>}

      {p.spots.length > 0 && (
        <section className="fx-perfil-seccion">
          <h2 className="fx-h3">Spots que compartió <span className="fx-muted">({p.spots.length})</span></h2>
          <div className="fx-spot-grid">
            {p.spots.map((s) => (
              <article key={s.id} className="fx-spot-card">
                {s.mini ? <img src={s.mini} alt="" loading="lazy" width={320} height={220} draggable={false} /> : <span className="fx-spot-sinfoto">Sin fotos todavía</span>}
                <div><h3><Link href={`/fotografos/spots/${s.slug}/`} className="fx-stretch">{s.nombre}</Link></h3><p className="fx-muted fx-small">{[s.ciudad, s.entidad].filter(Boolean).join(", ")}</p></div>
              </article>
            ))}
          </div>
        </section>
      )}
      {p.fotos.length > 0 && (
        <section className="fx-perfil-seccion">
          <h2 className="fx-h3">Sus fotos <span className="fx-muted">({p.fotos.length})</span></h2>
          <ul className="fx-perfil-fotos">
            {p.fotos.map((f) => (
              <li key={f.id}>
                <Link href={`/fotografos/spots/${f.slug}/`}><img src={f.mini} alt={`${f.spot}, foto de ${p.nombre}`} loading="lazy" draggable={false} onContextMenu={(e) => e.preventDefault()} /></Link>
                <span className="fx-small fx-muted">{f.spot}</span>
              </li>
            ))}
          </ul>
          <p className="fx-muted fx-small">© {p.nombre}. Todas las fotos son de su autor; se muestran con su permiso.</p>
        </section>
      )}
      {p.vacio && <p className="fx-empty">Todavía no comparte spots ni fotos.</p>}
    </>
  );
}
