"use client";
// Calendario mes por mes: eventos curados (lib/guias) + los que aporta la comunidad y aprobó el admin (api/calendario.php).
// Los curados vienen en el HTML estático; los de la comunidad se cargan en el navegador.
import Link from "next/link";
import { useEffect, useState } from "react";
import { LunasMes } from "@/components/fx/Cielo";
import { enMes, eventos, meses, tiposEvento, type Evento } from "@/lib/guias";

type Comunidad = { id: number; nombre: string; tipo: string; mes: number; hasta: number | null; cuando: string; donde: string; detalle: string; enlace: string; credito: string };
type Fila = (Evento & { comunidad?: undefined }) | (Omit<Evento, "tipo" | "hasta"> & { tipo: string; hasta?: number; comunidad: Comunidad });

const filtros = [["", "Todo"], ["fiesta", tiposEvento.fiesta], ["naturaleza", tiposEvento.naturaleza], ["cielo", tiposEvento.cielo]] as const;

export default function CalendarioMeses() {
  const [filtro, setFiltro] = useState("");
  const [comunidad, setComunidad] = useState<Comunidad[]>([]);
  const [mesActual, setMesActual] = useState(0);
  useEffect(() => {
    setMesActual(Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Mexico_City", month: "numeric" }).format(new Date())));
    fetch("/api/calendario.php", { credentials: "same-origin" }).then((r) => r.json()).then((j) => setComunidad(Array.isArray(j.eventos) ? j.eventos : [])).catch(() => {});
  }, []);
  const filas: Fila[] = [
    ...eventos,
    ...comunidad.map((c) => ({ mes: c.mes, hasta: c.hasta ?? undefined, tipo: c.tipo, nombre: c.nombre, detalle: [c.cuando, c.detalle].filter(Boolean).join(". "), donde: c.donde, comunidad: c })),
  ].filter((e) => !filtro || e.tipo === filtro);
  return (
    <>
      <div className="fx-filtros fx-cal-filtros" role="group" aria-label="Filtrar eventos">
        {filtros.map(([v, t]) => <button key={v} type="button" className={filtro === v ? "is-on" : ""} aria-pressed={filtro === v} onClick={() => setFiltro(v)}>{t}</button>)}
        <a href="#agregar-evento" className="fx-cal-agregar">+ Agregar un evento</a>
      </div>
      <ol className="fx-meses">
        {meses.map((nombre, i) => {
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
