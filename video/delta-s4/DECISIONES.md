# El motor más loco del Grupo B: así funcionaba el twincharger del Lancia Delta S4

Documental 16:9, 1920 × 1080 a 30 fps, 9:52. Todo es código: three.js (WebGL) para el 3D, Canvas 2D para la composición y síntesis propia para la música. No hay modelos de generación de imagen, vídeo ni audio.

## Aviso importante: el orden de los compresores

El esquema de fábrica que venía en el ZIP enseña este recorrido en el coche real:

**filtro → turbo KKK → 1.er intercooler → Volumex → 2.º intercooler → motor**

La locución dice lo contrario: que el aire va «primero hacia el compresor volumétrico» y que «justo detrás» está el turbo. El audio es del cliente y no se puede cambiar, así que **el vídeo sigue el orden que cuenta la voz**: una imagen que la contradijera parecería un error. Los componentes sí son los reales. Para corregir el orden habría que regrabar los párrafos «El aire entra por el filtro…» y «Justo detrás del compresor volumétrico…»; el modelo 3D se puede reordenar.

También había un tema sobrante en el encargo («El secreto hidráulico… Citroën Xsara WRC»). Era un error, confirmado por el cliente: el vídeo trata solo del Delta S4.

## Qué se decidió y por qué

- **3D de verdad.** Los vídeos anteriores fingían la profundidad con planos 2D. Aquí cada pieza es un modelo con luz de estudio, sombras, oclusión ambiental, desenfoque óptico y metal con grano de fundición.
- **El coche sale del plano de cuatro vistas del cliente**, a escala (batalla de 2440 mm). Lleva los arcos ensanchados, las tomas del montante trasero, el alerón, las llantas blancas y la librea Martini.
- **Los componentes se cotejaron con las fotos del vano:**
  - tapas de levas con «ABARTH» fundido, una al derecho y otra al revés, y capuchones naranjas;
  - dos intercoolers de aletas en la zaga, con bocas hacia abajo y manguitos azules con doble abrazadera;
  - filtro de bote negro, wastegate con su cápsula y silencioso transversal.
- **La mecánica se mueve como debe** y se comprueba con `node scripts/check-mech.mjs`:
  - orden de encendido 1-3-4-2, con cada pistón en su punto muerto superior;
  - 16 válvulas que siguen la misma ley que dibuja la leva, sin tocar el pistón;
  - rotores Roots de perfil cicloidal que engranan sin interferir;
  - la correa impone el giro del rotor (1,39 vueltas por vuelta de cigüeñal), que se detiene al soltar el embrague;
  - los dos rodetes del turbo comparten eje y sentido.
- **El aire se lee por color:** azul claro (ambiente), amarillo (tras el Volumex), naranja (tras el turbo), azul (tras el intercooler) y rojo (escape).
- **Gráficas sin cifras inventadas.** La presión, la temperatura y la potencia absorbida son cualitativas. La única cifra técnica es la del guion: 1.759 cm³.
- **Cinco pausas con el coche solo**, sin voz ni música: tras el título, antes del motor, antes de los pilotos, antes del tramo y antes del cierre.
- **Marca de agua.** El vídeo solo la lleva en el último plano (desde 3:15), que no se usa.
- **Córcega** va en negro, con los dos nombres y una nota de piano.
- **Música** nueva, en Mi menor: una voz grave (Volumex) y otra aguda que llega tarde y toma el relevo (turbo).

## Qué se simplificó

- Las piezas están separadas para que se entiendan; en el coche van mucho más apretadas.
- Los dos intercoolers van seguidos tras el turbo, porque la voz habla de una sola refrigeración antes de los cilindros. En el coche real hay uno después de cada compresor.
- Los rotores del Volumex se han dibujado con dos lóbulos. Las fotos no enseñan el interior, así que este detalle no está confirmado.
- En la salida de curva, el rival es una silueta gris neutra: el guion no nombra ningún modelo.

## Qué se descartó

- Un perfil 2D del coche, calcado del vídeo: el plano permitía hacerlo en 3D.
- Un filtro cónico rojo: el S4 lleva un bote negro.
- Seccionar el Volumex por delante: la polea tapaba los rotores.
- Ralentizar los clips: el sonido del motor sale grave y raro.
- Rotular la foto en blanco y negro con un nombre: no consta quién es.

