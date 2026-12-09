"use client";
// Fase lunar de hoy y noches para fotografiar la Vía Láctea. Todo se calcula en el navegador con lib/cielo.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { lunaciones, luna, nombreFase, noche, rumbo, salidaPuestaLuna, type Noche } from "@/lib/cielo";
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

const AQUI = "tu-ubicacion";
// Con «mi ubicación» se usa la zona horaria del teléfono; si no es de América (viajero, navegador raro), la del centro.
const zonaNavegador = () => { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return z?.startsWith("America/") ? z : "America/Mexico_City"; };
const forma = (inc: number) => inc >= 60 ? "casi vertical" : inc >= 30 ? "inclinado" : "casi acostado (el arco)";
const consejoForma = (inc: number) => inc >= 60 ? "Va bien en vertical; en panorámica vertical sale el brazo completo." : inc >= 30 ? "Encuadre horizontal o diagonal; deja el núcleo en un tercio." : "Época del arco: panorámica horizontal de 6 a 10 fotos con traslape.";

export function ViaLactea({ inicial }: { inicial: Ciudad }) {
  const [lugar, setLugar] = useState(inicial);
  const [listo, setListo] = useState(false);
  const [todas, setTodas] = useState(false);
  const [gps, setGps] = useState<"" | "buscando" | "error">("");
  useEffect(() => setListo(true), []);
  const tz = lugar.slug === AQUI ? zonaNavegador() : zonaDe(lugar.entidad, lugar.lng);
  const larga = (n: Noche) => !!n.ventana && n.ventana.fin.valueOf() - n.ventana.inicio.valueOf() >= 3600000;
  const { noches, desdeTemporada } = useMemo(() => {
    if (!listo) return { noches: [], desdeTemporada: false };
    const [y, m, d] = hoyEn(tz);
    const desde = (ini: number) => Array.from({ length: 30 }, (_, i) => {
      const md = mediodiaDe(y, m, d + ini + i, lugar.lng);
      return { fecha: md, n: noche(md, lugar.lat, lugar.lng) };
    });
    let lista = desde(0), mover = false;
    // Fuera de temporada (nov-ene): buscar la primera noche buena del año y mostrar desde ahí.
    if (!lista.some((x) => larga(x.n))) {
      for (let i = 30; i < 365; i += 3) {
        const md = mediodiaDe(y, m, d + i, lugar.lng);
        if (larga(noche(md, lugar.lat, lugar.lng))) { lista = desde(i); mover = true; break; }
      }
    }
    return { noches: lista, desdeTemporada: mover };
  }, [listo, lugar, tz]);
  const buenas = noches.filter((x) => larga(x.n));
  const prox = buenas[0];
  const usarUbicacion = () => {
    if (!navigator.geolocation) return setGps("error");
    setGps("buscando");
    navigator.geolocation.getCurrentPosition(
      (p) => { setLugar({ slug: AQUI, nombre: "tu ubicación", entidad: "", lat: p.coords.latitude, lng: p.coords.longitude }); setGps(""); },
      () => setGps("error"), { timeout: 15000, maximumAge: 600000 });
  };
  const filas = todas ? noches : buenas;
  return (
    <div className="fx-hd">
      <div className="fx-vl-controles">
        <SelectorCiudad lugar={lugar.slug === AQUI ? inicial : lugar} setLugar={setLugar} />
        <button type="button" className="fx-btn fx-btn-ghost" onClick={usarUbicacion} disabled={gps === "buscando"}>
          {gps === "buscando" ? "Buscando…" : lugar.slug === AQUI ? "✓ Usando tu ubicación" : "◎ Usar mi ubicación"}
        </button>
        {gps === "error" && <span className="fx-muted fx-small">No se pudo leer tu ubicación; elige la ciudad más cercana.</span>}
      </div>
      {listo && desdeTemporada && noches[0] && (
        <p className="fx-hd-ahora">Ahora el núcleo se esconde con el sol. En {lugar.nombre} la temporada empieza hacia el {fecha(noches[0].fecha, tz, { day: "numeric", month: "long" })}.</p>
      )}
      {listo && prox?.n.mejor && prox.n.ventana && (
        <div className="fx-vl-plan">
          <p className="fx-vl-plan-eyebrow">Próxima buena noche · {lugar.nombre}</p>
          <h2>{fecha(prox.fecha, tz, { weekday: "long", day: "numeric", month: "long" })}</h2>
          <dl>
            <div><dt>Ventana sin luna</dt><dd>{hora(prox.n.ventana.inicio, tz)} – {hora(prox.n.ventana.fin, tz)}</dd></div>
            <div><dt>Mejor momento</dt><dd>{hora(prox.n.mejor.hora, tz)}, a {prox.n.mejor.altura}° de altura</dd></div>
            <div><dt>Hacia dónde apuntar</dt><dd>Al {rumbo(prox.n.mejor.azimut)} ({prox.n.mejor.azimut}°)</dd></div>
            <div><dt>Cómo se ve el brazo</dt><dd>{forma(prox.n.mejor.inclinacion)}</dd></div>
          </dl>
          <p className="fx-vl-plan-tip">{consejoForma(prox.n.mejor.inclinacion)} Llega al menos una hora antes para encontrar tu primer plano con luz y dejar la cámara armada.</p>
        </div>
      )}
      {listo && (
        <div className="fx-hd-tabla-caja">
          <div className="fx-vl-tabla-tit">
            <p className="fx-hd-ahora">{buenas.length ? `${buenas.length} noches buenas en estos 30 días` : "En estos 30 días el núcleo no se ve bien de noche"}</p>
            <button type="button" className="fx-btn-link" onClick={() => setTodas(!todas)}>{todas ? "Solo las noches buenas" : "Ver las 30 noches"}</button>
          </div>
          <table className="fx-hd-tabla">
            <thead><tr><th>Noche</th><th>Sin luna</th><th>Mejor momento</th><th>Hacia</th><th>Luna</th></tr></thead>
            <tbody>{filas.map(({ fecha: f, n }) => (
              <tr key={f.valueOf()} className={larga(n) ? undefined : "fx-vl-mala"}>
                <th>{fecha(f, tz, { weekday: "short", day: "numeric", month: "short" })}</th>
                <td className={larga(n) ? "fx-noche-buena" : undefined}>{n.ventana ? `${hora(n.ventana.inicio, tz)} – ${hora(n.ventana.fin, tz)}` : "–"}</td>
                <td>{n.mejor ? `${hora(n.mejor.hora, tz)} · ${n.mejor.altura}°` : n.alturaMax > 0 ? "Con luna" : "No sale"}</td>
                <td>{n.mejor ? rumbo(n.mejor.azimut) : "–"}</td>
                <td>{Math.round(n.iluminada * 100)}%</td>
              </tr>
            ))}</tbody>
          </table>
          <p className="fx-muted fx-small">
            Noche buena: oscuridad total (sol 18° bajo el horizonte), sin luna en el cielo y con el núcleo a más de 10° durante una hora o más. Calculado para {lugar.slug === AQUI ? "tu ubicación" : `el centro de ${lugar.nombre}`}; no considera nubes ni contaminación lumínica. <Link href="/fotografos/fase-lunar/">Ver la fase lunar</Link>.
          </p>
        </div>
      )}
    </div>
  );
}

