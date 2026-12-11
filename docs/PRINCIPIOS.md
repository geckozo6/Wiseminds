# Principios de Hora Dorada

La base para todo lo que se construya de aquí en adelante. Si una propuesta no pasa este documento, no se publica.
Tiene tres partes: **por qué hacemos las cosas** (filosofía), **cómo se usan** (usabilidad) y **cómo se ven** (estilo).
Al final viene la lista de revisión que se corre antes de cada cambio.

---

## 1. Filosofía: lo que la gente siente vale tanto como lo que la gente obtiene

Tomamos el enfoque de Rory Sutherland: las personas no deciden como hojas de cálculo. Deciden con atajos, con miedo
a equivocarse y con lo que ven hacer a otros. Un producto que sólo es "lógico" pierde contra uno que además se
*siente* bien. Nuestro trabajo es diseñar las dos cosas.

### 1.1 Lo que creemos

1. **El valor percibido es valor real.** Un fotógrafo que ve «3 personas vieron tu foto esta semana» siente que
   su trabajo importa, aunque el número sea chico. Diseñamos para ese sentimiento, no sólo para la función.
2. **Quitar una duda vale más que agregar una función.** La gente abandona por ansiedad, no por falta de opciones.
   «La dirección exacta se comparte al confirmar», «Modo prueba: no se hizo ningún cargo», «Te avisamos por correo»
   son frases que venden más que cualquier botón nuevo.
3. **Lo que cuesta, se cree.** Las señales costosas generan confianza: revisión humana de cada spot, fotos reales,
   rutas curadas, insignias que se ganan. Nunca fingimos actividad, reseñas ni números.
4. **La gente hace lo que ve hacer a otros.** Prueba social honesta y concreta («12 fotógrafos ya subieron spots
   en Querétaro») en el momento de la duda, no en un bloque de testimonios genéricos.
5. **El orden y el encuadre cambian la decisión.** El mismo precio se lee distinto según con qué se compara y en qué
   orden se muestra. Elegimos con cuidado qué va primero, qué es el valor por omisión y cómo se nombra.
6. **Lo contrario de una buena idea también puede ser buena idea.** Antes de copiar lo que hace todo el mundo,
   preguntamos qué pasaría si hiciéramos lo opuesto (p. ej. no pedir registro para ver los spots).
7. **Pruebas chicas y baratas antes que apuestas grandes.** Un cambio de texto o un modo prueba (como el cobro dummy
   de los talleres) nos enseña más que un mes de planeación. Medimos y ajustamos.
8. **No diseñamos para el promedio.** Atendemos a quien sube su primera foto con miedo y a quien ya organiza talleres.
   Los extremos nos dicen qué falta.
9. **La generosidad construye comunidad.** Damos herramientas útiles sin pedir nada (calendario de hora dorada,
   guías, rutas). Eso gana confianza para cuando sí pedimos algo.
10. **Sin trampas.** Nada de urgencias falsas, letras chiquitas ni botones engañosos. La confianza es el producto.

### 1.2 Cómo se nota en los textos

- Español de México, de tú, cálido y directo. Frases cortas. Primero lo que gana la persona, luego cómo.
- Nombramos las cosas como las dice la gente («Talleres», «Spots», «Mi panel»), no como las dice el sistema.
- Cada mensaje de error dice qué pasó y qué hacer («La foto es chica: súbela de al menos 1,000 px de ancho»).
- Cada acción irreversible lo dice antes, con lo que se pierde, y ofrece la alternativa menos drástica.
- Nunca «gratis», «gratuito» ni «sin costo» (lo bloquea `npm run verificar`): hablamos del valor, no del precio.
- Tranquilizar en el punto exacto de la duda: junto al botón de pagar, de publicar, de borrar.

---

## 2. Usabilidad: al estilo de Jobs

La pregunta es siempre: **¿se entiende sin explicación?** Si hay que leer instrucciones, el diseño está mal.

1. **Una acción principal por pantalla.** Un solo botón protagonista; lo demás es secundario o se esconde.
2. **El orden lo pone el sistema, no la persona.** Si algo necesita guardarse antes de encenderse, el botón hace
   las dos cosas («Publicar en portada»), no deja a la persona adivinar el orden.
3. **Valores por omisión que funcionan.** Si casi todos eligen lo mismo, ya viene elegido.
4. **Decir que no.** Cada opción nueva cuesta atención. Si no la usaría la mayoría, no va o va escondida.
5. **Respuesta inmediata.** Todo clic muestra algo en menos de un segundo: estado, vista previa, mensaje.
6. **Lo que se ve es lo que queda.** Vista previa real (la tarjeta, la ficha, la pieza) antes de publicar.
7. **Directo sobre la cosa.** Arrastrar la foto sobre donde va, hacer clic en la foto para encuadrarla, reordenar
   arrastrando. Nada de formularios aparte cuando se puede tocar el objeto.
