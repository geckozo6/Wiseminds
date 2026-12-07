import type { Metadata } from "next";
import SectorPage from "@/components/sl/SectorPage";

export const metadata: Metadata = { title: { absolute: "Portafolio web para fotógrafos | Sitio Listo" }, alternates: { canonical: "/fotografos/" } };

export default function Page() {
  return <SectorPage id="fotografos" />;
}
