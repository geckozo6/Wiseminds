import type { Metadata } from "next";
import SectorPage from "@/components/sl/SectorPage";

export const metadata: Metadata = { title: { absolute: "Página web para profesionales de la salud | Sitio Listo" }, alternates: { canonical: "/consultorio/" } };

export default function Page() {
  return <SectorPage id="consultorio" />;
}
