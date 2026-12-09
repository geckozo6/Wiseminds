import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HoraDoradaPagina from "@/components/fx/HoraDoradaPagina";
import { fx } from "@/lib/fotografos";
import { ciudades, ciudadPorSlug } from "@/lib/horaDorada";

// Una página por ciudad (búsquedas tipo «hora dorada hoy Guadalajara»). Las horas se calculan en el navegador.
export const dynamicParams = false;
export function generateStaticParams() { return ciudades.map((c) => ({ ciudad: c.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ ciudad: string }> }): Promise<Metadata> {
  const c = ciudadPorSlug((await params).ciudad);
  if (!c) return {};
  const description = `¿A qué hora es la hora dorada hoy en ${c.nombre}? Hora dorada y hora azul por la mañana y por la tarde, los próximos 7 días y spots cerca para fotografiar.`;
  return {
    title: { absolute: `Hora dorada hoy en ${c.nombre} | ${fx.name}` }, description,
    alternates: { canonical: `/fotografos/hora-dorada/${c.slug}/` }, openGraph: { title: `Hora dorada hoy en ${c.nombre}`, description },
  };
}

export default async function Page({ params }: { params: Promise<{ ciudad: string }> }) {
  const c = ciudadPorSlug((await params).ciudad);
  if (!c) notFound();
  return <HoraDoradaPagina ciudad={c} />;
}
