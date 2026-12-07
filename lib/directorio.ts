// Directorio de sitios hechos con Wiseminds. Solo clientes que aceptaron aparecer.
export type Ficha = {
  slug: string;
  name: string;
  specialty: string;
  city: string;
  modality: string;
  url: string;
  googleBusiness?: string;
};

export const directorio: Ficha[] = [
  {
    slug: "valeria-campos",
    name: "Valeria Campos",
    specialty: "Psicoterapia psicoanalítica para adultos",
    city: "Ciudad de México",
    modality: "En línea y presencial",
    url: "https://enterapiaconval.com",
    googleBusiness: "https://maps.app.goo.gl/gAJDKzDcn6e2vUmU7",
  },
];
