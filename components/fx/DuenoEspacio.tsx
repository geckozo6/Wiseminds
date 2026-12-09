"use client";
// Bloque para dueños de espacios. La idea: el espacio ya existe y la luz ya llega; lo que falta es que alguien lo use
// en las horas en que está vacío. Se muestra cómo llega una solicitud y una cuenta rápida con sus propios números.
import Link from "next/link";
import { useState } from "react";
import { Ejemplo } from "./Marco";

const mxn = (n: number) => `$${Math.round(n).toLocaleString("es-MX")} MXN`;

export default function DuenoEspacio() {
  const [precio, setPrecio] = useState(600);
  const [sesiones, setSesiones] = useState(4);
  const [horas, setHoras] = useState(2);
  return (
    <div id="renta-tu-espacio" className="fx-dueno2">
      <div className="fx-dueno2-foto">
        <img src="/img/fotografos/loc-terraza.webp" alt="Terraza con vista a la Peña de Bernal" loading="lazy" />
        <div className="fx-dueno2-solicitud" data-ejemplo>
          <p className="fx-dueno2-sol-et"><span aria-hidden="true">●</span> Nueva solicitud <Ejemplo /></p>
          <p className="fx-dueno2-sol-t">Sesión de preboda</p>
          <p className="fx-dueno2-sol-d">Sáb 14 · 17:30 – 19:30 · 3 personas</p>
          <p className="fx-dueno2-sol-d">Anticipo al confirmar: <b>$600 MXN</b></p>
          <div className="fx-dueno2-sol-btns"><span>Confirmar</span><span>No está libre</span></div>
        </div>
      </div>
      <div className="fx-dueno2-txt">
        <p className="fx-eyebrow">¿El espacio es tuyo?</p>
        <h3 className="fx-dueno2-t">Tu azotea ya tiene lo que buscan los fotógrafos: <em>la luz de la tarde.</em></h3>
        <p className="fx-dueno2-lead">La terraza, el estudio o el patio pasan muchas horas vacíos. Publícalos por hora y que esa luz se convierta en sesiones.</p>
        <ul className="fx-dueno2-garantias">
          <li><b>Nadie llega sin tu «sí».</b> Cada solicitud la apruebas tú, con fecha, horario y número de personas.</li>
          <li><b>Tus reglas.</b> Qué horas, cuánta gente y qué se permite: sin fiestas, sin humo, lo que tú pongas.</li>
          <li><b>Apartado con anticipo.</b> Se confirma con anticipo y el resto se liquida el día de la sesión.</li>
        </ul>
        <div className="fx-dueno2-calc" data-ejemplo>
          <p className="fx-dueno2-calc-t">Haz la cuenta con tus números</p>
          <div className="fx-dueno2-calc-in">
            <label>Precio por hora (MXN)<input type="number" min={100} step={50} value={precio} onChange={(e) => setPrecio(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label>Sesiones al mes<select value={sesiones} onChange={(e) => setSesiones(Number(e.target.value))}>{[2, 4, 8, 12].map((n) => <option key={n}>{n}</option>)}</select></label>
            <label>Horas por sesión<select value={horas} onChange={(e) => setHoras(Number(e.target.value))}>{[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select></label>
          </div>
          <p className="fx-dueno2-calc-r" data-ejemplo><b>{mxn(precio * sesiones * horas)}</b> al mes <span className="fx-muted">· cuenta de ejemplo, antes de gastos</span></p>
        </div>
        <p className="fx-actions"><Link href="/fotografos/publicar-locacion/" className="fx-btn fx-btn-accent">Publicar mi espacio</Link></p>
      </div>
    </div>
  );
}
