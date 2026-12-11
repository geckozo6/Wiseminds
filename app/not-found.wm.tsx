import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section page">
      <div className="wrap narrow">
        <h1 className="h2">Esta página no existe</h1>
        <p><Link href="/">Volver al inicio</Link></p>
      </div>
    </section>
  );
}
