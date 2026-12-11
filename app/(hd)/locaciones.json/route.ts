import { locaciones } from "@/lib/fotografos";

// Se genera al compilar: el servidor (api/reserva.php) lo lee para validar reservas con los mismos datos de la página.
export const dynamic = "force-static";

export function GET() {
  return Response.json(locaciones.map(({ slug, name, precioHora, minHoras, maxHoras, capacidad, inicio }) => ({ slug, name, precioHora, minHoras, maxHoras, capacidad, inicio })));
}
