"use client";

import { useState } from "react";
import { fx, type Locacion } from "@/lib/fotografos";
import { money } from "@/lib/site";
import Solicitud, { hoy } from "@/components/fx/Solicitud";

// Tarjeta de reserva de una locación: calcula total y anticipo y manda la solicitud (no cobra todavía).
export default function Reserva({ l }: { l: Locacion }) {
  const [fecha, setFecha] = useState("");
  const [inicio, setInicio] = useState(l.inicio[0]);
  const [horas, setHoras] = useState(l.minHoras);
  const [personas, setPersonas] = useState(2);
  const [paso, setPaso] = useState(1);
  const total = l.precioHora * horas;
  const anticipo = Math.round((total * fx.anticipo) / 100);
  const opciones = Array.from({ length: l.maxHoras - l.minHoras + 1 }, (_, i) => l.minHoras + i);

  return (
    <form className="fx-book" onSubmit={(e) => { e.preventDefault(); if (fecha) setPaso(2); }}>
      <p className="fx-book-price"><b data-ejemplo="">{money(l.precioHora)}</b> <span>/ hora</span></p>
      <label>Fecha<input type="date" required min={hoy()} value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
      <div className="fx-book-row">
        <label>Inicio<select value={inicio} onChange={(e) => setInicio(e.target.value)}>{l.inicio.map((h) => <option key={h}>{h}</option>)}</select></label>
        <label>Horas<select value={horas} onChange={(e) => setHoras(Number(e.target.value))}>{opciones.map((h) => <option key={h} value={h}>{h}</option>)}</select></label>
      </div>
      <dl className="fx-book-sum">
        <div><dt>{horas} h × <span data-ejemplo="">{money(l.precioHora)}</span></dt><dd data-ejemplo="">{money(total)}</dd></div>
        <div className="is-strong"><dt>Anticipo para apartar ({fx.anticipo} %)</dt><dd data-ejemplo="">{money(anticipo)}</dd></div>
        <div><dt>Resto, el día de la sesión</dt><dd data-ejemplo="">{money(total - anticipo)}</dd></div>
      </dl>
      <label>Personas, contando al equipo<select value={personas} onChange={(e) => setPersonas(Number(e.target.value))}>{Array.from({ length: l.capacidad }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}</select></label>
      {paso === 1 ? (
        <>
          <button type="submit" className="fx-btn fx-btn-accent">Solicitar reserva</button>
          <p className="fx-book-note">Todavía no se cobra nada: el dueño confirma la disponibilidad y después se paga el anticipo para apartar. La dirección exacta llega al confirmar.</p>
        </>
      ) : (
        <Solicitud
          boton="Enviar solicitud"
          datos={() => (fecha ? { tipo: "locacion", locacion: l.slug, fecha, hora: inicio, horas, personas } : "Elige una fecha.")}
          listo="Todavía no está apartada. Cuando el dueño confirme la disponibilidad te escribimos con el link para pagar el anticipo."
        />
      )}
    </form>
  );
}
