import type { Metadata } from "next";
import Backoffice from "@/components/admin/Backoffice";

export const metadata: Metadata = { title: { absolute: "Backoffice" }, robots: { index: false, follow: false } };

export default function Page() {
  return (
    <div className="sl">
      <main id="contenido" className="sl-wrap bo-main"><Backoffice /></main>
    </div>
  );
}
