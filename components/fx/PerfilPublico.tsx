"use client";

import { useEffect, useState } from "react";

type Datos = { vistaPrevia: boolean; perfil: Record<string, string>; fotos: { id: number; url: string; mini: string; portada: boolean; ancho: number; alto: number }[] };

const mxn = (v: string) => `${new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(Number(v))} MXN`;

// Página pública del fotógrafo: /f/<slug>/ (o /fotografos/perfil/?u=<slug>). Se llena con los datos del panel.
export default function PerfilPublico() {
  const [d, setD] = useState<Datos | null | undefined>(undefined);
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("u") ?? location.pathname.match(/^\/f\/([a-z0-9-]+)/)?.[1] ?? "";
    fetch(`/api/publico.php?u=${encodeURIComponent(slug)}`, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { setD(j); if (j) document.title = j.perfil.nombre; })
      .catch(() => setD(null));
  }, []);

  if (d === undefined) return <p className="fx-wrap fx-muted fx-pad">Cargando…</p>;
  if (d === null) return <div className="fx-wrap fx-pad"><h1 className="fx-h1">Página no encontrada</h1></div>;
  const { perfil: p, fotos } = d;
  const portada = fotos.find((f) => f.portada) ?? fotos[0];
  const wa = p.whatsapp.replace(/\D/g, "");
  return (
    <div>
      {d.vistaPrevia && <p className="fx-preview-bar">Vista previa: solo tú la ves hasta que la publiquemos.</p>}
      <section className="fx-hero fx-hero-perfil">
        {portada && <picture><img src={portada.url} alt="" /></picture>}
        <div className="fx-wrap fx-hero-in">
          <p className="fx-eyebrow">{[p.especialidad, p.ciudad].filter(Boolean).join(" · ")}</p>
          <h1 className="fx-display fx-display-sm">{p.nombre}</h1>
          {p.frase && <p className="fx-lead">{p.frase}</p>}
          <div className="fx-actions">
            {wa && <a className="fx-btn fx-btn-light" href={`https://wa.me/52${wa.slice(-10)}`} target="_blank" rel="noopener">Reservar sesión</a>}
            {p.instagram && <a className="fx-btn fx-btn-ghost" href={`https://instagram.com/${p.instagram.replace("@", "")}`} target="_blank" rel="noopener">{p.instagram.startsWith("@") ? p.instagram : `@${p.instagram}`}</a>}
          </div>
        </div>
      </section>
      <section className="fx-section">
        <div className="fx-wrap">
          <div className="fx-masonry">
            {fotos.filter((f) => f !== portada).map((f) => <img key={f.id} src={f.url} alt="" loading="lazy" width={f.ancho} height={f.alto} />)}
          </div>
        </div>
      </section>
      <section className="fx-section fx-alt">
        <div className="fx-wrap fx-split">
          <div>
            <p className="fx-eyebrow">Sobre mí</p>
            <p className="fx-lead fx-lead-dark">{p.descripcion}</p>
          </div>
          <dl className="fx-facts fx-facts-col">
            {p.precio && <div><dt>Sesiones desde</dt><dd>{mxn(p.precio)}</dd></div>}
            {p.anticipo && <div><dt>Anticipo para apartar</dt><dd>{p.anticipo}</dd></div>}
            {p.ciudad && <div><dt>Ciudad</dt><dd>{p.ciudad}</dd></div>}
          </dl>
        </div>
      </section>
    </div>
  );
}
