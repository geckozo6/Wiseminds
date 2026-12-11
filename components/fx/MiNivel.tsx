"use client";
// «Mi nivel»: una credencial de la que dé orgullo presumir. Primero quién eres en la comunidad (tu nivel, tu lugar,
// tus fotos de fondo), luego lo que tu trabajo ya logró en personas reales, cómo subir y tus insignias como medallas.
import Link from "next/link";
import { useEffect, useState } from "react";
import Compartir from "./Compartir";
import { CampanaNovedades } from "./Avisos";

type Insignia = { clave: string; nombre: string; pide: string; tienes: number; meta: number; ganada: boolean };
type Logros = {
  ref: string; puntos: number; faltan: number;
  nivel: { n: number; nombre: string; desde: number; hasta: number | null; siguiente: string | null };
  caminos: { texto: string; clave: string; como?: string }[];
  insignias: Insignia[];
  niveles: { desde: number; nombre: string }[];
  contadores: Record<string, number>;
  impacto: { vistasSpots: number; visitasLiga: number };
  sugerencias?: { nombre: string; slug: string; lugar: string; ancla: string; que: string }[];
  yo?: { nombre: string; slug: string; desde: string; avatar: string; lugar: { posicion: number; de: number } | null; fotos: string[] };
};

const num = (n: number) => n.toLocaleString("es-MX");
const meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const C = "/fotografos/spots/completar/?f=";
const ACCION: Record<string, { txt: string; href: string }> = {
  spots: { txt: "Proponer un spot", href: "/fotografos/cuenta/?tab=spots&nuevo=1" },
  fotos: { txt: "Spots sin foto", href: C + "foto" },
  principales: { txt: "Spots sin foto ★ principal", href: C + "principal" },
  rutas: { txt: "Armar una ruta", href: "/fotografos/rutas/armar/" },
  visitas: { txt: "Compartir tus rutas", href: "/fotografos/cuenta/?tab=rutas" },
  perfil: { txt: "Completar perfil", href: "/fotografos/cuenta/?tab=miperfil" },
  datos: { txt: "Spots donde nadie ha contado", href: C + "contar" },
  completados: { txt: "Spots sin tips", href: C + "descripcion" },
};
// Cada insignia lleva justo a donde puedes ganarla (o seguir sumando).
const IR: Record<string, string> = {
  "primera-luz": C + "foto", "cazador-de-spots": "/fotografos/cuenta/?tab=spots&nuevo=1", "ojo-de-portada": C + "principal",
  trotamundos: C + "lejos", madrugador: C + "manana", "ruta-propia": "/fotografos/rutas/armar/", "guia-local": "/fotografos/cuenta/?tab=rutas",
  embajador: "/fotografos/cuenta/?tab=rutas", informante: C + "estuve", "primero-en-contar": C + "contar", "completa-spots": C + "descripcion",
};

// Anillo de avance hacia el siguiente nivel.
function Anillo({ avance, children }: { avance: number; children: React.ReactNode }) {
  const r = 70, c = 2 * Math.PI * r;
  return (
    <div className="fx-mn-anillo">
      <svg viewBox="0 0 160 160" aria-hidden="true">
        <circle cx="80" cy="80" r={r} className="fx-mn-anillo-fondo" />
        <circle cx="80" cy="80" r={r} className="fx-mn-anillo-luz" strokeDasharray={c} strokeDashoffset={c * (1 - avance / 100)} />
      </svg>
      <div className="fx-mn-anillo-dentro">{children}</div>
    </div>
  );
}

// Medalla: ganada en oro; por ganar, gris con su avance alrededor.
function Medalla({ i, casi }: { i: Insignia; casi: boolean }) {
  const r = 26, c = 2 * Math.PI * r, av = i.ganada ? 1 : i.tienes / i.meta;
  return (
    <li className={`fx-mn-medalla${i.ganada ? " is-ganada" : ""}${casi ? " is-casi" : ""}`}>
      <Link href={IR[i.clave] ?? "/fotografos/spots/completar/"} aria-label={`${i.nombre}: ${i.ganada ? "ganada" : `llevas ${i.tienes} de ${i.meta}`}. Ir a sumar`}>
      <span className="fx-mn-medalla-disco">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r={r} className="fx-mn-m-fondo" />
          <circle cx="32" cy="32" r={r} className="fx-mn-m-luz" strokeDasharray={c} strokeDashoffset={c * (1 - av)} />
        </svg>
        <b>{i.ganada ? "★" : `${i.tienes}/${i.meta}`}</b>
      </span>
      <b className="fx-mn-medalla-n">{i.nombre}</b>
      <span className="fx-muted fx-small">{i.pide}</span>
      {!i.ganada && !casi && <span className="fx-mn-ir">Ir a sumar →</span>}
      {casi && <span className="fx-mn-casi">{i.tienes / i.meta >= 0.5 ? "¡Ya casi!" : "La siguiente:"} te falta{i.meta - i.tienes === 1 ? "" : "n"} {i.meta - i.tienes} →</span>}
      </Link>
    </li>
  );
}

