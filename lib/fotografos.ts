// /fotografos: comunidad de fotógrafos y renta de locaciones por hora.
// Nombre provisional del proyecto (se cambia aquí). Todo lo que está abajo es contenido de EJEMPLO:
// en la página se marca con data-ejemplo para que la verificación no lo tome como precio oficial.

export const fx = {
  name: "Hora Dorada", // Provisional, sin dominio comprado.
  domain: "horadorada.mx", // Provisional.
  anticipo: 50, // % que se paga al reservar una locación (propuesta).
};

export type Perfil = { slug: string; name: string; specialty: string; city: string; img: string; alt: string; desde: number };
export type Locacion = {
  slug: string;
  name: string;
  zona: string;
  img: string;
  alt: string;
  precioHora: number;
  minHoras: number;
  maxHoras: number;
  capacidad: number;
  horarios: { dias: string; horas: string }[];
  inicio: string[]; // Horas de inicio disponibles para reservar
  etiquetas: string[];
  reglas: string[];
  incluye: string[];
  descripcion: string;
};

const img = (f: string) => `/img/fotografos/${f}.webp`;

export const perfiles: Perfil[] = [
  { slug: "mariana-soto", name: "Mariana Soto", specialty: "Paisaje y viaje", city: "Querétaro", img: img("iglesia"), alt: "Iglesia negra en un campo nevado", desde: 2800 },
  { slug: "diego-arce", name: "Diego Arce", specialty: "Calle y murales", city: "Ciudad de México", img: img("mural-2"), alt: "Mural de colores con un rostro y un sol", desde: 1900 },
  { slug: "lucia-ibarra", name: "Lucía Ibarra", specialty: "Dron y arquitectura", city: "Ciudad de México", img: img("cdmx-noche"), alt: "Vista aérea nocturna de un parque iluminado", desde: 3500 },
  { slug: "tomas-rivera", name: "Tomás Rivera", specialty: "Naturaleza", city: "Guadalajara", img: img("playa"), alt: "Acantilado y mar en una playa de arena negra", desde: 2400 },
];

export const locaciones: Locacion[] = [
  {
    slug: "terraza-pena-de-bernal",
    name: "Terraza con vista a la Peña",
    zona: "Bernal, Querétaro",
    img: img("loc-terraza"),
    alt: "Terraza con mesas y sombrillas sobre los techos de un pueblo",
    precioHora: 900,
    minHoras: 2,
    maxHoras: 4,
    capacidad: 8,
    horarios: [
      { dias: "Lunes a viernes", horas: "7:00 a 10:00 y 17:00 a 20:00" },
      { dias: "Sábado y domingo", horas: "7:00 a 9:00" },
    ],
    inicio: ["7:00", "8:00", "17:00", "18:00"],
    etiquetas: ["Hora dorada", "Vista panorámica", "Exterior"],
    reglas: [
      "Máximo 8 personas, contando al equipo",
      "Sin confeti, humo ni pirotecnia",
      "Dron solo con aviso al reservar",
      "Se deja el mobiliario como se encontró",
    ],
    incluye: ["Acceso por escalera interior", "Baño", "Contacto eléctrico", "Mesas y sombrillas"],
    descripcion: "Azotea frente a la parroquia, con la Peña de Bernal al fondo. La mejor luz es al amanecer y en la última hora de la tarde.",
  },
  {
    slug: "escalera-de-concreto",
    name: "Escalera de concreto y ladrillo",
    zona: "Coyoacán, Ciudad de México",
    img: img("loc-loft"),
    alt: "Escalera de concreto aparente junto a un muro de ladrillo",
    precioHora: 600,
    minHoras: 1,
    maxHoras: 6,
    capacidad: 6,
    horarios: [{ dias: "Martes a domingo", horas: "9:00 a 18:00" }],
    inicio: ["9:00", "11:00", "13:00", "15:00"],
    etiquetas: ["Arquitectura", "Luz suave", "Interior"],
    reglas: ["Máximo 6 personas", "Sin tripié sobre el ladrillo antiguo", "Música a volumen bajo"],
    incluye: ["Acceso con estacionamiento", "Baño", "Contacto eléctrico"],
    descripcion: "Patio de concreto aparente con escalera escultórica y muro de ladrillo. Luz cenital pareja casi todo el día.",
  },
  {
    slug: "azotea-chapultepec",
    name: "Azotea con vista a Chapultepec",
    zona: "Polanco, Ciudad de México",
    img: img("loc-skyline"),
    alt: "Vista al atardecer del bosque, la rueda de la fortuna y los edificios de la ciudad",
    precioHora: 1200,
    minHoras: 2,
    maxHoras: 3,
    capacidad: 10,
    horarios: [{ dias: "Todos los días", horas: "17:00 a 21:00" }],
    inicio: ["17:00", "18:00"],
    etiquetas: ["Skyline", "Atardecer", "Exterior"],
    reglas: ["Máximo 10 personas", "Reserva con al menos 48 horas", "Sin dron (zona restringida)"],
    incluye: ["Elevador", "Baño", "Área para cambio de ropa"],
    descripcion: "Azotea de edificio con vista al bosque y al skyline. Ideal para retrato al atardecer y tomas nocturnas.",
  },
  {
    slug: "patio-de-murales",
    name: "Patio de murales",
    zona: "Centro, Ciudad de México",
    img: img("mural-1"),
    alt: "Mural en rojo, amarillo y verde con bocinas pintadas",
    precioHora: 450,
    minHoras: 1,
    maxHoras: 4,
    capacidad: 12,
    horarios: [{ dias: "Lunes a sábado", horas: "10:00 a 19:00" }],
    inicio: ["10:00", "12:00", "14:00", "16:00"],
    etiquetas: ["Color", "Urbano", "Exterior"],
    reglas: ["Máximo 12 personas", "Se da crédito a los muralistas al publicar", "Sin pintar ni pegar sobre los muros"],
    incluye: ["Acceso a nivel de calle", "Baño"],
    descripcion: "Patio interior con murales de gran formato. Colores intensos y sombra natural a mediodía.",
  },
];

export const locacion = (slug: string) => locaciones.find((l) => l.slug === slug);
