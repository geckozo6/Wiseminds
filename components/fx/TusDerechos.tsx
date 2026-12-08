import Link from "next/link";

// Lo que prometemos a quien sube fotos. Un solo lugar para cambiarlo.
export const PROMESA = "Tus fotos siguen siendo tuyas. Solo nos das permiso de mostrarlas en Hora Dorada con tu crédito; no las vendemos ni se las cedemos a nadie, y las borras cuando quieras.";

export default function TusDerechos({ firma = true }: { firma?: boolean }) {
  return (
    <p className="fx-derechos">
      <b>©</b> {PROMESA}{firma && <> Si quieres, ponemos tu firma sobre ellas: actívala en <Link href="/fotografos/cuenta/">tu perfil</Link>.</>}
    </p>
  );
}
