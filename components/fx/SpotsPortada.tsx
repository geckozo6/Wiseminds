"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Spot } from "@/lib/spots";
import type { Caja } from "./Mapa";
import { TopMini } from "./TopComunidad";

const Mapa = dynamic(() => import("./Mapa"), { ssr: false, loading: () => <div className="fx-mapa fx-mapa-carga" style={{ height: 480 }} /> });

type Zona = { caja: [[number, number], [number, number]]; nombre: string; n: number };
const RADIO_KM = 45;
const km = (a: Spot, b: Spot) => {
  const r = Math.PI / 180, dLat = (b.lat! - a.lat!) * r, dLng = (b.lng! - a.lng!) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat! * r) * Math.cos(b.lat! * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const peso = (s: Spot) => (typeof s.fotos === "number" ? s.fotos : 0) * 3 + (s.fui ?? 0) * 2 + (s.quiero ?? 0) + (s.vistas ?? 0) * 0.2 + (s.mini ? 4 : 0) + (s.destacado ? 50 : 0);
const masComun = (l: string[]) => [...l.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";

// Zonas con más spots con foto (sin encimarse), de la más densa a la menos: el mapa abre en la primera.
function zonasDensas(spots: Spot[]): Zona[] {
  let libres = spots.filter((s) => s.mini && s.lat !== null);
  if (libres.length < 3) libres = spots.filter((s) => s.lat !== null);
  const zonas: Zona[] = [];
  while (libres.length && zonas.length < 6) {
    let mejor: Spot[] = [];
    for (const s of libres) { const v = libres.filter((o) => km(s, o) <= RADIO_KM); if (v.length > mejor.length) mejor = v; }
    if (mejor.length < 2 && zonas.length) break;
    const lats = mejor.map((s) => s.lat!), lngs = mejor.map((s) => s.lng!);
    const pad = mejor.length === 1 ? 0.12 : 0.02;
    zonas.push({
      caja: [[Math.min(...lats) - pad, Math.min(...lngs) - pad], [Math.max(...lats) + pad, Math.max(...lngs) + pad]],
      nombre: masComun(mejor.map((s) => s.ciudad).filter(Boolean)) || masComun(mejor.map((s) => s.entidad).filter(Boolean)), n: mejor.length,
    });
    libres = libres.filter((s) => !mejor.includes(s));
  }
  return zonas;
}

// Portada: el mapa abre en la zona con más spots y a la izquierda se ven las fotos de lo que está en pantalla.
export default function SpotsPortada() {
  const [spots, setSpots] = useState<Spot[]>([]);
  const [i, setI] = useState(0);
  const [todo, setTodo] = useState(false);
  const [caja, setCaja] = useState<Caja | null>(null);
  const [activo, setActivo] = useState<string>();
  useEffect(() => { fetch("/api/spots.php").then((r) => r.json()).then((j) => j.ok && setSpots(j.spots)).catch(() => {}); }, []);

  const zonas = useMemo(() => zonasDensas(spots), [spots]);
  const zona = todo ? null : zonas[i % Math.max(zonas.length, 1)];
  const puntos = useMemo(() => spots.filter((s) => s.lat !== null).map((s) => ({
    id: String(s.id), lat: s.lat!, lng: s.lng!, tipo: "libre" as const, titulo: s.nombre, sub: [s.ciudad, s.entidad].filter(Boolean).join(", "), href: `/fotografos/spots/${s.slug}/`, mini: s.mini,
  })), [spots]);
  const enVista = useMemo(() => (caja ? spots.filter((s) => s.lat! >= caja.s && s.lat! <= caja.n && s.lng! >= caja.w && s.lng! <= caja.e) : [])
    .sort((a, b) => peso(b) - peso(a)), [spots, caja]);
  const conFoto = enVista.filter((s) => s.mini);
  const estados = new Set(spots.map((s) => s.entidad).filter(Boolean)).size;
  const tarjetas = [...conFoto, ...enVista.filter((x) => !x.mini)].slice(0, 6);
  // Las fotos más recientes/valoradas de todo México: aunque haya pocas, la sección abre con fotos reales.
  const galeria = useMemo(() => spots.filter((s) => s.mini).sort((a, b) => peso(b) - peso(a)).slice(0, 5), [spots]);

  return (
    <div className="fx-spots-portada">
      {galeria.length > 0 && (
        <ul className={`fx-spots-fotos fx-spots-fotos-${galeria.length}`} aria-label="Fotos de la comunidad">
          {galeria.map((s) => (
            <li key={s.id}><Link href={`/fotografos/spots/${s.slug}/`}>
              <img src={s.mini} alt="" loading="lazy" />
              <span><b>{s.nombre}</b><small>{[s.ciudad, s.entidad].filter(Boolean).join(", ")}</small></span>
            </Link></li>
          ))}
        </ul>
      )}
      <div className="fx-zona-head" aria-live="polite">
        <p><small>{todo ? "Todo México" : zona?.nombre ? `Alrededor de ${zona.nombre}` : "En esta zona"}</small>
          <span><b>{enVista.length} {enVista.length === 1 ? "spot" : "spots"}</b>{conFoto.length > 0 && <span className="fx-muted"> · {conFoto.length} con fotos</span>}</span></p>
        <div className="fx-zona-botones">
          {zonas.length > 1 && <button type="button" onClick={() => { setTodo(false); setI(i + 1); }}>Otra zona →</button>}
          <button type="button" onClick={() => setTodo(!todo)}>{todo ? "Acercar" : "Ver todo México"}</button>
        </div>
      </div>
      <div className="fx-zona">
        <aside className="fx-zona-lista">
          {tarjetas.length === 0 ? <p className="fx-muted fx-small">{spots.length ? "Mueve el mapa para ver los spots de otra zona." : "Cargando spots…"}</p> : (
            <ul className="fx-zona-spots">
              {tarjetas.map((s) => (
                <li key={s.id} className={s.mini ? undefined : "fx-zona-sinfoto"} onMouseEnter={() => setActivo(String(s.id))} onMouseLeave={() => setActivo(undefined)}>
                  <Link href={`/fotografos/spots/${s.slug}/`}>
                    {s.mini && <img src={s.mini} alt="" loading="lazy" width={240} height={160} />}
                    <span><b>{s.nombre}</b><small>{[s.ciudad, s.entidad].filter(Boolean).join(", ")}</small></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {enVista.length > tarjetas.length && <Link href="/fotografos/spots/" className="fx-zona-mas">Ver los {enVista.length} spots de esta zona en el mapa completo →</Link>}
        </aside>
        <div className="fx-zona-mapa"><Mapa alto="100%" puntos={puntos} vista={zona?.caja ?? null} alMover={setCaja} resaltar={activo} /></div>
      </div>
      <div className="fx-spots-portada-pie">
        <p>{spots.length > 0 ? <><b>{spots.length} spots</b>{estados > 0 && <> en {estados} estados</>}, y contando.</> : "El mapa que arma la comunidad."}</p>
        <div className="fx-actions">
          <Link href="/fotografos/spots/" className="fx-btn fx-btn-accent">Abrir el mapa</Link>
          <Link href="/fotografos/spots/agregar/" className="fx-btn fx-btn-ghost">Comparte un spot</Link>
        </div>
      </div>
      <TopMini />
    </div>
  );
}
