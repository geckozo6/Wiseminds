import type { Metadata } from "next";
import PaginaGuia from "@/components/fx/PaginaGuia";
import { CalculadoraExposicion, ViaLactea } from "@/components/fx/Cielo";
import { fx } from "@/lib/fotografos";
import { ciudades } from "@/lib/horaDorada";

const description = "Cómo y cuándo fotografiar la Vía Láctea en México: las noches buenas para tu ciudad o tu ubicación, hora y dirección del núcleo, ajustes de cámara, calculadora de exposición y lista para antes de salir.";
export const metadata: Metadata = {
  title: { absolute: `Cómo fotografiar la Vía Láctea en México: cuándo, dónde y ajustes | ${fx.name}` }, description,
  alternates: { canonical: "/fotografos/via-lactea/" }, openGraph: { title: "Cómo fotografiar la Vía Láctea en México", description },
};

const pasos = [
  ["Elige la noche", "Usa la tabla: noche sin luna, con el núcleo a buena altura. Ten una noche de respaldo por si se nubla."],
  ["Elige el lugar", "Lejos de ciudades (que el mapa de contaminación lumínica marque Bortle 4 o menos) y, muy importante, sin ciudades hacia el sur: en México el núcleo siempre sale entre el sureste y el suroeste."],
  ["Llega con luz", "Una hora antes del atardecer o al menos antes de la noche cerrada: encuentra tu primer plano, arma el tripié y haz una foto del primer plano en hora azul para mezclarla después."],
  ["Enfoca a mano", "Con live view ampliado al máximo, enfoca una estrella brillante hasta que sea un punto. Fija el anillo con cinta: con el frío o un roce se mueve."],
  ["Dispara y revisa", "Haz una prueba a ISO alto para encuadrar rápido y luego tus tomas buenas. Revisa en la pantalla ampliada que las estrellas sean puntos y no rayitas."],
  ["Toma varias iguales", "De 10 a 20 fotos seguidas con los mismos ajustes: al apilarlas en edición, el ruido baja muchísimo."],
] as const;

const ajustes = [
  ["Modo", "Manual (M) y formato RAW."],
  ["Apertura", "La más abierta de tu lente: f/1.4 a f/2.8. Si tu lente es f/4, sube ISO y exposición al límite de la calculadora."],
  ["Exposición", "La que dé la calculadora de abajo (normalmente de 10 a 20 s con un gran angular)."],
  ["ISO", "De 3200 a 6400 en cámaras recientes. Es mejor exponer bien con ISO alto que subirle luz en edición."],
  ["Balance de blancos", "Fijo entre 3800 y 4200 K. En automático cambia entre tomas y complica apilar."],
  ["Estabilizador", "Apagado en tripié: puede mover la imagen en exposiciones largas."],
  ["Disparo", "Temporizador de 2 a 10 s o disparador remoto, para no mover la cámara al presionar."],
  ["Reducción de ruido de exposición larga", "Apagada si vas a apilar: duplica el tiempo de cada toma."],
] as const;

const antes = [
  ["Nubes", "Revisa el pronóstico por capas (nubes bajas, medias y altas) en Windy o Clear Outside el mismo día. Las nubes altas delgadas también arruinan la noche."],
  ["Permisos y horarios", "Muchas áreas naturales protegidas y zonas arqueológicas cierran de noche. Pregunta antes; en terreno privado o ejidal pide permiso a los dueños."],
  ["Seguridad", "No vayas solo, comparte tu ubicación con alguien y conoce el camino de día. Estaciona sin bloquear el paso."],
  ["Frío y rocío", "Lleva capas: de madrugada baja mucho la temperatura. El rocío empaña el lente: un calentador de lente o un calentador de manos sujeto con liga lo evita."],
  ["Luz roja", "Usa linterna con luz roja: no te quita la visión nocturna ni arruina las fotos de los demás."],
  ["Baterías", "El frío las descarga rápido. Lleva repuesto en una bolsa cerca del cuerpo."],
] as const;

export default function Page() {
  return (
    <PaginaGuia actual="/fotografos/via-lactea/" ruta={[{ href: "/fotografos/guias/", nombre: "Guías" }, { nombre: "Vía Láctea" }]}
      eyebrow="Guía y herramienta · Cielo" titulo={<>Cómo fotografiar <em>la Vía Láctea</em></>}
      lead="Qué noche ir, a qué hora y hacia dónde apuntar, calculado para tu ciudad o para donde estés. Abajo, los ajustes de cámara y lo que hay que revisar antes de salir.">
      <ViaLactea inicial={ciudades[0]} />

      <section className="fx-guia-seccion">
        <h2>Paso a paso</h2>
        <ol className="fx-vl-pasos">
          {pasos.map(([t, d]) => <li key={t}><strong>{t}</strong><p>{d}</p></li>)}
        </ol>
      </section>

      <section className="fx-guia-seccion">
        <h2>Ajustes de cámara</h2>
        <dl className="fx-vl-ajustes">
          {ajustes.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
        </dl>
        <h3>¿Cuántos segundos puedo exponer?</h3>
        <p className="fx-muted">Con más tiempo la Tierra gira y las estrellas se alargan. Depende del lente y del sensor:</p>
        <CalculadoraExposicion />
      </section>

      <section className="fx-guia-seccion fx-vl-dos">
        <div>
          <h2>El primer plano</h2>
          <p>Una foto de Vía Láctea funciona por lo que tiene abajo: un árbol, una iglesia, una formación de roca. Como el núcleo está al sur, busca tu elemento con el sur detrás.</p>
          <p>De noche el primer plano sale negro o con mucho ruido. Tres soluciones: fotografiarlo en hora azul sin mover el tripié y mezclarlo después; iluminarlo con una luz muy tenue y cálida (al mínimo, desde un lado); o hacer una toma larga solo para él, a ISO más bajo.</p>
        </div>
        <div>
          <h2>Con el celular</h2>
          <p>Sí se puede, en tripié y con un lugar muy oscuro. En Pixel, el modo Noche activa solo la astrofotografía al detectar el tripié; en iPhone, el modo Noche llega hasta 30 s si está fijo; en Samsung, usa Expert RAW con el modo de astrofotografía.</p>
          <p>Toca la pantalla para enfocar al infinito, usa el temporizador y no hagas zoom: el lente principal es el más luminoso.</p>
        </div>
      </section>

      <section className="fx-guia-seccion">
        <h2>Antes de salir</h2>
        <dl className="fx-vl-ajustes">
          {antes.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
        </dl>
        <p className="fx-muted">Para encontrar cielo oscuro: <a href="https://www.lightpollutionmap.info/" target="_blank" rel="noopener">lightpollutionmap.info</a> (busca zonas grises, azules o verdes, lejos de las manchas amarillas y rojas).</p>
      </section>

      <section className="fx-guia-seccion">
        <h2>En la edición</h2>
        <p>Apila tus 10 a 20 tomas en Sequator (Windows) o Starry Landscape Stacker (Mac) para bajar el ruido; luego, en Lightroom o tu editor, ajusta balance de blancos, contraste y claridad solo en el cielo. Sin exagerar la saturación: el núcleo real es dorado y café, no morado.</p>
      </section>
    </PaginaGuia>
  );
}
