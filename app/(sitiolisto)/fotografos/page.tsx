import type { Metadata } from "next";
import FotografosPage from "@/components/fx/FotografosPage";
import { fx } from "@/lib/fotografos";

export const metadata: Metadata = {
  title: { absolute: `${fx.name}: sitio, comunidad y locaciones para fotógrafos` },
  description: "Portafolio con reservas y pagos, comunidad de fotógrafos y locaciones que se rentan por hora.",
  alternates: { canonical: "/fotografos/" },
};

export default function Page() {
  return <FotografosPage />;
}
