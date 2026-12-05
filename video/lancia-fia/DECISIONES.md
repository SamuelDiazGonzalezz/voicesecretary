# Cómo Lancia engañó a la FIA en el Grupo B: decisiones de producción

Documental de ingeniería de 8:42 en 16:9 para el canal EVO HERITAGE. Usa:
- la locución del cliente (8:37), que empieza leyendo el título;
- 11 de sus 20 imágenes;
- diez tramos de `videolancia.mp4` (Google Drive del cliente): uno al empezar (el 037 Martini saliendo de la línea), ocho repartidos por los capítulos y otro al final (el 037 por un bosque hasta la puesta de sol).

Los mecanismos se dibujan y se animan por código, fotograma a fotograma, con una función `seek(t)`. La música, tranquila, de documental, está sintetizada desde cero. No hay `Math.random` sin semilla: todo lo «aleatorio» (las matrículas, la niebla de agua, las bolsas de aire del compresor) sale de un generador con semilla.

**Entrega**

| Archivo | Qué es |
|---|---|
| `out/lancia-fia.mp4` | Máster: 1920×1080, 30 fps, H.264 High, AAC 320 kbps, −14 LUFS |
| `out/hoja-de-contactos.jpg` | Un fotograma cada 5 s del máster |
| `out/vo-map.json` | Las 112 cláusulas del guion con su inicio y su fin en la toma |
| `out/tmp/l037.js` | El Lancia 037 de perfil y en planta, en milímetros reales; el Beta Montecarlo; los subchasis tubulares; el motor longitudinal; el doble triángulo; el compresor Volumex; los engranajes |
| `out/tmp/scn1.js`, `out/tmp/scn2.js` | Las escenas dibujadas (de la norma de las 200 unidades al cierre) |
| `out/tmp/shots.js` | Los 75 planos y el montaje |
| `src/scenes.js` | Todo lo anterior montado (`./build.sh`) |
| `src/timeline.js`, `src/vo.js` | Tiempos, secciones de la música y mapa de la locución |
| `scripts/clips.json` | Los diez tramos del vídeo |
| `audio/music.mjs` | Arreglo y diseño sonoro; los instrumentos están en `video/musica/synth.mjs` |
| `scripts/mix.mjs` | Mezcla: voz, música (que baja en los tramos de vídeo) y sonido real de los coches |

El vídeo de origen no se sube al repositorio: está en el Drive del cliente y se copia a `assets/clip/lancia.mp4`.

Para reproducirlo todo:
1. `ffmpeg -i vo/take.mp3 -ac 1 -ar 16000 vo/take16.wav`
2. `python3 -I scripts/align.py vo/take16.wav vo/guion.txt out/vo-map.json`
3. `node scripts/vo-js.mjs`
4. `./build.sh`
5. `npm run images`
6. `npm run music`
7. `node scripts/render.mjs`
8. `npm run mix`
9. `npm run contact`

---

## Qué decidí y por qué

### 1. Un 037 que se reconozca, no un coche genérico
Pediste cuidar la forma del coche. No lo dibujé de memoria: calqué el perfil del 037 Stradale rojo de tu foto del hangar sobre una retícula, lo pasé a milímetros con la batalla real (2.440 mm) como escala y corregí la perspectiva de la cámara. Así conserva lo que lo hace inconfundible:
- el morro largo y bajo, con el capó casi recto hasta el parabrisas;
- el parabrisas envolvente muy tumbado, que llega casi al eje delantero (visto de lado se ve como cristal oscuro, igual que en la foto);
- los pilares traseros en «vela» con su cristal negro;
- la cola corta y alta, con el alerón de pato que sube por detrás;
- las aletas traseras anchas y unos pasos de rueda con holgura para el recorrido de la suspensión;
- las llantas de doce agujeros en corona.

La librea Martini (rojo, azul marino y azul claro) la tomé de tus fotos de Sanremo y Acrópolis: bandas a la altura de la cintura que caen hacia el morro, y las mismas bandas en el alerón. No hay ningún logotipo pintado en el coche.

El Beta Montecarlo del truco del chasis también está calcado de tu foto de perfil (batalla de 2.300 mm, morro afilado y arbotantes traseros). Así, cuando se amputan delante y detrás, se ve que es otro coche.

