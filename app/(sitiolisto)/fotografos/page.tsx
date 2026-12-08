import type { Metadata } from "next";
import FotografosPage from "@/components/fx/FotografosPage";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = {
  title: { absolute: `${fx.name}: sitio, comunidad y spots para fotógrafos` },
  description: "Portafolio con reservas y pagos, comunidad de fotógrafos, mapa de spots y espacios que se rentan por hora.",
  alternates: { canonical: "/fotografos/" },
};

export default function Page() {
  return <FotografosPage />;
}
