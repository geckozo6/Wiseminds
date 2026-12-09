"use client";
// Fase lunar de hoy y noches para fotografiar la Vía Láctea. Todo se calcula en el navegador con lib/cielo.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { lunaciones, luna, nombreFase, noche, salidaPuestaLuna } from "@/lib/cielo";
import { ciudades, hora, hoyEn, mediodiaDe, zonaDe, type Ciudad } from "@/lib/horaDorada";

const fecha = (d: Date, tz: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-MX", { timeZone: tz, ...o }).format(d);

function SelectorCiudad({ lugar, setLugar }: { lugar: Ciudad; setLugar: (c: Ciudad) => void }) {
  return (
    <div className="fx-hd-controles">
      <label>Ciudad
        <select value={lugar.slug} onChange={(e) => { const c = ciudades.find((x) => x.slug === e.target.value); if (c) setLugar(c); }}>
          {[...ciudades].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map((c) => <option key={c.slug} value={c.slug}>{c.nombre}{c.nombre !== c.entidad ? `, ${c.entidad}` : ""}</option>)}
        </select>
      </label>
    </div>
  );
}

// Disco de la luna: parte iluminada a la derecha si crece, a la izquierda si mengua (visto desde el hemisferio norte).
export function DiscoLuna({ fase, tam = 160 }: { fase: number; tam?: number }) {
  const r = 50, f = (1 - Math.cos(fase * 2 * Math.PI)) / 2, crece = fase < 0.5;
  const rx = r * Math.abs(1 - 2 * f), gibosa = f > 0.5;
  const d = crece
    ? `M0,${-r} A${r},${r} 0 0 1 0,${r} A${rx},${r} 0 0 ${gibosa ? 1 : 0} 0,${-r}`
    : `M0,${-r} A${r},${r} 0 0 0 0,${r} A${rx},${r} 0 0 ${gibosa ? 0 : 1} 0,${-r}`;
  return (
    <svg className="fx-luna-disco" viewBox="-52 -52 104 104" width={tam} height={tam} role="img" aria-label={`${nombreFase(fase)}, ${Math.round(f * 100)}% iluminada`}>
      <circle r={r} fill="#24211f" stroke="#3a3532" />
      {f > 0.01 && <path d={d} fill="#efe6d4" />}
    </svg>
  );
}

export function FaseLunar({ inicial }: { inicial: Ciudad }) {
  const [lugar, setLugar] = useState(inicial);
  const [listo, setListo] = useState(false);
  useEffect(() => setListo(true), []);
  const tz = zonaDe(lugar.entidad, lugar.lng);
  const datos = useMemo(() => {
    if (!listo) return null;
    const ahora = new Date();
    const [y, m, d] = hoyEn(tz);
    const ini = new Date(mediodiaDe(y, m, d, lugar.lng).valueOf() - 12 * 3600000);
    return { ahora, l: luna(ahora), sp: salidaPuestaLuna(ini, lugar.lat, lugar.lng), proximas: lunaciones(ahora, new Date(ahora.valueOf() + 190 * 86400000)) };
  }, [listo, lugar, tz]);
  return (
    <div className="fx-hd">
      <SelectorCiudad lugar={lugar} setLugar={setLugar} />
      {datos ? (
        <div className="fx-luna-hoy">
          <DiscoLuna fase={datos.l.fase} />
          <div className="fx-luna-datos">
            <p className="fx-hd-cuando">{lugar.nombre} · <span className="fx-hd-fecha">{fecha(datos.ahora, tz, { weekday: "long", day: "numeric", month: "long" })}</span></p>
            <p className="fx-hd-ahora">{nombreFase(datos.l.fase)} · {Math.round(datos.l.fraccion * 100)}% iluminada</p>
            <dl>
              <dt>Sale la luna</dt><dd>{datos.sp.sale ? hora(datos.sp.sale, tz) : "No sale hoy"}</dd>
              <dt>Se pone</dt><dd>{datos.sp.se_pone ? hora(datos.sp.se_pone, tz) : "No se pone hoy"}</dd>
            </dl>
          </div>
        </div>
      ) : <p className="fx-muted">Calculando…</p>}
      {datos && (
        <div className="fx-hd-tabla-caja">
          <h2 className="fx-h3">Próximas lunas llenas y nuevas</h2>
          <table className="fx-hd-tabla">
            <thead><tr><th>Fecha</th><th>Luna</th><th>Para fotografiar</th></tr></thead>
            <tbody>{datos.proximas.map((p) => (
              <tr key={p.fecha.valueOf()}>
                <th>{fecha(p.fecha, tz, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</th>
                <td>{p.tipo === "llena" ? "Llena" : "Nueva"}</td>
                <td>{p.tipo === "llena" ? "Luna saliendo junto al atardecer: paisaje y ciudad con luna grande." : "Cielo más oscuro del mes: estrellas y Vía Láctea."}</td>
              </tr>
            ))}</tbody>
          </table>
          <p className="fx-muted fx-small">Hora del centro de {lugar.nombre}. El momento exacto de luna llena o nueva puede variar unas horas; la luna se ve casi igual de llena la noche anterior y la siguiente.</p>
        </div>
      )}
    </div>
  );
}

export function ViaLactea({ inicial }: { inicial: Ciudad }) {
  const [lugar, setLugar] = useState(inicial);
  const [listo, setListo] = useState(false);
  useEffect(() => setListo(true), []);
  const tz = zonaDe(lugar.entidad, lugar.lng);
  const { noches, buenas, desdeTemporada } = useMemo(() => {
    if (!listo) return { noches: [], buenas: 0, desdeTemporada: false };
    const [y, m, d] = hoyEn(tz);
    const larga = (n: ReturnType<typeof noche>) => !!n.ventana && n.ventana.fin.valueOf() - n.ventana.inicio.valueOf() >= 3600000;
    const desde = (ini: number) => Array.from({ length: 30 }, (_, i) => {
      const md = mediodiaDe(y, m, d + ini + i, lugar.lng);
      return { fecha: md, n: noche(md, lugar.lat, lugar.lng) };
    });
    let lista = desde(0), cuenta = lista.filter((x) => larga(x.n)).length, mover = false;
    // Fuera de temporada (nov-ene): buscar la primera noche buena del año y mostrar desde ahí.
    if (!cuenta) {
      for (let i = 30; i < 365; i += 3) {
        const md = mediodiaDe(y, m, d + i, lugar.lng);
        if (larga(noche(md, lugar.lat, lugar.lng))) { lista = desde(i); cuenta = lista.filter((x) => larga(x.n)).length; mover = true; break; }
      }
    }
    return { noches: lista, buenas: cuenta, desdeTemporada: mover };
  }, [listo, lugar, tz]);
  return (
    <div className="fx-hd">
      <SelectorCiudad lugar={lugar} setLugar={setLugar} />
      {listo && (
        <p className="fx-hd-ahora">
          {desdeTemporada && noches[0]
            ? `Ahora el núcleo de la Vía Láctea se esconde con el sol. La temporada en ${lugar.nombre} empieza hacia el ${fecha(noches[0].fecha, tz, { day: "numeric", month: "long" })}: estas son las primeras noches`
            : buenas ? `${buenas} noches buenas para la Vía Láctea en los próximos 30 días` : "En los próximos 30 días el núcleo de la Vía Láctea no se ve bien de noche"}
        </p>
      )}
      {listo && (
        <div className="fx-hd-tabla-caja">
          <table className="fx-hd-tabla">
            <thead><tr><th>Noche</th><th>Luna</th><th>Núcleo visible sin luna</th><th>Altura máx.</th></tr></thead>
            <tbody>{noches.map(({ fecha: f, n }) => {
              const larga = n.ventana && n.ventana.fin.valueOf() - n.ventana.inicio.valueOf() >= 3600000;
              return (
                <tr key={f.valueOf()}>
                  <th>{fecha(f, tz, { weekday: "short", day: "numeric", month: "short" })}</th>
                  <td>{Math.round(n.iluminada * 100)}%</td>
                  <td className={larga ? "fx-noche-buena" : undefined}>{n.ventana ? `${hora(n.ventana.inicio, tz)} – ${hora(n.ventana.fin, tz)}` : "–"}</td>
                  <td>{n.alturaMax > 0 ? `${n.alturaMax}°` : "No sale"}</td>
                </tr>
              );
            })}</tbody>
          </table>
          <p className="fx-muted fx-small">
            «Núcleo visible sin luna»: noche cerrada (sol 18° bajo el horizonte), sin luna en el cielo y con el centro de la Vía Láctea a más de 10° de altura, en el centro de {lugar.nombre}. En naranja, ventanas de una hora o más. Esto no considera nubes ni contaminación lumínica: aléjate de la ciudad. <Link href="/fotografos/fase-lunar/">Ver la fase lunar</Link>.
          </p>
        </div>
      )}
    </div>
  );
}

// Lunas llenas y nuevas del próximo mes `m` (1-12), para el calendario.
export function LunasMes({ mes }: { mes: number }) {
  const [txt, setTxt] = useState("");
  useEffect(() => {
    const tz = "America/Mexico_City";
    const [y, m] = hoyEn(tz);
    const anio = mes >= m ? y : y + 1;
    const lun = lunaciones(new Date(Date.UTC(anio, mes - 1, 1, 6)), new Date(Date.UTC(anio, mes, 1, 6)));
    const f = (d: Date) => new Intl.DateTimeFormat("es-MX", { timeZone: tz, day: "numeric" }).format(d);
    const llenas = lun.filter((x) => x.tipo === "llena").map((x) => f(x.fecha)), nuevas = lun.filter((x) => x.tipo === "nueva").map((x) => f(x.fecha));
    setTxt(`${anio}: luna llena el ${llenas.join(" y ") || "–"}, luna nueva el ${nuevas.join(" y ") || "–"}`);
  }, [mes]);
  return <p className="fx-luna-ev">{txt || " "}</p>;
}
