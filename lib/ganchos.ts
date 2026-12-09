// Lo que cambia en el hero con cada foto: la palabra del título («La luz ya está. Falta ___.») y una liga a lo
// que el sitio resuelve para eso. Cada foto del hero elige su gancho en el backoffice; la lista vive aquí para que
// el texto no se escriba a mano (y no se cuelen frases a medias). Las claves también están en GANCHOS de base.php.
export type Gancho = { palabra: string; liga: string; href: string };

export const ganchos: Record<string, Gancho> = {
  lugar: { palabra: "el lugar", liga: "Spots con fotos reales, su mejor hora de luz y cómo llegar", href: "/fotografos/spots/" },
  ruta: { palabra: "la ruta", liga: "Arma el día: spots cercanos, en orden y con la mejor luz", href: "/fotografos/lugares-para-fotos/" },
  permiso: { palabra: "el permiso", liga: "Qué piden el INAH, los parques y los museos para fotografiar", href: "/fotografos/guias/permisos-para-fotografiar/" },
  pretexto: { palabra: "el pretexto", liga: "Fiestas, lluvias de estrellas y concursos que vienen", href: "/fotografos/calendario-fotografico/" },
  espacio: { palabra: "el espacio", liga: "Depas, azoteas y estudios que se rentan por hora", href: "/fotografos/#locaciones" },
  cliente: { palabra: "el cliente", liga: "Tu página con paquetes, precios y reservas con anticipo", href: "/fotografos/ejemplo/" },
};

export const GANCHO_INICIAL = "lugar";
export const gancho = (k?: string) => ganchos[k ?? ""] ?? ganchos[GANCHO_INICIAL];
