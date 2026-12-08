"use client";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "./mapa.css";
import { useEffect, useRef, useState } from "react";
import type * as LT from "leaflet";

// Mapa con OpenStreetMap (sin llave ni cobro). Leaflet se carga solo en el navegador.
export type Punto = { id: string; lat: number; lng: number; tipo: "libre" | "renta"; titulo: string; sub?: string; href: string; mini?: string };

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const MEXICO: LT.LatLngBoundsExpression = [[14.5, -117.5], [32.7, -86.7]];

export default function Mapa({ puntos = [], pin, onPin, alto = 520, ajustar = true }: {
  puntos?: Punto[]; pin?: [number, number] | null; onPin?: (lat: number, lng: number) => void; alto?: number | string; ajustar?: boolean;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<LT.Map | null>(null);
  const L = useRef<typeof LT | null>(null);
  const capa = useRef<LT.LayerGroup | null>(null);
  const marca = useRef<LT.Marker | null>(null);
  const alPin = useRef(onPin);
  alPin.current = onPin;
  const [listo, setListo] = useState(false);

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
      m.on("click", (e: LT.LeafletMouseEvent) => alPin.current?.(+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)));
      capa.current = l.markerClusterGroup({
        showCoverageOnHover: false, maxClusterRadius: 44, spiderfyOnMaxZoom: true,
        iconCreateFunction: (c) => { const n = c.getChildCount(); return l.divIcon({ className: `fx-cluster ${n > 20 ? "fx-cluster-grande" : ""}`, html: `<div>${n}</div>`, iconSize: n > 20 ? [44, 44] : [36, 36] }); },
      }).addTo(m);
      mapa.current = m;
      setListo(true);
    });
    return () => { vivo = false; mapa.current?.remove(); mapa.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pintar = () => {
    const l = L.current, m = mapa.current, g = capa.current;
    if (!l || !m || !g) return;
    g.clearLayers();
    for (const p of puntos) {
      const icono = l.divIcon({ className: `fx-pin fx-pin-${p.tipo}`, html: "<span></span>", iconSize: [18, 18], iconAnchor: [9, 9] });
      l.marker([p.lat, p.lng], { icon: icono, title: p.titulo }).addTo(g).bindPopup(
        `<a class="fx-pop" href="${esc(p.href)}">${p.mini ? `<img src="${esc(p.mini)}" alt="" loading="lazy">` : ""}<b>${esc(p.titulo)}</b>${p.sub ? `<span>${esc(p.sub)}</span>` : ""}<em>${p.tipo === "renta" ? "Espacio en renta" : "Ver spot"} →</em></a>`,
      );
    }
    if (ajustar && puntos.length > 1 && !pin) m.fitBounds(l.latLngBounds(puntos.map((p) => [p.lat, p.lng])), { padding: [30, 30], maxZoom: 13 });
    else if (ajustar && puntos.length === 1 && !pin) m.setView([puntos[0].lat, puntos[0].lng], 14);
  };
  useEffect(pintar, [puntos, listo]); // eslint-disable-line react-hooks/exhaustive-deps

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