8. **Los detalles que nadie ve también cuentan.** Celular primero, sin desbordes, estados vacíos con una acción,
   teclado y lector de pantalla funcionando.
9. **Prueba de la abuela.** Alguien que nunca vio el sitio logra la tarea principal en su primer intento.

### 2.1 Obligatorio en cualquier cosa que suba fotos

Arrastrar y soltar (`ZonaArchivos`), encuadre (`Encuadre`) y la foto pintada con ese encuadre (`ImgEncuadre`).
Lo exige `npm run verificar`. Si una foto de verdad se ve completa, el archivo lo dice con `// sin-encuadre: motivo`.

### 2.2 Obligatorio en todo contenido

Botón de compartir con imagen (`Compartir`) en cada ruta, spot, perfil, taller y pieza pública.

---

## 3. Estilo: que todo se vea de la misma familia

| Zona | Tema | Base |
|---|---|---|
| Front de Hora Dorada (`/fotografos`) | Oscuro, cálido, fotográfico | Clases `fx-*`, variables `--fx-*`, títulos en serif (`--fx-display`), acento ámbar (`--sl-accent`, #e9a35a) sobre fondo casi negro |
| Back office (`/admin`) | Claro, de trabajo | Clases `bo-*` sobre `sl-*`, variables `--sl-*`, acento verde azulado |
| Sitio Listo / Wiseminds | Claro, sobrio | Clases `sl-*` y temas por sector |

Reglas:

1. **Sólo componentes y clases existentes.** Antes de crear un botón, tarjeta o modal nuevo se busca el que ya hay
   (`fx-btn`, `sl-btn`, `bo-vt-panel`, `bo-estado`, `fx-exp-card`, `Compartir`, `ZonaArchivos`, `Encuadre`…).
2. **Colores sólo por variable.** Nada de colores escritos a mano en componentes. Lo vigila `npm run verificar`
   (los archivos que dibujan en canvas o SVG están en su lista de excepciones).
3. **Espacios y radios consistentes:** tarjetas con radio 12–18 px, botones redondeados, separaciones de 8/12/16/24 px.
4. **Tipografía:** serif sólo para títulos del front; el resto sans. Nunca más de dos tamaños de título por pantalla.
5. **Estados con color y texto:** verde = publicado/listo, ámbar = en revisión, rojo = error o borrar. Nunca sólo color.
6. **Fotos protagonistas.** En el front la foto manda: grande, bien encuadrada, sin marcos que compitan.

---

## 4. Lista de revisión (antes de cada cambio)

Se contesta en el mensaje del commit o en la revisión. Si alguna es «no», se corrige antes de subir.

**Filosofía**
- [ ] ¿Qué duda o miedo le quita esto a la persona? ¿Dónde se lo decimos?
- [ ] ¿Hay una señal honesta (prueba social, revisión humana, número real) en el momento de decidir?
- [ ] ¿El texto habla de lo que gana la persona, de tú y sin «gratis»?

**Usabilidad**
- [ ] ¿Hay una sola acción principal y se entiende sin instrucciones?
- [ ] ¿El sistema resuelve el orden de los pasos por la persona?
- [ ] ¿Hay vista previa real antes de publicar?
- [ ] ¿Las fotos se arrastran y se encuadran? ¿El contenido se puede compartir con imagen?
- [ ] ¿Funciona en celular (390 px) sin desbordes y con teclado?

**Estilo**
- [ ] ¿Usa componentes y clases existentes y colores por variable?
- [ ] ¿Se ve de la misma familia que la pantalla de al lado? (captura lado a lado)

**Proceso**
- [ ] `npm run build` y `npm run verificar` en 0.
- [ ] Capturas con Playwright (escritorio y celular) mostradas antes de subir a main.
- [ ] Lo de prueba, en una rama aparte.

---

## 5. Qué vigila la máquina y qué no

`npm run verificar` (corre en cada deploy y bloquea la publicación) revisa:
- textos con «gratis», «gratuito» o «sin costo»;
- subir fotos sin arrastrar y soltar o sin encuadre;
- colores escritos a mano en componentes;
- datos contradictorios, ligas rotas y el sitemap.

La filosofía y la usabilidad **no se pueden revisar con un programa**: dependen de la lista de la sección 4,
de las capturas y del criterio de quien revisa. Por eso la lista es obligatoria, no opcional.
