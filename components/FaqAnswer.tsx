import Link from "next/link";
import type { Parte } from "@/lib/faqs";

export default function FaqAnswer({ a }: { a: Parte[] }) {
  return (
    <p>
      {a.map((p, i) =>
        typeof p === "string" ? (
          p
        ) : p.href.startsWith("/") ? (
          <Link key={i} href={p.href}>{p.text}</Link>
        ) : (
          <a key={i} href={p.href} target="_blank" rel="noopener">{p.text}</a>
        )
      )}
    </p>
  );
}
