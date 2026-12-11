"use client";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "./mapa.css";
import { useEffect, useRef, useState } from "react";
import type * as LT from "leaflet";

// Mapa con OpenStreetMap (sin llave ni cobro). Leaflet se carga solo en el navegador.
export type Punto = { id: string; lat: number; lng: number; tipo: "libre" | "renta" | "yo"; titulo: string; sub?: string; href: string; mini?: string; num?: number };

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const MEXICO: LT.LatLngBoundsExpression = [[14.5, -117.5], [32.7, -86.7]];

export type Caja = { s: number; w: number; n: number; e: number };

// vista: encuadre inicial (en vez de mostrar todos los puntos). alMover: avisa qué zona se ve después de cada movimiento.
// ruta: los puntos van numerados, en orden, unidos por una línea y sin agruparse.
export default function Mapa({ puntos = [], pin, onPin, alto = 520, ajustar = true, resaltar, enfoque, vista, alMover, ruta = false }: {
  ruta?: boolean; puntos?: Punto[]; pin?: [number, number] | null; onPin?: (lat: number, lng: number) => void; alto?: number | string; ajustar?: boolean; resaltar?: string;
  enfoque?: Set<string>;
  vista?: [[number, number], [number, number]] | null; alMover?: (c: Caja) => void;
}) {
  const mover = useRef(alMover);
  mover.current = alMover;
  const marcas = useRef(new Map<string, LT.Marker>());
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<LT.Map | null>(null);
  const L = useRef<typeof LT | null>(null);
  const capa = useRef<LT.LayerGroup | null>(null);
  const suelta = useRef<LT.LayerGroup | null>(null);
  const marca = useRef<LT.Marker | null>(null);
  const alPin = useRef(onPin);
  alPin.current = onPin;
  const [listo, setListo] = useState(false);
  // Lo que se resalta, a la mano de Leaflet (los grupos se pintan solos al hacer zoom y deben saber qué atenuar).
  const foco = useRef({ resaltar, enfoque });
  foco.current = { resaltar, enfoque };
  const aplicar = useRef(() => {});

  useEffect(() => {
    let vivo = true;
    import("leaflet").then(async (mod) => {
      const l = (mod as unknown as { default?: typeof LT }).default ?? (mod as typeof LT);
      // El plugin de grupos busca Leaflet en window.
      (window as unknown as { L: typeof LT }).L = l;
      await import("leaflet.markercluster");
      if (!vivo || !caja.current || mapa.current) return;
      L.current = l;
      const m = l.map(caja.current, { scrollWheelZoom: false, zoomControl: true }).fitBounds(MEXICO);
      l.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
      m.on("focus", () => m.scrollWheelZoom.enable());
      m.on("moveend", () => { const b = m.getBounds(); mover.current?.({ s: b.getSouth(), w: b.getWest(), n: b.getNorth(), e: b.getEast() }); });
      m.on("click", (e: LT.LeafletMouseEvent) => alPin.current?.(+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)));
      m.on("zoomend moveend", () => requestAnimationFrame(() => aplicar.current()));
      capa.current = l.markerClusterGroup({
        showCoverageOnHover: false, maxClusterRadius: 44, spiderfyOnMaxZoom: true,
        iconCreateFunction: (c) => {
          const n = c.getChildCount();
          const e = foco.current.enfoque;
          const fuera = !!e && !c.getAllChildMarkers().some((mk) => e.has((mk.options as { fxId?: string }).fxId ?? ""));
          return l.divIcon({ className: `fx-cluster ${n > 20 ? "fx-cluster-grande" : ""}${fuera ? " is-fuera" : ""}`, html: `<div>${n}</div>`, iconSize: n > 20 ? [44, 44] : [36, 36] });
        },
      }).addTo(m);
      capa.current.on("animationend spiderfied", () => aplicar.current());
      suelta.current = l.layerGroup().addTo(m);
      mapa.current = m;
      setListo(true);
    });
    return () => { vivo = false; mapa.current?.remove(); mapa.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pintar = () => {
    const l = L.current, m = mapa.current, g = capa.current;
    if (!l || !m || !g) return;
    marcas.current.forEach((mk) => { if (!g.hasLayer(mk)) mk.remove(); }); // el pin «Estás aquí» va fuera del grupo
    g.clearLayers();
    suelta.current?.clearLayers();
    marcas.current.clear();
    if (ruta && puntos.length > 1) l.polyline(puntos.map((p) => [p.lat, p.lng] as [number, number]), { color: "#e8a35c", weight: 3, opacity: .85, dashArray: "6 8" }).addTo(suelta.current!);
    for (const p of puntos) {
      const icono = p.num
        ? l.divIcon({ className: "fx-pin fx-pin-num", html: `<span>${p.num}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] })
        : l.divIcon({ className: `fx-pin fx-pin-${p.tipo}`, html: "<span></span>", iconSize: [18, 18], iconAnchor: [9, 9] });
      const mk = l.marker([p.lat, p.lng], { icon: icono, title: p.titulo, zIndexOffset: p.tipo === "yo" ? 1000 : 0, fxId: p.id } as LT.MarkerOptions);
      if (p.tipo === "yo") { mk.addTo(m).bindPopup("<b>Estás aquí</b>"); marcas.current.set(p.id, mk); continue; }
      mk.addTo(ruta ? suelta.current! : g).bindPopup(
        `<a class="fx-pop" href="${esc(p.href)}">${p.mini ? `<img src="${esc(p.mini)}" alt="" loading="lazy">` : ""}<b>${esc(p.titulo)}</b>${p.sub ? `<span>${esc(p.sub)}</span>` : ""}<em>${p.tipo === "renta" ? "Espacio en renta" : p.href.startsWith("#") ? "Ver parada" : "Ver spot"} →</em></a>`,
      );
      marcas.current.set(p.id, mk);
    }
    if (vista && !pin) m.fitBounds(vista, { padding: [20, 20], maxZoom: 12 });
    else if (ajustar && puntos.length > 1 && !pin) m.fitBounds(l.latLngBounds(puntos.map((p) => [p.lat, p.lng])), { padding: [30, 30], maxZoom: ruta ? 16 : 13 });
    else if (ajustar && puntos.length === 1 && !pin) m.setView([puntos[0].lat, puntos[0].lng], 12);
  };
  useEffect(pintar, [puntos, listo, vista]); // eslint-disable-line react-hooks/exhaustive-deps
  const repintar = useRef(pintar);
  repintar.current = pintar;

  // La tarjeta que el usuario señala en la lista se resalta en el mapa.
  // enfoque: los de la página que se ve en la lista quedan encendidos y encima; los demás del filtro, atenuados.
  aplicar.current = () => {
    const { resaltar: r, enfoque: e } = foco.current;
    marcas.current.forEach((mk, id) => {
      const fuera = !!e && id !== "yo" && !e.has(id);
      mk.getElement()?.classList.toggle("is-activo", id === r);
      mk.getElement()?.classList.toggle("is-fuera", fuera);
      if (id !== "yo") mk.setZIndexOffset(id === r ? 900 : fuera ? -500 : 0);
    });
  };
  useEffect(() => aplicar.current(), [resaltar, puntos, listo]);
  // Cambió la página: se vuelven a pintar los grupos (encendidos o atenuados según lo que traen) y los pines.
  useEffect(() => {
    (capa.current as (LT.LayerGroup & { refreshClusters?: () => void }) | null)?.refreshClusters?.();
    requestAnimationFrame(() => aplicar.current());
  }, [enfoque, listo]);

  // Si cambia el tamaño de la caja (mapa fijo, vista lista/mapa en el celular), Leaflet recalcula.
  useEffect(() => {
    if (!caja.current || typeof ResizeObserver === "undefined") return;
    let ancho = caja.current.offsetWidth;
    // Si estaba oculto (vista lista en el celular), al aparecer vuelve a encuadrar los puntos.
    const ro = new ResizeObserver(() => { const a = caja.current?.offsetWidth ?? 0; mapa.current?.invalidateSize(); if (!ancho && a) repintar.current(); ancho = a; });
    ro.observe(caja.current);
    return () => ro.disconnect();
  }, []);

  // Pin editable (para proponer o corregir un spot).
  useEffect(() => {
    const l = L.current, m = mapa.current;
    if (!l || !m) return;
    if (!pin) { marca.current?.remove(); marca.current = null; return; }
    if (!marca.current) {
      marca.current = l.marker(pin, { draggable: !!alPin.current, icon: l.divIcon({ className: "fx-pin fx-pin-nuevo", html: "<span></span>", iconSize: [26, 26], iconAnchor: [13, 13] }) }).addTo(m);
      marca.current.on("dragend", () => { const p = marca.current!.getLatLng(); alPin.current?.(+p.lat.toFixed(6), +p.lng.toFixed(6)); });
      m.setView(pin, Math.max(m.getZoom(), 14));
    } else {
      const ant = marca.current.getLatLng();
      marca.current.setLatLng(pin);
      if (m.distance(ant, pin) > 2000) m.setView(pin, Math.max(m.getZoom(), 14));
    }
  }, [pin, listo]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={caja} className="fx-mapa" style={{ height: alto }} />;
}
