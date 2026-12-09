"use client";
// Calculadora de hora dorada: horas de hoy (y de los próximos días) en una ciudad o en tu ubicación, y los spots con foto cerca.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ciudades, horasDelSol, hora, hoyEn, km, mediodiaDe, minutos, zonaDe, type Ciudad, type DiaSol, type Tramo } from "@/lib/horaDorada";
import { slugDe } from "@/lib/spots";

type Lugar = { nombre: string; entidad: string; lat: number; lng: number; slug?: string };
type SpotCerca = { slug: string; nombre: string; ciudad: string; entidad: string; lat: number; lng: number; mini: string; d: number };

const DIAS = 7;
const tramo = (t: Tramo, tz: string) => `${hora(t.inicio, tz)} – ${hora(t.fin, tz)}`;
const fechaLarga = (d: Date, tz: string) => new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(d);
const fechaCorta = (d: Date, tz: string) => new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(d);

function dias(l: Lugar, tz: string, desde: number) {
  const [y, m, d] = hoyEn(tz);
  return Array.from({ length: DIAS }, (_, i) => {
    const f = mediodiaDe(y, m, d + desde + i, l.lng);
    return { fecha: f, sol: horasDelSol(f, l.lat, l.lng) };
  });
}

// Qué pasa ahora: en hora dorada, en hora azul, o cuánto falta para la siguiente.
function estadoAhora(s: DiaSol | null, manana: DiaSol | null): string {
  if (!s) return "";
  const t = Date.now();
  const en = (x: Tramo) => t >= x.inicio.valueOf() && t < x.fin.valueOf();
  if (en(s.doradaManana) || en(s.doradaTarde)) return "Ahora mismo es hora dorada";
  if (en(s.azulManana) || en(s.azulTarde)) return "Ahora mismo es hora azul";
  const sig = [s.doradaManana, s.doradaTarde, manana?.doradaManana].find((x) => x && x.inicio.valueOf() > t);
  if (!sig) return "";
  const min = Math.round((sig.inicio.valueOf() - t) / 60000);
  const h = Math.floor(min / 60), r = min % 60;
  return `La siguiente hora dorada empieza en ${h ? `${h} h ` : ""}${r} min`;
}

