import Link from "next/link";

export type Miga = { href?: string; nombre: string };

// Dónde estoy y cómo regreso. En el escritorio, la ruta completa; en el móvil, solo "← {padre}",
// pegado bajo el menú para que regresar no dependa de subir hasta arriba.
// El padre es el último paso con liga; si no hay ninguno (sección de primer nivel), no se pinta nada.
export default function Migas({ ruta }: { ruta: Miga[] }) {
  const padre = ruta.map((r) => !!r.href).lastIndexOf(true);
  if (padre < 0) return null;
  return (
    <nav className="fx-crumbs" aria-label="Ruta">
      <ol>
        {ruta.map((r, i) => (
          <li key={i} className={i === padre ? "is-padre" : undefined} aria-current={i === ruta.length - 1 && !r.href ? "page" : undefined}>
            {r.href ? <Link href={r.href}>{r.nombre}</Link> : <span>{r.nombre}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
