"use client";
// «Se acaba pronto»: lo que pasa en las próximas semanas y no vuelve hasta el año que entra.
// La escasez es real (son fechas fijas), y cada uno trae el dato que te hace ir: la luz de ese día ahí, o la luna esa noche.
import { DiscoLuna } from "@/components/fx/Cielo";
import { luna } from "@/lib/cielo";
import { fechaDia, fechaLarga, meses, proximaVez, tiposEvento, type Evento, type Proxima } from "@/lib/guias";
import { hora, horasDelSol, mediodiaDe, zonaDe } from "@/lib/horaDorada";
import { descargarIcs } from "@/lib/ics";

export type Pronto = { ev: Evento; p: Proxima };

export function seAcaban(eventos: Evento[], hoy: string, n = 3, dias = 60): Pronto[] {
  return eventos
    .map((ev) => ({ ev, p: proximaVez(ev, hoy) }))
    .filter((x): x is Pronto => !!x.p && x.p.dias <= dias)
    .sort((a, b) => a.p.ini.getTime() - b.p.ini.getTime())
    .slice(0, n);
}

const lugarCorto = (ev: Evento) => (ev.donde ?? "").split(",")[0];

function Cuando({ p }: { p: Proxima }) {
  const fin = p.fin.getTime() !== p.ini.getTime();
  if (p.pasando) return <><b>{fin ? "Ya empezó" : "Es hoy"}</b><span>{fin ? `hasta el ${fechaDia(p.fin)}` : fechaDia(p.ini)}</span></>;
  if (p.dias === 1) return <><b>Es mañana</b><span>{fechaDia(p.ini)}</span></>;
  const rango = p.ini.getUTCMonth() === p.fin.getUTCMonth() ? `del ${p.ini.getUTCDate()} al ${fechaDia(p.fin)}` : `del ${fechaDia(p.ini)} al ${fechaDia(p.fin)}`;
  return <><b>Faltan {p.dias} días</b><span>{fin ? rango : fechaDia(p.ini)}</span></>;
}

// El dato que hace ir: la hora dorada ese día en ese lugar, o qué tan oscura estará la noche.
function Dato({ ev, p }: { ev: Evento; p: Proxima }) {
  const y = p.ini.getUTCFullYear(), m = p.ini.getUTCMonth() + 1, d = p.ini.getUTCDate();
  if (ev.tipo === "cielo" && !ev.lugar) {
    const l = luna(new Date(Date.UTC(y, m - 1, d + 1, 6))); // medianoche de esa noche en el centro de México
    const pct = Math.round(l.fraccion * 100);
    return (
      <p className="fx-pronto-dato"><DiscoLuna fase={l.fase} tam={26} />
        <span>Luna al {pct}% esa noche: {pct < 30 ? "cielo oscuro, buena noche." : pct < 70 ? "busca las horas sin luna." : "mucha luz; sal después de que se meta."}</span>
      </p>
    );
  }
  if (!ev.lugar) return null;
  const [lat, lng] = ev.lugar;
  const sol = horasDelSol(mediodiaDe(y, m, d, lng), lat, lng);
  if (!sol) return null;
  const tz = zonaDe("", lng);
  return <p className="fx-pronto-dato"><span className="fx-pronto-sol" aria-hidden>☀</span><span>Hora dorada ese día en {lugarCorto(ev)}: <b>{hora(sol.doradaTarde.inicio, tz)}–{hora(sol.doradaTarde.fin, tz)}</b>. Llega 30 minutos antes.</span></p>;
}

export default function SeAcaba({ lista }: { lista: Pronto[] }) {
  if (!lista.length) return null;
  return (
    <section className="fx-pronto" aria-label="Se acaba pronto">
      <header>
        <p className="fx-eyebrow">Se acaba pronto</p>
        <h2 className="fx-h2">Pasa una vez al año. <em>Y ya casi.</em></h2>
      </header>
      <ol>
        {lista.map(({ ev, p }) => (
          <li key={ev.id ?? ev.nombre} className={ev.foto ? "con-foto" : undefined} data-tipo={ev.tipo}>
            {ev.foto ? <img src={`/img/fotografos/comunidad/${ev.foto}.webp`} alt={ev.pie ?? ""} loading="lazy" />
              : <span className="fx-pronto-dia" aria-hidden>{p.ini.getUTCDate()}<small>{meses[p.ini.getUTCMonth()].slice(0, 3)}</small></span>}
            <div className="fx-pronto-txt">
              <span className="fx-cal-tipo">{tiposEvento[ev.tipo]}{ev.donde ? ` · ${lugarCorto(ev)}` : ""}</span>
              <p className="fx-pronto-cuando"><Cuando p={p} /></p>
              <h3>{ev.nombre}</h3>
              <Dato ev={ev} p={p} />
              <p className="fx-pronto-escasez">Si no vas, la próxima es el {fechaLarga(p.despues.ini)}.</p>
              <button type="button" className="fx-btn fx-btn-light fx-btn-chico" onClick={() => descargarIcs({
                id: ev.id ?? "evento", titulo: ev.nombre, ini: p.ini, fin: p.fin, lugar: ev.donde,
                texto: ev.detalle, url: "https://wiseminds.mx/fotografos/calendario-fotografico/",
              })}>Agregar a mi calendario</button>
              {ev.pie && <small className="fx-pronto-pie">Foto: {ev.pie}</small>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
