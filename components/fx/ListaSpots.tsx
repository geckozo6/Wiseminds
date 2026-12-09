"use client";
// Lista de spots del mapa, filtrada por cercanía a un punto y/o por categorías. Primero los que tienen foto.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { categorias as nombresCat } from "@/lib/spots";
import { km, type Ciudad } from "@/lib/horaDorada";

type S = { slug: string; nombre: string; ciudad: string; entidad: string; categoria: string; lat: number | null; lng: number | null; mini?: string; fotos?: number };

export default function ListaSpots({ centro, radio = 40, categorias, ciudades, limite = 12 }: {
  centro?: Ciudad; radio?: number; categorias?: string[]; ciudades?: Ciudad[]; limite?: number;
}) {
  const [todos, setTodos] = useState<S[] | null>(null);
  const [ciudad, setCiudad] = useState(centro?.slug ?? "");
  const [cat, setCat] = useState("");
  useEffect(() => {
    let vivo = true;
    fetch("/api/spots.php").then((r) => r.json()).then((j) => vivo && setTodos(j.spots ?? [])).catch(() => vivo && setTodos([]));
    return () => { vivo = false; };
  }, []);

  const lugar = ciudades?.find((c) => c.slug === ciudad) ?? (ciudad === centro?.slug ? centro : undefined);
  const lista = useMemo(() => {
    if (!todos) return [];
    return todos
      .filter((s) => !categorias || categorias.includes(s.categoria))
      .filter((s) => !cat || s.categoria === cat)
      .map((s) => ({ ...s, d: lugar && s.lat != null && s.lng != null ? km(lugar, { lat: s.lat, lng: s.lng }) : null }))
      .filter((s) => !lugar || (s.d != null && s.d <= radio))
      .sort((a, b) => Number(!!b.mini) - Number(!!a.mini) || (a.d ?? 0) - (b.d ?? 0));
  }, [todos, categorias, cat, lugar, radio]);
  const conFoto = lista.filter((s) => s.mini).slice(0, limite);
  const resto = lista.filter((s) => !conFoto.includes(s)).slice(0, 30);
  const cats = categorias ?? Object.keys(nombresCat).filter((k) => k !== "otro");

  return (
    <div className="fx-lista-spots">
      <div className="fx-hd-controles">
        {ciudades && (
          <label>Ciudad
            <select value={ciudad} onChange={(e) => setCiudad(e.target.value)}>
              <option value="">Todo México</option>
              {ciudades.map((c) => <option key={c.slug} value={c.slug}>{c.nombre}</option>)}
            </select>
          </label>
        )}
        {cats.length > 1 && (
          <div className="fx-filtros" role="group" aria-label="Tipo de spot">
            <button type="button" aria-pressed={!cat} onClick={() => setCat("")}>Todos</button>
            {cats.map((k) => <button key={k} type="button" aria-pressed={cat === k} onClick={() => setCat(k)}>{nombresCat[k]}</button>)}
          </div>
        )}
      </div>
      {todos === null ? <p className="fx-muted">Buscando spots…</p> : lista.length === 0 ? (
        <p className="fx-muted">Todavía no hay spots de este tipo aquí. <Link href="/fotografos/spots/agregar/">Comparte el primero</Link>.</p>
      ) : (
        <>
          {conFoto.length > 0 && (
            <ul className="fx-hd-spots-lista">
              {conFoto.map((s) => (
                <li key={s.slug}><Link href={`/fotografos/spots/${s.slug}/`}>
                  <img src={s.mini} alt="" loading="lazy" width={320} height={240} />
                  <span className="fx-hd-spot-nombre">{s.nombre}</span>
                  <span className="fx-hd-spot-lugar">{nombresCat[s.categoria] ?? "Spot"} · {[...new Set([s.ciudad, s.entidad].filter(Boolean))].join(", ")}</span>
                </Link></li>
              ))}
            </ul>
          )}
          {resto.length > 0 && (
            <>
              <h3 className="fx-h4 fx-lista-mas">{conFoto.length ? "Más spots (todavía sin foto)" : "Spots (todavía sin foto)"}</h3>
              <ul className="fx-lista-texto">
                {resto.map((s) => (
                  <li key={s.slug}><Link href={`/fotografos/spots/${s.slug}/`}>{s.nombre}</Link> <span className="fx-muted">· {nombresCat[s.categoria] ?? "Spot"} · {s.ciudad || s.entidad}</span></li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}
