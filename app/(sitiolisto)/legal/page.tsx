import type { Metadata } from "next";
import SectorPage from "@/components/sl/SectorPage";

export const metadata: Metadata = { title: { absolute: "Página web para abogados y contadores | Sitio Listo" }, alternates: { canonical: "/legal/" } };

export default function Page() {
  return <SectorPage id="legal" />;
}
