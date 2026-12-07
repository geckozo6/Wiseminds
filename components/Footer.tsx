import Link from "next/link";
import { site, whatsappUrl } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="footer" id="contacto">
      <div className="wrap footer-grid">
        <div>
          <p className="footer-name">{site.name}</p>
          {site.legalName && <p className="muted small">{site.legalName}</p>}
        </div>
        <div>
          <p className="label">Contacto</p>
          <ul className="footer-list">
            <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
            {site.phone && <li>{site.phone}</li>}
            {whatsappUrl && <li><a href={whatsappUrl} target="_blank" rel="noopener">WhatsApp</a></li>}
            {site.profiles.map((p) => (
              <li key={p.url}><a href={p.url} target="_blank" rel="noopener">{p.name}</a></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="wrap footer-base">
        <p className="small muted">© {new Date().getFullYear()} {site.domain}</p>
        <Link href="/aviso-de-privacidad/" className="small">Aviso de privacidad</Link>
      </div>
    </footer>
  );
}
