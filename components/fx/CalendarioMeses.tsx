"use client";
// Calendario mes por mes: eventos curados (lib/guias) + los que aporta la comunidad y aprobó el admin (api/calendario.php).
// Los curados vienen en el HTML estático; los de la comunidad se cargan en el navegador.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LunasMes } from "@/components/fx/Cielo";
import { enMes, eventoDelAnio, eventos, meses, tiposEvento, type Evento } from "@/lib/guias";
import datosEventos from "@/lib/eventos.json";
import conv from "@/lib/convocatorias.json";
import SeAcaba, { seAcaban } from "./SeAcaba";

type Comunidad = { id: number; nombre: string; tipo: string; mes: number; hasta: number | null; cuando: string; donde: string; detalle: string; enlace: string; credito: string };
type Fila = (Evento & { comunidad?: undefined }) | (Omit<Evento, "tipo" | "hasta"> & { tipo: string; hasta?: number; comunidad: Comunidad });

const filtros = [["", "Todo"], ["fiesta", tiposEvento.fiesta], ["naturaleza", tiposEvento.naturaleza], ["cielo", tiposEvento.cielo]] as const;

export default function CalendarioMeses() {
  const [filtro, setFiltro] = useState("");
  const [comunidad, setComunidad] = useState<Comunidad[]>([]);
  const [mesActual, setMesActual] = useState(0);
  const [anio, setAnio] = useState(Number(datosEventos.revisado.slice(0, 4)));
  const [pagina, setPagina] = useState(0);
  const tiraRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const [y, m] = new Date().toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" }).split("-").map(Number);
    setMesActual(m);
    setAnio(y);
    fetch("/api/calendario.php", { credentials: "same-origin" }).then((r) => r.json()).then((j) => setComunidad(Array.isArray(j.eventos) ? j.eventos : [])).catch(() => {});
  }, []);
  // Cada mes del calendario cae en un solo año (los que ya pasaron este año son del siguiente):
  // así cada evento muestra las fechas de ese año y las fiestas movibles caen en su mes.
  const anioDe = (m: number) => (m >= (mesActual || 1) ? anio : anio + 1);
  const ventana: Evento[] = eventos.flatMap((e) => e.calculo
    ? [anio, anio + 1].map((y) => eventoDelAnio(e, y)).filter((r, k) => anioDe(r.mes) === anio + k)
    : [eventoDelAnio(e, anioDe(e.mes))]);
  const filas: Fila[] = [
    ...ventana,
    ...comunidad.map((c) => ({ mes: c.mes, hasta: c.hasta ?? undefined, tipo: c.tipo, nombre: c.nombre, detalle: [c.cuando, c.detalle].filter(Boolean).join(". "), donde: c.donde, comunidad: c })),
  ].filter((e) => !filtro || e.tipo === filtro);
  // Lo que importa es lo que viene: el calendario arranca en el mes actual, no en enero.
  const orden = meses.map((_, i) => ((mesActual || 1) - 1 + i) % 12);
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
  // Con filtro solo quedan los meses que tienen algo; siempre de 3 en 3.
  const conEventos = (i: number) => filas.some((ev) => enMes(ev as Evento, i + 1));
  const visibles = filtro ? orden.filter(conEventos) : orden;
  const paginas = Math.max(1, Math.ceil(visibles.length / 3));
  const pag = Math.min(pagina, paginas - 1);
  const tramo = visibles.slice(pag * 3, pag * 3 + 3);
  const irAMes = (m: number) => {
    const idx = visibles.indexOf(m - 1);
    if (idx >= 0) setPagina(Math.floor(idx / 3));
    requestAnimationFrame(() => document.getElementById("meses")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  // Tira: lo que viene en los próximos 6 meses, con los concursos metidos en el mes en que cierran.
  const pronto = mesActual ? seAcaban(eventos, hoy) : [];
  const yaArriba = new Set(pronto.map((x) => x.ev.nombre));
  type Tarjeta = { k: string; arriba: string; titulo: string; abajo: string; mes?: number; liga?: string };
  const tira: Tarjeta[] = [];
  if (mesActual) {
    const abiertas = conv.convocatorias.filter((c) => c.cierre >= hoy).sort((x, y) => x.cierre.localeCompare(y.cierre));
    orden.slice(0, 6).forEach((i, n) => {
      const m = i + 1;
      abiertas.filter((c) => Number(c.cierre.slice(5, 7)) === m).forEach((c) => {
        const d = Math.round((Date.parse(c.cierre) - Date.parse(hoy)) / 864e5);
        tira.push({ k: c.id, arriba: d <= 1 ? "Concurso · cierra ya" : `Concurso · te quedan ${d} días`, titulo: c.nombre.split(" · ")[0], abajo: "Ver concursos abiertos →", liga: "/fotografos/convocatorias/" });
      });
      ventana.filter((ev) => ev.mes === m && (!filtro || ev.tipo === filtro) && !yaArriba.has(ev.nombre)).forEach((ev) => {
        tira.push({ k: ev.nombre, arriba: `${n === 0 ? "Este mes" : meses[i]} · ${tiposEvento[ev.tipo]}`, titulo: ev.nombre, abajo: ev.donde ? ev.donde.split(",")[0] : "Ver en el calendario →", mes: m });
      });
    });
  }
  const desliza = (dir: number) => { const t = tiraRef.current; if (t) t.scrollBy({ left: dir * t.clientWidth * 0.9, behavior: "smooth" }); };
  return (
    <>
      <SeAcaba lista={pronto} />
      {tira.length > 0 && (
        <div className="fx-cal-tira-caja">
          <div className="fx-cal-tira-head">
            <p className="fx-eyebrow">Lo que viene</p>
            <div className="fx-cal-flechas">
              <button type="button" aria-label="Anteriores" onClick={() => desliza(-1)}>←</button>
              <button type="button" aria-label="Siguientes" onClick={() => desliza(1)}>→</button>
            </div>
          </div>
          <div className="fx-cal-ahora" ref={tiraRef}>
            {tira.map((t) => t.liga ? (
              <Link key={t.k} href={t.liga} data-concurso><small>{t.arriba}</small><b>{t.titulo}</b><span>{t.abajo}</span></Link>
            ) : (
              <button key={t.k} type="button" onClick={() => irAMes(t.mes!)}><small>{t.arriba}</small><b>{t.titulo}</b><span>{t.abajo}</span></button>
            ))}
          </div>
        </div>
      )}
      <div className="fx-filtros fx-cal-filtros" role="group" aria-label="Filtrar eventos">
        {filtros.map(([v, t]) => <button key={v} type="button" className={filtro === v ? "is-on" : ""} aria-pressed={filtro === v} onClick={() => { setFiltro(v); setPagina(0); }}>{t}</button>)}
        <a href="#agregar-evento" className="fx-cal-agregar">+ Agregar un evento</a>
      </div>
      <div className="fx-cal-pager" id="meses">
        <button type="button" onClick={() => setPagina(pag - 1)} disabled={pag === 0} aria-label="Meses anteriores">←</button>
        <p><b>{tramo.map((i) => meses[i]).join(" · ")}</b><span>{pag + 1} de {paginas}</span></p>
        <button type="button" onClick={() => setPagina(pag + 1)} disabled={pag >= paginas - 1} aria-label="Meses siguientes">→</button>
      </div>
      <ol className="fx-meses">
        {tramo.map((i) => { const nombre = meses[i];
          const del = filas.filter((ev) => enMes(ev as Evento, i + 1));
          const empiezan = del.filter((ev) => !ev.hasta || ev.mes === i + 1), siguen = del.filter((ev) => ev.hasta && ev.mes !== i + 1);
          return (
            <li key={nombre} id={nombre} className="fx-mes" data-actual={mesActual === i + 1 || undefined}>
              <h2>{nombre}{mesActual === i + 1 && <span className="fx-cal-hoy">Este mes</span>}</h2>
              <LunasMes mes={i + 1} />
              <ul>
                {empiezan.map((ev) => (
                  <li key={ev.comunidad ? `c${ev.comunidad.id}` : ev.nombre} data-tipo={ev.tipo}>
                    <span className="fx-cal-tipo">{tiposEvento[ev.tipo as keyof typeof tiposEvento] ?? "Otro"}{ev.hasta ? ` · hasta ${meses[ev.hasta - 1]}` : ""}</span>
                    <strong>{ev.liga ? <Link href={ev.liga}>{ev.nombre}</Link> : ev.nombre}</strong>
                    <p>{ev.detalle}{ev.donde ? ` · ${ev.donde}` : ""}</p>
                    {ev.comunidad && (
                      <p className="fx-cal-aporte">Aportado por {ev.comunidad.credito || "la comunidad"}{ev.comunidad.enlace && <> · <a href={ev.comunidad.enlace} target="_blank" rel="nofollow ugc noopener">más información</a></>}</p>
                    )}
                  </li>
                ))}
                {siguen.length > 0 && (
                  <li className="fx-sigue">Sigue la temporada de: {siguen.map((ev, k) => <span key={ev.nombre}>{k > 0 && ", "}{ev.liga ? <Link href={ev.liga}>{ev.nombre.toLowerCase()}</Link> : ev.nombre.toLowerCase()}</span>)}</li>
                )}
                {del.length === 0 && <li className="fx-muted">Nada con este filtro.</li>}
              </ul>
            </li>
          );
        })}
      </ol>
    </>
  );
}