export default function MiNivel() {
  const [l, setL] = useState<Logros | null>(null);
  useEffect(() => {
    fetch("/api/logros.php", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((d) => d?.ok && setL(d)).catch(() => {});
  }, []);
  if (!l) return <p className="fx-muted">Cargando tu nivel…</p>;
  const { nivel, yo } = l;
  const avance = nivel.hasta === null ? 100 : Math.round(((l.puntos - nivel.desde) / (nivel.hasta - nivel.desde)) * 100);
  const ganadas = l.insignias.filter((i) => i.ganada);
  const porGanar = l.insignias.filter((i) => !i.ganada).sort((a, b) => b.tienes / b.meta - a.tienes / a.meta);
  const casi = porGanar.find((i) => i.tienes > 0)?.clave;
  const k = l.contadores ?? {};
  const lugar = yo?.lugar;
  const top = lugar && lugar.de >= 5 ? Math.max(1, Math.ceil((lugar.posicion / lugar.de) * 100)) : null;
  const [anio, mes] = (yo?.desde ?? "").split("-");

  // Lo que su trabajo ya movió, en personas y lugares (no en puntos).
  const impacto: [number, string, string][] = [
    [l.impacto.vistasSpots, "vistas este mes", "a los spots donde está tu foto"],
    [l.impacto.visitasLiga, l.impacto.visitasLiga === 1 ? "persona llegó" : "personas llegaron", "por lo que compartiste (30 días)"],
    [k.fotos ?? 0, k.fotos === 1 ? "foto publicada" : "fotos publicadas", "con tu nombre en el mapa"],
    [k.spots ?? 0, k.spots === 1 ? "spot tuyo" : "spots tuyos", "que otros ya pueden visitar"],
    [k.estados ?? 0, k.estados === 1 ? "estado" : "estados", "donde está tu trabajo"],
  ];

  return (
    <section className="fx-mn" aria-label="Tu nivel">
      <div className="fx-mn-hero">
        {yo?.fotos[0] && <img src={yo.fotos[0]} alt="" className="fx-mn-hero-fondo" />}
        <CampanaNovedades />
        <div className="fx-mn-hero-in">
          <Anillo avance={avance}>
            {yo?.avatar ? <img src={yo.avatar} alt="" /> : <span className="fx-mn-num">{nivel.n}</span>}
            <span className="fx-mn-placa">Nivel {nivel.n}</span>
          </Anillo>
          <div className="fx-mn-quien">
            <p className="fx-eyebrow">{yo?.nombre ?? "Tu nivel"}{anio && ` · en la comunidad desde ${meses[+mes - 1]} ${anio}`}</p>
            <h2 className="fx-mn-titulo">{nivel.nombre}</h2>
            <div className="fx-mn-sellos">
              <span><b>{num(l.puntos)}</b> puntos</span>
              <span><b>{ganadas.length}</b> de {l.insignias.length} insignias</span>
              {lugar && <span className="fx-mn-lugar"><b>#{lugar.posicion}</b> de {num(lugar.de)} en la comunidad{top !== null && top <= 25 ? ` · top ${top}%` : ""}</span>}
            </div>
            {nivel.siguiente ? (
              <>
                <div className="fx-mn-barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={avance}><i style={{ width: `${Math.max(avance, 3)}%` }} /></div>
                <p className="fx-small">A <b>{num(l.faltan)} {l.faltan === 1 ? "punto" : "puntos"}</b> de <b>{nivel.siguiente}</b></p>
              </>
            ) : <p className="fx-small">Llegaste a lo más alto. El mapa tiene tu luz por todos lados.</p>}
            {yo?.slug && (
              <Compartir url={`/fotografos/comunidad/${yo.slug}/`} corto={`/g/comunidad/${yo.slug}`} frase={`Nivel ${nivel.n} en Hora Dorada`}
                titulo={nivel.nombre} sub={`${yo.nombre} · ${num(l.puntos)} puntos · ${ganadas.length} insignias`} fotos={yo.fotos} autor={yo.nombre}
                etiqueta="Presumir mi nivel" clase="fx-btn fx-btn-accent fx-btn-chico fx-compartir-btn" />
            )}
          </div>
        </div>
      </div>

      <div className="fx-mn-bloque">
        <h3 className="fx-h4">Lo que tu mirada ya logró</h3>
        <ul className="fx-mn-impacto">
          {impacto.filter(([n]) => n > 0).map(([n, t, sub]) => <li key={t}><b>{num(n)}</b><span>{t}</span><small>{sub}</small></li>)}
          {impacto.every(([n]) => n === 0) && <li className="is-vacio"><span>Tu primera foto publicada empieza a contar aquí: cuántas personas ven los lugares que fotografiaste.</span></li>}
        </ul>
      </div>

      {nivel.siguiente && l.caminos.length > 0 && (
        <details className="fx-mn-bloque fx-mn-acordeon">
          <summary><span>Para llegar a <em>{nivel.siguiente}</em></span><small>{num(l.faltan)} puntos · {l.caminos.length} formas{l.sugerencias?.length ? ` · ${Math.min(6, l.sugerencias.length)} spots para hoy` : ""}</small></summary>
          <ul className="fx-mn-caminos">
            {l.caminos.map((c) => (
              <li key={c.clave}>
                <b>{c.texto}</b>
                {c.como && <span className="fx-muted fx-small">{c.como}</span>}
                {ACCION[c.clave] && <Link href={ACCION[c.clave].href} className="fx-small">{ACCION[c.clave].txt} →</Link>}
              </li>
            ))}
          </ul>
          {!!l.sugerencias?.length && (
            <>
              <p className="fx-mn-sub">Dónde sumar hoy</p>
              <ul className="fx-mn-sumar">
                {l.sugerencias.slice(0, 6).map((x) => {
                  const m = x.que.match(/^(.*?)\s*·\s*(\+\d+)$/);
                  return (
                    <li key={x.slug + x.ancla}>
                      <Link href={`/fotografos/spots/${x.slug}/#${x.ancla}`}>
                        <em>{m ? m[2] : "+"}</em>
                        <b>{x.nombre}</b>
                        {x.lugar && <small>{x.lugar.split(", ").filter((v, k, a) => a.indexOf(v) === k).join(", ")}</small>}
                        <span>{m ? m[1] : x.que}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </details>
      )}

      <div className="fx-mn-bloque">
        <h3 className="fx-h4">Tus insignias <span className="fx-muted">· {ganadas.length} de {l.insignias.length}</span></h3>
        <ul className="fx-mn-medallas">
          {[...ganadas, ...porGanar].map((i) => <Medalla key={i.clave} i={i} casi={i.clave === casi} />)}
        </ul>
      </div>

      <div className="fx-mn-bloque">
        <h3 className="fx-h4">Tu camino</h3>
        <ol className="fx-mn-camino">
          {l.niveles.map((n, i) => (
            <li key={n.nombre} className={i + 1 === nivel.n ? "is-actual" : i + 1 < nivel.n ? "is-pasado" : ""}>
              <span className="fx-mn-paso" aria-hidden="true">{i + 1 < nivel.n ? "✓" : i + 1}</span>
              <b>{n.nombre}</b>
              <small>{i + 1 === nivel.n ? "estás aquí" : `${num(n.desde)} pts`}</small>
            </li>
          ))}
        </ol>
        <details className="fx-mn-como">
          <summary className="fx-small">¿Cómo se cuentan los puntos?</summary>
          <p className="fx-muted fx-small">Spot aprobado 5 · foto publicada 1 · foto elegida ★ principal 3 · ruta oficializada 10 · cada visita que llega por tu liga 1 · perfil con foto y ciudad 3 · contar cómo está un spot 2 · completar los tips de un spot 4. Solo cuenta lo aprobado y publicado. Al compartir con tu sesión abierta, la dirección lleva tu código ({`/${l.ref}`}) y así sabemos quién trajo la visita. Con más nivel, tus fotos salen primero cuando el equipo no eligió la principal.</p>
        </details>
      </div>
    </section>
  );
}
