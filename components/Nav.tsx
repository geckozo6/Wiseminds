import Link from "next/link";

const links = [
  { href: "/#salud", label: "Salud" },
  { href: "/#servicios", label: "Servicios" },
  { href: "/directorio/", label: "Directorio" },
  { href: "/preguntas-frecuentes/", label: "Preguntas" },
];

export default function Nav() {
  return (
    <header className="nav">
      <div className="nav-bar">
        <Link href="/" className="nav-brand">
          <span className="nav-mark" aria-hidden="true" />
          Wiseminds
        </Link>
        <nav aria-label="Principal" className="nav-links">
          {links.map((l) => (
            <a key={l.href} href={l.href}>{l.label}</a>
          ))}
        </nav>
        <a href="/#contacto" className="btn btn-primary">Contacto</a>
      </div>
    </header>
  );
}
