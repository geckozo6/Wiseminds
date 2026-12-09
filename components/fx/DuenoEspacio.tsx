"use client";
// Bloque para dueños de espacios. La idea: el espacio ya existe y la luz ya llega; lo que falta es que alguien lo use
// en las horas en que está vacío. Se muestra cómo llega una solicitud y una cuenta rápida con sus propios números.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Ejemplo } from "./Marco";

// Quien lee debe reconocer su espacio: se van turnando los tipos que más se rentan para sesiones.
const tipos = ["depa", "azotea", "estudio", "casa", "jardín", "loft", "terraza", "café"];
const mxn = (n: number) => `$${Math.round(n).toLocaleString("es-MX")} MXN`;

export default function DuenoEspacio() {
  const [precio, setPrecio] = useState(600);
  const [sesiones, setSesiones] = useState(4);
  const [horas, setHoras] = useState(2);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setT((x) => (x + 1) % tipos.length), 2200);
    return () => clearInterval(id);
  }, []);
  return (
    <div id="renta-tu-espacio" className="fx-dueno2">
      <div className="fx-dueno2-foto">
        <img src="/img/fotografos/loc-terraza.webp" alt="Terraza con vista a la Peña de Bernal" loading="lazy" />
        <div className="fx-dueno2-solicitud" data-ejemplo>
          <p className="fx-dueno2-sol-et"><span aria-hidden="true">●</span> Nueva solicitud <Ejemplo /></p>
          <p className="fx-dueno2-sol-t">Sesión de moda</p>
          <p className="fx-dueno2-sol-d">Sáb 14 · 17:30 – 19:30 · 3 personas</p>
          <p className="fx-dueno2-sol-d">Anticipo al confirmar: <b>$600 MXN</b></p>
          <div className="fx-dueno2-sol-btns"><span>Confirmar</span><span>No está libre</span></div>
        </div>
      </div>
      <div className="fx-dueno2-txt">
        <p className="fx-eyebrow">¿El espacio es tuyo?</p>
        <h3 className="fx-dueno2-t">Tu <span className="fx-dueno2-rota" key={t}>{tipos[t]}</span> ya tiene lo que buscan los fotógrafos: <em>buena luz.</em></h3>
        <p className="fx-dueno2-lead">Un depa con ventanales para modelos y marcas, una casa con patio para familias, una azotea para el atardecer. Si tiene buena luz y algo de carácter, alguien quiere fotografiar ahí. Publícalo por hora en los ratos en que no lo usas.</p>
        <ul className="fx-dueno2-tipos" aria-label="Espacios que se rentan">
          {["Departamentos", "Azoteas y terrazas", "Estudios", "Casas con patio", "Jardines", "Lofts", "Cafés y restaurantes", "Haciendas"].map((x) => <li key={x}>{x}</li>)}
        </ul>
        <ul className="fx-dueno2-garantias">
          <li><b>Nadie llega sin tu «sí».</b> Cada solicitud la apruebas tú, con fecha, horario y número de personas.</li>
          <li><b>Tus reglas.</b> Qué horas, cuánta gente, qué cuartos sí y cuáles no: sin fiestas, sin humo, lo que tú pongas.</li>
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
