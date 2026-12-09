import { clave, rutasCuradas } from "@/lib/rutasCuradas";

// Se genera al compilar: api/rutas.php lo lee para aceptar fotos solo de rutas y paradas que existen.
export const dynamic = "force-static";

export function GET() {
  return Response.json(Object.fromEntries(rutasCuradas.map((r) => [r.slug, r.paradas.map(clave)])));
}