// Tiempo máximo de exposición antes de que las estrellas se vean como rayitas.
// Regla del 500 (pantalla o impresión chica) y NPF simplificada (estrellas puntuales al ampliar), con pixel de ~4 µm.
export function CalculadoraExposicion() {
  const [focal, setFocal] = useState(20);
  const [sensor, setSensor] = useState(1);
  const [f, setF] = useState(2.8);
  const equiv = focal * sensor;
  const r500 = 500 / equiv;
  const pixel = 4.3 / sensor; // pitch típico: ~4.3 µm en full frame de 24 MP, más chico en sensores recortados
  const npf = (35 * f + 30 * pixel) / focal;
  const s = (x: number) => (x >= 10 ? Math.floor(x) : Math.floor(x * 2) / 2).toString();
  return (
    <div className="fx-vl-calc">
      <label>Lente (mm)<input type="number" min={8} max={200} value={focal} onChange={(e) => setFocal(Math.max(1, Number(e.target.value) || 1))} /></label>
      <label>Sensor
        <select value={sensor} onChange={(e) => setSensor(Number(e.target.value))}>
          <option value={1}>Full frame</option>
          <option value={1.5}>APS-C (Nikon, Sony, Fuji)</option>
          <option value={1.6}>APS-C Canon</option>
          <option value={2}>Micro 4/3</option>
        </select>
      </label>
      <label>Apertura
        <select value={f} onChange={(e) => setF(Number(e.target.value))}>
          {[1.4, 1.8, 2, 2.8, 4].map((x) => <option key={x} value={x}>f/{x}</option>)}
        </select>
      </label>
      <p><b>{s(npf)} s</b> para estrellas puntuales al ampliar<br /><span className="fx-muted">{s(r500)} s si solo la vas a ver en pantalla (regla del 500)</span></p>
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