### 2. Una idea por plano, con el mecanismo dibujado
Cada afirmación técnica del guion tiene su dibujo:
- **La norma:** 200 siluetas del 037 que se van llenando mientras el contador sube hasta 200.
- **Audi frente a Lancia:** las dos plantas, con el par fluyendo a las cuatro ruedas (azul) o solo a las traseras (rojo).
- **La apuesta:** una radiografía del 037 con el motor central resaltado, una balanza que se nivela bajo el centro de gravedad y la rueda trasera motriz.
- **El chasis:** el Montecarlo con la célula central resaltada, las líneas de corte, las secciones que se separan y caen, y los dos subchasis tubulares soldados tubo a tubo (cada soldadura brilla y se enfría). Después, el doble triángulo en movimiento con su recorrido y el motor que gira de transversal a longitudinal en planta.
- **La carrocería:** el tejido de Kevlar y el despiece en tres piezas (trasera, central y delantera), que se levantan y descubren el prototipo de debajo.
- **El motor:** la gráfica de presión de soplado (el compresor responde al instante; el turbo llega tarde y el hueco es el *turbo lag*) y la sección del Volumex con sus dos rotores de lóbulos y las bolsas de aire que arrastran.
- **Los números:** el factor 1,4 como un volumen que crece; el lastre que cae sobre la báscula; la cuenta 1.995 cc × 1,4 = 2.793 cc; una regla que se amplía hasta los últimos 7 cc antes del límite de 2.800 cc; el diámetro de cilindro que crece hasta los 2.111 cc, que con el 1,4 se pasa del límite; los pistones forjados con sus tolerancias; las 20 Evoluzione; y las barras de 325 CV frente a 205 CV.
- **El recuento:** las 200 plazas con poco más de la mitad ocupadas; un mapa genérico con la nave 1, el restaurante y la nave 2, los inspectores yendo a comer y el convoy de coches por la carretera secundaria; las matrículas provisionales que cambian; la segunda nave, el sello «HOMOLOGADO» y, al final, la verdad: casi todos son los mismos coches. Por último, el 037 con el bloque vacío y la cota de la altura de suspensión.
- **La zona gris:** el compresor que se calienta, el vano motor sin sitio para un intercooler grande, la curva de presión con detonación, la línea «equipo opcional de serie» en la ficha, la niebla de agua en el colector que enfría las partículas de aire, la presión de soplado y el avance del encendido con el +30 CV, y la caja ZF de dientes rectos que desaparece bajo una carcasa «de calle».
- **El cierre:** el reglamento como un muro de páginas que se convierte en un plano azul en el que se traza el 037.

### 3. El vídeo de Drive, sin marca de agua
`videolancia.mp4` es de 640 × 360 y lleva la marca «19Bozzy92» abajo a la derecha (x 465-610, y 322-340). Solo uso el cuadro por encima de y = 320 (568 × 320, la misma proporción 16:9), así que la marca no aparece nunca. Al ampliarlo aplico un enfoque suave.

El vídeo funde unas tomas con otras. Lo revisé segundo a segundo y elegí tramos sin fundidos ni la tarjeta final de «Related videos». Cuatro planos duraban algo más que su tramo; los ralentizo un poco (al 62-93 %) para que no se congelen.

**Sonido real:** en cada tramo suena el audio del propio vídeo, 4 dB por debajo del nivel de los vídeos anteriores. El arranque del 037 en la salida va otros 5 dB más bajo, porque tapaba la locución. La música baja unos 10 dB y la voz no se toca.

### 4. Identidad
- **Paleta:** el negro mate de los últimos vídeos, papel, y el rojo, naranja y ámbar del logotipo de EVO HERITAGE. El azul solo aparece cuando tiene función (aire, agua, tracción total, el plano azul). Los colores Martini solo están en el coche.
- **Tipografía:** Red Hat Display con tres niveles: etiqueta en mayúsculas espaciadas, titular y apoyo.
- **Rejilla:** margen de 140 px; los titulares van alineados a la izquierda; el título y el cierre, centrados.
- **Entrada:** el logotipo de EVO HERITAGE y debajo el título en dos líneas centradas («Cómo Lancia engañó / a la FIA en el Grupo B»), que aparecen a la vez que la voz lo lee.
- **Cierre:** el logotipo, el botón «Suscríbete» que se pulsa cuando la voz lo dice y la pregunta del guion.

### 5. Música, distinta de las anteriores
La Menor a 84 BPM. El motivo es una «intriga de despacho»: un pizzicato discreto pregunta y el piano contesta, sobre cuerdas graves y un pad cálido. En el recuento de los 200 coches el pizzicato camina con el bajo, como una persecución en voz baja. En 1983 y en el cierre las cuerdas se abren a La mayor. Los sonidos están sincronizados con los dibujos: una soldadura por tubo, el lastre al caer, el sello «HOMOLOGADO», las matrículas, la niebla de agua y el botón del canal.

