"use client";
// En el panel: su trabajo, ya acomodado como sitio. No es un anuncio: son sus propias fotos y lo que han logrado.
// Aparece solo si ya compartió al menos 3 fotos y todavía no tiene su página; se puede esconder.
import Link from "next/link";
import { useEffect, useState } from "react";
import { cargarMio, type Mio } from "./tuSitio";

const LLAVE = "fx-tusitio-oculto";

export default function TuSitio() {
  const [m, setM] = useState<Mio | null>(null);
  const [oculto, setOculto] = useState(true);
  useEffect(() => {
    const hasta = Number(localStorage.getItem(LLAVE) || 0);
    if (hasta > Date.now()) return;
    setOculto(false);
    cargarMio().then(setM);
  }, []);
  if (oculto || !m || m.fotos < 3) return null;
  const p = m.datos.perfil;
  const [portada, ...resto] = m.datos.fotos;
  const esconder = () => { localStorage.setItem(LLAVE, String(Date.now() + 30 * 864e5)); setOculto(true); };
  const cifras: [number, string][] = [[m.fotos, m.fotos === 1 ? "foto tuya" : "fotos tuyas"], [m.vistas, "vistas a tus spots este mes"], [m.quieren, m.quieren === 1 ? "persona quiere ir" : "personas quieren ir"]];

  return (
    <section className="fx-tusitio" aria-label="Tu sitio">
      <Link href="/fotografos/ejemplo/?mio=1" className="fx-tusitio-nav" aria-label="Ver tu sitio en grande">
        <div className="fx-vista-bar"><i /><i /><i /><span>wiseminds.mx/f/{p.slug}/</span></div>
        <div className="fx-tusitio-hero">
          <img src={portada.mini} alt="" />
          <div><small>{[p.especialidad, p.ciudad].filter(Boolean).join(" · ")}</small><b>{p.nombre}</b></div>
        </div>
        <div className="fx-tusitio-tira">{resto.slice(0, 4).map((f) => <img key={f.id} src={f.mini} alt="" loading="lazy" />)}</div>
      </Link>
      <div className="fx-tusitio-txt">
        <p className="fx-eyebrow">Con lo que ya compartiste</p>
        <h2 className="fx-h3">Tu sitio ya está <em>casi hecho</em></h2>
        <ul className="fx-tusitio-cifras">{cifras.filter(([n]) => n > 0).map(([n, t]) => <li key={t}><b>{n.toLocaleString("es-MX")}</b> {t}</li>)}</ul>
        <p className="fx-muted fx-small">Lo acomodamos con tus fotos, tu nombre y tus spots. Le faltan tu dominio, tus paquetes y el botón para que te reserven.</p>
        <div className="fx-tusitio-acc">
          <Link href="/fotografos/ejemplo/?mio=1" className="fx-btn fx-btn-light fx-btn-chico">Verlo en grande</Link>
          <button type="button" className="fx-link-sutil" onClick={esconder}>Ahora no</button>
        </div>
      </div>
    </section>
  );
}
