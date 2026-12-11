"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Migas from "./Migas";
import { contarSalida, tiposSesion, type Insignia, type Liga, type Spot, type SpotFoto } from "@/lib/spots";

type SpotMini = Spot & { mini?: string };
type Perfil = {
  nombre: string; bio: string; slug: string; ligas: Liga[]; insignias: Insignia[]; nivel?: { n: number; nombre: string }; pagina: string; desde: string; vacio: boolean;
  avatar: string; portada: string; sesiones: string[]; ciudad?: string; entidad?: string; disponible?: boolean; favoritos: SpotMini[];
  spots: SpotMini[]; fotos: (SpotFoto & { spot: string; slug: string })[];
};
const meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// Íconos simples de cada red (trazo propio, sin logos de marca).
function IconoRed({ tipo }: { tipo: string }) {
  const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (tipo === "instagram") return <svg {...p}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" /></svg>;
  if (tipo === "tiktok") return <svg {...p}><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 3c.5 2.6 2.4 4.4 5 4.6" /></svg>;
  if (tipo === "youtube") return <svg {...p}><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="m10 9.2 5 2.8-5 2.8z" fill="currentColor" /></svg>;
  if (tipo === "facebook") return <svg {...p}><path d="M14 8h2.5V4.5H14A3.5 3.5 0 0 0 10.5 8v2.5H8V14h2.5v6.5H14V14h2.5l.5-3.5h-3V8.5A.5.5 0 0 1 14 8z" /></svg>;
  if (tipo === "behance") return <svg {...p}><path d="M3 6h5a3 3 0 0 1 0 6H3zM3 12h5.5a3 3 0 0 1 0 6H3zM14.5 14h7a3.5 3.5 0 1 0-1 2.6M15 7h5" /></svg>;
  return <svg {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18" /></svg>;
}

export function iniciales(n: string) {
  return n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
}

function TarjetaSpot({ s }: { s: SpotMini }) {
  return (
    <article className="fx-spot-card">
      {s.mini ? <img src={s.mini} alt="" loading="lazy" width={320} height={220} draggable={false} /> : <span className="fx-spot-sinfoto">Sin fotos todavía</span>}
      <div><h3><Link href={`/fotografos/spots/${s.slug}/`} className="fx-stretch">{s.nombre}</Link></h3><p className="fx-muted fx-small">{[s.ciudad, s.entidad].filter(Boolean).join(", ")}</p></div>
    </article>
  );
}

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
  if (p === undefined) return <div className="fx-wrap"><p className="fx-muted">Cargando…</p></div>;
  if (p === null) return <div className="fx-wrap"><div className="fx-empty"><p>No encontramos este perfil.</p><Link href="/fotografos/comunidad/" className="fx-btn fx-btn-ghost">Ver la comunidad</Link></div></div>;
  const [anio, mes] = p.desde.split("-");
  const favoritos = p.favoritos ?? [];
  const sesiones = p.sesiones ?? [];
  const lugares = Array.from(new Set(p.spots.map((s) => s.entidad).filter(Boolean)));
  const cifras = [
    { n: p.spots.length, t: p.spots.length === 1 ? "spot compartido" : "spots compartidos" },
    { n: p.fotos.length, t: p.fotos.length === 1 ? "foto publicada" : "fotos publicadas" },
    { n: lugares.length, t: lugares.length === 1 ? "estado recorrido" : "estados recorridos" },
  ].filter((c) => c.n > 0);
  const destacadas = p.fotos.slice(0, 7);
  const corto = (s: string) => (tiposSesion[s] ?? s).replace(/ \(.*\)$/, "");

  return (
    <article className="fx-pp">
      <header className={`fx-pp-banner${p.portada ? "" : " is-vacio"}`}>
        {p.portada && <img src={p.portada} alt="" className="fx-pp-fondo" draggable={false} onContextMenu={(e) => e.preventDefault()} />}
        <div className="fx-wrap fx-pp-cabeza">
          <Migas ruta={[{ href: "/fotografos/comunidad/", nombre: "Comunidad" }, { nombre: p.nombre }]} />
          <div className="fx-pp-quien">
            <div className="fx-pp-avatar">{p.avatar ? <img src={p.avatar} alt={p.nombre} width={160} height={160} /> : <span aria-hidden>{iniciales(p.nombre)}</span>}</div>
            <div className="fx-pp-nombre">
              <p className="fx-eyebrow">{[[p.ciudad, p.entidad].filter(Boolean).join(", "), `En la comunidad desde ${meses[+mes - 1]} ${anio}`].filter(Boolean).join(" · ")}</p>
              <h1 className="fx-display fx-display-sm">{p.nombre}</h1>
              {p.nivel && p.nivel.n > 1 && <p><span className="fx-nivel-chip" title="Nivel en la comunidad: sube con spots, fotos, rutas y visitas que trae">Nivel {p.nivel.n} · {p.nivel.nombre}</span></p>}
              {sesiones.length > 0 && <p className="fx-pp-hace"><span>{p.disponible ? "● Disponible para sesiones" : "Hace sesiones"}</span> {sesiones.map(corto).join(" · ")}</p>}
            </div>
          </div>
        </div>
      </header>

      <div className="fx-wrap">
        <div className="fx-pp-cuerpo">
          <div className="fx-pp-texto">
            {p.bio && <p className="fx-pp-bio">{p.bio}</p>}
            {cifras.length > 0 && <dl className="fx-pp-cifras">{cifras.map((c) => <div key={c.t}><dt>{c.n}</dt><dd>{c.t}</dd></div>)}</dl>}
            {p.insignias.length > 0 && <ul className="fx-insignias">{p.insignias.map((x) => <li key={x.nombre} title={x.detalle} className={`fx-insignia-${x.id}`}>{x.nombre}</li>)}</ul>}
            {sesiones.length > 0 && (
              <section className="fx-pp-bloque">
                <h2 className="fx-h3">Sesiones que hace</h2>
                <ul className="fx-pp-sesiones">{sesiones.map((s) => <li key={s}>{tiposSesion[s] ?? s}</li>)}</ul>
                {!p.pagina && p.ligas.length > 0 && <p className="fx-muted fx-small">Para cotizar, escríbele por sus redes.</p>}
              </section>
            )}
          </div>
          {(p.pagina || p.ligas.length > 0) && (
            <aside className="fx-pp-contacto">
              {p.pagina && <Link href={p.pagina} className="fx-btn fx-btn-accent fx-pp-reservar">{sesiones.length ? "Ver fechas y reservar sesión →" : "Ver su página →"}</Link>}
              {p.ligas.length > 0 && (
                <ul className="fx-pp-redes">
                  {p.ligas.map((l) => (
                    <li key={l.id}>
                      <a href={l.url} target="_blank" rel="noopener me" className={`fx-pp-red fx-pp-red-${l.tipo}`} onClick={() => contarSalida(l.id)}>
                        <IconoRed tipo={l.tipo} />
                        <span><small>{l.red}</small>{l.etiqueta}</span>
                        <b title="Verificamos que es su cuenta">✓</b>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {p.ligas.length > 0 && <p className="fx-muted fx-small">✓ Verificamos que estas cuentas son de {p.nombre}.</p>}
            </aside>
          )}
        </div>

        {destacadas.length > 0 && (
          <section className="fx-perfil-seccion">
            <h2 className="fx-h3">Su mirada <span className="fx-muted">({p.fotos.length} {p.fotos.length === 1 ? "foto" : "fotos"})</span></h2>
            <ul className={`fx-pp-galeria fx-pp-galeria-${Math.min(destacadas.length, 7)}`}>
              {destacadas.map((f) => (
                <li key={f.id}>
                  <Link href={`/fotografos/spots/${f.slug}/`}>
                    <img src={f.url || f.mini} alt={`${f.spot}, foto de ${p.nombre}`} loading="lazy" draggable={false} onContextMenu={(e) => e.preventDefault()} />
                    <span>{f.spot}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="fx-muted fx-small">© {p.nombre}. Las fotos son de su autor y se muestran con su permiso.</p>
          </section>
        )}

        {favoritos.length > 0 && (
          <section className="fx-perfil-seccion">
            <h2 className="fx-h3">Sus spots favoritos <span className="fx-muted">({favoritos.length})</span></h2>
            <p className="fx-muted fx-small fx-pp-nota">Los lugares a los que {p.nombre.split(" ")[0]} volvería con la cámara.</p>
            <div className="fx-spot-grid">{favoritos.map((s) => <TarjetaSpot key={s.id} s={s} />)}</div>
          </section>
        )}

        {p.spots.length > 0 && (
          <section className="fx-perfil-seccion">
            <h2 className="fx-h3">Spots que compartió <span className="fx-muted">({p.spots.length})</span></h2>
            <div className="fx-spot-grid">{p.spots.map((s) => <TarjetaSpot key={s.id} s={s} />)}</div>
          </section>
        )}
        {p.vacio && <p className="fx-empty">Todavía no comparte spots ni fotos.</p>}
      </div>
    </article>
  );
}