## Qué descarté
- **Un mapa real de Turín:** sería una interfaz de una marca real. Hice un mapa genérico, con las tres ubicaciones que nombra el guion.
- **La ficha de homologación inventada a pantalla completa:** para el requisito de las 200 unidades uso tu foto de la ficha real. La ficha dibujada solo aparece para subrayar «equipo opcional de serie», y sin rellenar con datos inventados.
- **Una tabla de categorías de peso del Grupo B:** el guion habla de un límite de 2.800 cc y de 960 kilos. Una tabla completa añadiría cifras que el guion no dice, así que me quedo con las del texto.
- **Poner nombre a las caras de las fotos:** no puedo asegurar quién sale en cada foto de pilotos, así que los nombres de Cesare Fiorio y Sergio Limone van sobre la foto de la fábrica, no sobre una cara.
- **Numerar los capítulos:** el briefing no quiere números de escena. Cada capítulo empieza con un rótulo o un tramo de vídeo.
- **Grano de película:** desde el vídeo anterior el fotograma final va sin grano, para que el negro no se llene de bloques al comprimir.
- **Nueve fotos:**
  - el corte del 037 Evo, que repetía el del plano de las entrañas;
  - dos fotos del vano motor y del compresor (los tramos de vídeo del Volumex lo enseñan en movimiento);
  - el chasis trasero y el 037 en asfalto;
  - dos retratos de pilotos y del equipo (no puedo asegurar quién es cada uno);
  - el casco del Montecarlo y su perfil rojo (este último lo usé como referencia para dibujarlo).
- **Cuatro tramos de vídeo** (la noche, el escape, una horquilla y el vano con la manguera): los preparé, pero el montaje no los necesitaba.

## Iteraciones
1. **Material:** descomprimí las 20 fotos, descargué el vídeo de Drive, localicé la marca de agua y revisé el vídeo segundo a segundo en hojas de contactos.
2. **Locución:** guion en cláusulas (112) y alineación con la toma (sílabas detectadas / guion = 0,96). Añadí la lectura de las cifras (1.995, 2.793, 2.800, 1,4…).
3. **El coche:**
   - Primera versión del perfil calcado.
   - En la revisión vi que la ventanilla llegaba demasiado adelante y que faltaba el parabrisas envolvente visto de lado. Los corregí, y las bandas del alerón pasaron a seguir su borde.
   - Calqué también el Montecarlo, con llantas de radios en vez de las de agujeros del 037.
4. **Planos:** escribí los 75 planos y comprobé la línea de tiempo entera sin errores.
5. **Primera revisión (150 fotogramas, dos por plano), con unos veinte arreglos:**
   - las rejillas de 200 coches tapaban el contador (pasaron a ocupar todo el ancho debajo);
   - las plantas se salían por la derecha;
   - el logotipo de entrada era pequeño;
   - faltaba un velo bajo los titulares sobre fotos;
   - los miles no tenían punto en 1.995 y 2.111;
   - el rótulo del límite pisaba la escala;
   - el título del almuerzo pisaba el mapa;
   - en las naves de 100 coches no cabían todos;
   - un plano de la radiografía cortaba el morro;
   - los rótulos del despiece estaban mal colocados;
   - la foto del Quattro tenía el título encima del coche.
6. **Segunda revisión** de los planos corregidos.
7. **Duración de los tramos:** al revisar las cuentas vi que cuatro tramos se quedaban cortos y los ralenticé.
8. **Música, render, mezcla y hoja de contactos final.**
9. **Revisión del máster:** en las páginas pequeñas del «muro» del reglamento la cabecera se montaba sobre «GRUPO B». Quité la segunda etiqueta, renderizé de nuevo solo ese tramo (`scripts/splice.sh`) y volví a mezclar.
10. **Tras tu revisión:** bajé el sonido de los tramos de vídeo para que se oiga mejor al narrador (todos 4 dB, y el arranque de la salida 9 dB en total). Solo se rehízo la mezcla de audio: la imagen del máster se copia sin volver a codificarla (`AUDIO_ONLY=1 node scripts/mix.mjs`).

## Tiempo total
Alrededor de 1 h 50 min desde el encargo:
- 15 min de material, marca de agua y alineación;
- 30 min del 037, el Montecarlo, los componentes y los 75 planos;
- 15 min de revisión y correcciones (dos pasadas de fotogramas sueltos);
- 5 min de música;
- 45 min de render y mezcla, más un último arreglo: en la hoja de contactos vi que en las páginas pequeñas del «muro» la cabecera se montaba sobre «GRUPO B», y volví a renderizar solo ese tramo de 6 s.

## Material de terceros
- **Fotografías:** las proporcionó el cliente (`imagenesvideolancia.zip`).
- **Vídeo de tramos:** el cliente lo dejó en su Google Drive (`videolancia.mp4`). Su marca de agua queda fuera del encuadre.
- **Logotipo:** EVO HERITAGE, del cliente.
- **Locución:** la generó el cliente (ElevenLabs).
- **Fuente:** Red Hat Display, de Red Hat (SIL Open Font License).