export default function HoraDorada({ inicial }: { inicial: Ciudad }) {
  const [lugar, setLugar] = useState<Lugar>(inicial);
  const [desde, setDesde] = useState(0);
  const [listo, setListo] = useState(false); // las horas dependen del reloj del visitante: se pintan ya en el navegador
  const [ubicando, setUbicando] = useState("");
  const [spots, setSpots] = useState<SpotCerca[] | null>(null);
  const [, setTic] = useState(0);
  const tz = zonaDe(lugar.entidad, lugar.lng);

  useEffect(() => { setListo(true); const i = setInterval(() => setTic((x) => x + 1), 60000); return () => clearInterval(i); }, []);

  useEffect(() => {
    let vivo = true;
    fetch("/api/spots.php").then((r) => r.json()).then((j) => {
      if (!vivo) return;
      const todos = (j.spots ?? []) as (Omit<SpotCerca, "d"> & { fotos: number })[];
      setSpots(todos.filter((s) => s.lat != null && s.mini).map((s) => ({ ...s, d: km(lugar, s) })).filter((s) => s.d <= 120).sort((a, b) => a.d - b.d).slice(0, 6));
    }).catch(() => vivo && setSpots([]));
    return () => { vivo = false; };
  }, [lugar]);

  const lista = useMemo(() => (listo ? dias(lugar, tz, desde) : []), [listo, lugar, tz, desde]);
  const hoy = lista[0]?.sol ?? null;

  const usarUbicacion = () => {
    if (!navigator.geolocation) { setUbicando("Tu navegador no comparte ubicación."); return; }
    setUbicando("Buscando tu ubicación…");
    navigator.geolocation.getCurrentPosition((p) => {
      const { latitude: lat, longitude: lng } = p.coords;
      const cerca = [...ciudades].sort((a, b) => km({ lat, lng }, a) - km({ lat, lng }, b))[0];
      setLugar({ nombre: "Tu ubicación", entidad: cerca.entidad, lat, lng });
      setDesde(0); setUbicando("");
    }, () => setUbicando("No pudimos obtener tu ubicación. Elige tu ciudad."), { timeout: 10000, maximumAge: 600000 });
  };

  return (
    <div className="fx-hd">
      <div className="fx-hd-controles">
        <label>Ciudad
          <select value={lugar.slug ?? ""} onChange={(e) => { const c = ciudades.find((x) => x.slug === e.target.value); if (c) { setLugar(c); setDesde(0); } }}>
            {!lugar.slug && <option value="">Tu ubicación</option>}
            {[...ciudades].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map((c) => <option key={c.slug} value={c.slug}>{c.nombre}{c.nombre !== c.entidad ? `, ${c.entidad}` : ""}</option>)}
          </select>
        </label>
        <button type="button" className="fx-btn fx-btn-ghost fx-btn-sm" onClick={usarUbicacion}>Usar mi ubicación</button>
        <div className="fx-hd-dias" role="group" aria-label="Día">
          {["Hoy", "Mañana"].map((t, i) => <button key={t} type="button" aria-pressed={desde === i} onClick={() => setDesde(i)}>{t}</button>)}
        </div>
      </div>
      {ubicando && <p className="fx-muted fx-small">{ubicando}</p>}

      <div className="fx-hd-hoy" aria-live="polite">
        <p className="fx-hd-cuando">{listo && lista[0] ? <>{lugar.nombre} · <span className="fx-hd-fecha">{fechaLarga(lista[0].fecha, tz)}</span></> : lugar.nombre}</p>
        {desde === 0 && listo && <p className="fx-hd-ahora">{estadoAhora(hoy, lista[1]?.sol ?? null)}</p>}
        <div className="fx-hd-tarjetas">
          <section className="fx-hd-tarjeta fx-hd-manana">
            <h2>Por la mañana</h2>
            <p className="fx-hd-grande">{hoy ? tramo(hoy.doradaManana, tz) : "--:-- – --:--"}</p>
            <p className="fx-hd-sub">Hora dorada{hoy && ` · ${minutos(hoy.doradaManana)} min`}</p>
            <dl>
              <dt>Hora azul</dt><dd>{hoy ? tramo(hoy.azulManana, tz) : "–"}</dd>
              <dt>Sale el sol</dt><dd>{hoy ? hora(hoy.amanecer, tz) : "–"}</dd>
            </dl>
          </section>
          <section className="fx-hd-tarjeta fx-hd-tarde">
            <h2>Por la tarde</h2>
            <p className="fx-hd-grande">{hoy ? tramo(hoy.doradaTarde, tz) : "--:-- – --:--"}</p>
            <p className="fx-hd-sub">Hora dorada{hoy && ` · ${minutos(hoy.doradaTarde)} min`}</p>
            <dl>
              <dt>Se pone el sol</dt><dd>{hoy ? hora(hoy.atardecer, tz) : "–"}</dd>
              <dt>Hora azul</dt><dd>{hoy ? tramo(hoy.azulTarde, tz) : "–"}</dd>
            </dl>
          </section>
        </div>
      </div>

      {listo && (
        <div className="fx-hd-tabla-caja">
          <h2 className="fx-h3">Los próximos {DIAS} días</h2>
          <table className="fx-hd-tabla">
            <thead><tr><th>Día</th><th>Dorada mañana</th><th>Dorada tarde</th><th>Azul tarde</th></tr></thead>
            <tbody>{lista.map(({ fecha, sol }) => <tr key={fecha.valueOf()}><th>{fechaCorta(fecha, tz)}</th><td>{sol ? tramo(sol.doradaManana, tz) : "–"}</td><td>{sol ? tramo(sol.doradaTarde, tz) : "–"}</td><td>{sol ? tramo(sol.azulTarde, tz) : "–"}</td></tr>)}</tbody>
          </table>
          <p className="fx-muted fx-small">Horas calculadas para {lugar.nombre === "Tu ubicación" ? "tu ubicación" : `el centro de ${lugar.nombre}`} ({tz.replace("America/", "").replace("_", " ")}). En montaña o entre edificios el sol se esconde antes: cuenta con unos minutos menos.</p>
        </div>
      )}

      <div className="fx-hd-spots">
        <h2 className="fx-h3">Dónde aprovecharla cerca</h2>
        {spots === null ? <p className="fx-muted">Buscando spots…</p> : spots.length === 0 ? (
          <p className="fx-muted">Todavía no hay spots con foto cerca. <Link href="/fotografos/spots/agregar/">Comparte el primero</Link>.</p>
        ) : (
          <>
            <ul className="fx-hd-spots-lista">
              {spots.map((s) => (
                <li key={s.slug}><Link href={`/fotografos/spots/${s.slug}/`}>
                  <img src={s.mini} alt="" loading="lazy" width={320} height={240} />
                  <span className="fx-hd-spot-nombre">{s.nombre}</span>
                  <span className="fx-hd-spot-lugar">{[s.ciudad, s.entidad].filter(Boolean).join(", ")} · {s.d < 1 ? "aquí" : `${Math.round(s.d)} km`}</span>
                </Link></li>
              ))}
            </ul>
            <p><Link href={`/fotografos/spots/en/${slugDe(lugar.entidad)}/`} className="fx-link">Ver todos los spots en {lugar.entidad} →</Link></p>
          </>
        )}
      </div>
    </div>
  );
}
