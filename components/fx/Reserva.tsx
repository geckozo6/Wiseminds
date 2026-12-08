"use client";

import { useState } from "react";
import { fx, type Locacion } from "@/lib/fotografos";
import { money } from "@/lib/site";

// Tarjeta de reserva de una locación: calcula total y anticipo. Prototipo, no cobra.
export default function Reserva({ l }: { l: Locacion }) {
  const [fecha, setFecha] = useState("");
  const [inicio, setInicio] = useState(l.inicio[0]);
  const [horas, setHoras] = useState(l.minHoras);
  const [listo, setListo] = useState(false);
  const total = l.precioHora * horas;
  const anticipo = Math.round((total * fx.anticipo) / 100);
  const opciones = Array.from({ length: l.maxHoras - l.minHoras + 1 }, (_, i) => l.minHoras + i);

  return (
    <form className="fx-book" onSubmit={(e) => { e.preventDefault(); setListo(true); }}>
      <p className="fx-book-price"><b data-ejemplo="">{money(l.precioHora)}</b> <span>/ hora</span></p>
      <label>Fecha<input type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
      <div className="fx-book-row">
        <label>Inicio<select value={inicio} onChange={(e) => setInicio(e.target.value)}>{l.inicio.map((h) => <option key={h}>{h}</option>)}</select></label>
        <label>Horas<select value={horas} onChange={(e) => setHoras(Number(e.target.value))}>{opciones.map((h) => <option key={h} value={h}>{h}</option>)}</select></label>
      </div>
      <dl className="fx-book-sum">
        <div><dt>{horas} h × <span data-ejemplo="">{money(l.precioHora)}</span></dt><dd data-ejemplo="">{money(total)}</dd></div>
        <div className="is-strong"><dt>Anticipo para apartar ({fx.anticipo} %)</dt><dd data-ejemplo="">{money(anticipo)}</dd></div>
        <div><dt>Resto, el día de la sesión</dt><dd data-ejemplo="">{money(total - anticipo)}</dd></div>
      </dl>
      <button type="submit" className="fx-btn fx-btn-accent">Reservar y pagar anticipo</button>
      {listo ? (
        <p className="fx-book-note" role="status">Prototipo: aquí se pagaría el anticipo en línea. Todavía no se hacen reservas reales.</p>
      ) : (
        <p className="fx-book-note">Pago en línea con tarjeta. La dirección exacta llega al confirmar.</p>
      )}
    </form>
  );
}