## Iteraciones

1. Primer modelo 3D: funcionaba, pero parecía de plástico.
2. Motor de render nuevo: luz de estudio, sombras, oclusión, desenfoque y tornillería.
3. Corrección de dos errores mecánicos: rotores desfasados y válvulas que no seguían a la leva.
4. Coche 3D a partir del plano del cliente.
5. Cotejo con las fotos: filtro, intercoolers, colector, silencioso y capuchones.
6. Revisión plano a plano: títulos sobre el metal, rótulos cortados, la pieza resaltada que no era la que decía la voz y el plano de los intercoolers.
7. Fotos de Alén y Toivonen enviadas por el cliente.
8. Repaso del render completo: espaciado de letras en los títulos («Toivonen» salía con la «o» y la «i» pegadas), cuatro títulos o rótulos que pisaban el motor o el coche, foto del duelo final demasiado oscura.
9. Color: dos planos del vídeo traían el cielo verdoso y se han neutralizado; la exportación convierte bien la matriz de color para que los rojos Martini no viren a naranja.
10. Sonido: las pausas con el coche solo se bajaron para que no salten sobre la voz.

## Tráiler vertical de 20 s (`trailer/`)

- **Qué es:** 1080×1920, 16,1 s de renders 3D del documental y 3,9 s con la imagen del cliente a pantalla completa.
- **Por qué se vuelve a renderizar en vertical** en vez de recortar el vídeo horizontal: el recorte dejaba el motor cortado, perdía dos tercios de la imagen y arrastraba los rótulos. Son los mismos modelos 3D con cámaras nuevas.
- **Guion:** cuatro frases de la locución original (el motor más loco, la contradicción física, la solución de Turín y «disparado desde un cañón»). La última cae sobre el coche que se echa encima de la cámara.
- **Planos:** motor abierto, coche encendiendo faros, carrocería transparente, Volumex, turbo KKK, circuito completo, escape sobre la turbina y salida del coche.
- **Sonido:** motor y pasada reales del S4, con el pico de la pasada en el corte a la imagen final. Música nueva con el motivo del documental.
- **Se descartó:** usar los clips de película (el cliente pidió renders 3D) y partir en dos los subtítulos «Grupo B» y «Delta S4».
- **Se corrigió:** el coche salía cortado, los faros parecían apagados, la sombra partía el parabrisas al moverse el coche (ahora se mueve la cámara) y la mezcla iba 0,27 s adelantada.
- **Cómo se rehace:** `trailer/render.sh`.

## Reels verticales (`reels/`)

- Siete reels de 1:20 a 1:29, uno por bloque del documental, con el formato del canal y la imagen del cliente al final. Ninguno pasa de 90 s, el límite de los Reels de Facebook.
- **Subtítulos:** se reparten sobre el tiempo hablado real, medido en la onda, y las comas se anclan a los silencios. «La fía» del guion se escribe «la FIA».
- **Fondo:** más desenfocado que en los reels anteriores, porque se adivinaban letras de los rótulos.
- **Se dejaron fuera** la frase de enlace «Biasion y Alén coincidían en algo…», las palabras «A su vez» y la despedida, para que cada reel arranque con fuerza.
- **Programación:** desde el 23 de diciembre de 2026 a las 9:00 de Madrid, uno cada 4 horas, en YouTube, Facebook y TikTok (`reels/scheduled.json`).

## Cómo se rehace

```
npm install
bash scripts/prepare-images.sh     # necesita assets/clip/lancia.mp4 (no está en git)
bash build.sh
node audio/music.mjs
bash scripts/chunks.sh             # render por tramos de 20 s, reanudable
node scripts/mix.mjs && node scripts/contact-sheet.mjs
bash scripts/alta.sh               # máxima calidad: out/delta-s4-alta.mp4 (no va a git por tamaño)
bash scripts/ligera.sh             # versión ligera: out/delta-s4.mp4 (menos de 100 MB)
```

Todo depende de `seek(t)`: el mismo instante da siempre el mismo fotograma.

## Tiempo total

Unas 5 h 45 min, de las 14:12 a las 19:58 (22 de diciembre de 2026). La mayor parte es render 3D fotograma a fotograma sin tarjeta gráfica: un tramo de 20 s con el motor completo tarda entre 10 y 18 minutos.
