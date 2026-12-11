"use client";
// Nivel e insignias de quien tiene sesión: cuánto lleva, cuánto le falta y cómo, y lo que ya logró su trabajo.
// Plegada muestra solo lo esencial (nivel, barra y lo que falta); abierta, insignias y la escalera de niveles.
import Link from "next/link";
import { useEffect, useState } from "react";

type Insignia = { clave: string; nombre: string; pide: string; tienes: number; meta: number; ganada: boolean };
type Logros = {
  ref: string; puntos: number; faltan: number;
  nivel: { n: number; nombre: string; desde: number; hasta: number | null; siguiente: string | null };
  caminos: { texto: string; clave: string; como?: string }[];
  insignias: Insignia[];
  niveles: { desde: number; nombre: string }[];
  impacto: { vistasSpots: number; visitasLiga: number };
  sugerencias?: { nombre: string; slug: string; lugar: string; ancla: string; que: string }[];
};

const num = (n: number) => n.toLocaleString("es-MX");

export default function MiNivel() {
  const [l, setL] = useState<Logros | null>(null);
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    fetch("/api/logros.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((d) => d?.ok && setL(d)).catch(() => {});
  }, []);
  if (!l) return null;
  const { nivel } = l;
  const avance = nivel.hasta === null ? 100 : Math.round(((l.puntos - nivel.desde) / (nivel.hasta - nivel.desde)) * 100);
  const ganadas = l.insignias.filter((i) => i.ganada).length;
  return (
    <section className="fx-nivel" aria-label="Tu nivel">
      <div className="fx-nivel-top">
        <span className="fx-nivel-n" aria-hidden="true">{nivel.n}</span>
        <div className="fx-nivel-txt">
          <p className="fx-eyebrow">Nivel {nivel.n} de {l.niveles.length} · {num(l.puntos)} puntos · {ganadas} de {l.insignias.length} insignias</p>
          <b className="fx-nivel-nombre">{nivel.nombre}</b>
          <div className="fx-nivel-barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={avance}><i style={{ width: `${Math.max(avance, 3)}%` }} /></div>
          {nivel.siguiente
            ? <p className="fx-small">Te faltan <b>{num(l.faltan)} {l.faltan === 1 ? "punto" : "puntos"}</b> para <b>{nivel.siguiente}</b>: {l.caminos.map((c) => c.texto).join(", o ")}.</p>
            : <p className="fx-small">Llegaste al nivel más alto. Gracias por llenar el mapa de buena luz.</p>}
        </div>
      </div>
      {(l.impacto.vistasSpots > 0 || l.impacto.visitasLiga > 0) && (
        <p className="fx-nivel-impacto fx-small">
          {l.impacto.vistasSpots > 0 && <>Los spots con tus fotos tuvieron <b>{num(l.impacto.vistasSpots)} visitas</b> en los últimos 30 días. </>}
          {l.impacto.visitasLiga > 0 && <><b>{num(l.impacto.visitasLiga)}</b> {l.impacto.visitasLiga === 1 ? "persona llegó" : "personas llegaron"} por tus ligas.</>}
        </p>
      )}
      {!!l.sugerencias?.length && (
        <div className="fx-sumar">
          <p className="fx-small"><b>Dónde sumar ahora</b></p>
          <ul>
            {l.sugerencias.slice(0, 5).map((x) => (
              <li key={x.slug + x.ancla}>
                <Link href={`/fotografos/spots/${x.slug}/#${x.ancla}`}><b>{x.nombre}</b>{x.lugar && <span className="fx-muted"> · {x.lugar}</span>}</Link>
                <span className="fx-small">{x.que}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button type="button" className="fx-linkbtn fx-small" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>{abierto ? "Ocultar insignias y niveles" : "Ver insignias y niveles"}</button>
      {abierto && <>
        <ul className="fx-logros">
          {l.insignias.map((i) => (
            <li key={i.clave} className={i.ganada ? "is-ganada" : ""}>
              <span className="fx-ins-sello" aria-hidden="true">{i.ganada ? "★" : `${i.tienes}/${i.meta}`}</span>
              <span><b>{i.nombre}</b><span className="fx-muted fx-small">{i.pide}{!i.ganada && i.meta > 1 ? ` · llevas ${i.tienes}` : ""}</span></span>
            </li>
          ))}
        </ul>
        <ol className="fx-niveles">
          {l.niveles.map((n, k) => (
            <li key={n.nombre} className={k + 1 === nivel.n ? "is-actual" : k + 1 < nivel.n ? "is-pasado" : ""}>
              <span>{k + 1}. {n.nombre}</span><span className="fx-muted">{n.desde} pts</span>
            </li>
          ))}
        </ol>
        <p className="fx-muted fx-small">Cuentan: spot aprobado 5 · foto publicada 1 · foto elegida ★ principal 3 · ruta oficializada 10 · cada visita que llega por tu liga 1 · perfil completo 3 · contar cómo está un spot 2 · completar los tips de un spot 4. Al compartir con tu sesión abierta, la dirección lleva tu código ({`/${l.ref}`}) y así contamos quién trajo la visita. Con tu nivel, tus fotos salen primero cuando el equipo no eligió la principal.</p>
      </>}
    </section>
  );
}
