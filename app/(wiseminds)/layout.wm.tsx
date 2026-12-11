import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import { baseSchema } from "@/lib/schema";

// Sitio de Wiseminds (consultoría). Sitio Listo tiene su propio layout en app/sitiolisto/.
export default function WisemindsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={baseSchema} />
      <Nav />
      <main id="contenido">{children}</main>
      <Footer />
    </>
  );
}
