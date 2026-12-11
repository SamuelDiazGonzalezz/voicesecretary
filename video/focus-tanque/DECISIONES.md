# El tanque secreto que Ford escondió en el Focus RS: decisiones de producción

Este documental de ingeniería dura 4:25, está en 16:9 y es para el canal EVO HERITAGE. Trata del depósito de aire a presión del Ford Focus RS WRC 03 (2003): 45 litros de titanio en el paragolpes trasero, unidos a la admisión por unos 4 m de tubo de 30 mm y una válvula. Usa:
- la locución del cliente (4:20), que empieza leyendo el título;
- 5 de sus 24 imágenes;
- cinco tramos de `videofordfocursrs.mp4`, del Google Drive del cliente: uno al empezar (la llegada del Focus), tres repartidos por los capítulos y otro al final (de noche, alejándose).

Todo lo demás se dibuja y se anima por código, fotograma a fotograma, con una función `seek(t)`: el coche, el sistema del depósito, el circuito del turbo y los gráficos. La música, tranquila, de documental, está sintetizada desde cero. No hay `Math.random` sin semilla. Lo único «aleatorio» son las moléculas de aire dentro del depósito, y salen de un generador con semilla, así que es determinista.

**Entrega**

| Archivo | Qué es |
|---|---|
| `out/focus-tanque.mp4` | Máster: 4:25, 1920×1080, 30 fps, H.264, AAC, −14 LUFS, 42 MB |
| `out/hoja-de-contactos.jpg` | Un fotograma cada 5 s del máster |
| `out/vo-map.json` | Las 67 cláusulas del guion con su inicio y su fin en la toma |
| `out/tmp/foc.js` | El Focus RS WRC 03 de perfil, calcado del plano del cliente, y el sistema dentro del coche (motor y turbo, tubo, válvula y depósito) |
| `out/tmp/tank.js` | El circuito del turbo con su derivación al depósito y el depósito de titanio en perspectiva con su corte |
| `out/tmp/scn1.js` | Las escenas dibujadas |
| `out/tmp/shots.js` | Los 34 planos y el montaje |
| `src/scenes.js` | Todo lo anterior montado (`./build.sh`) |
| `src/timeline.js`, `src/vo.js` | Tiempos, secciones de la música y mapa de la locución |
| `scripts/clips.json` | Los cinco tramos del vídeo |
| `audio/music.mjs` | Arreglo y diseño sonoro; los instrumentos están en `video/musica/synth.mjs` |
| `scripts/mix.mjs` | Mezcla: voz, música (que baja en los tramos de vídeo) y sonido real del coche |

El vídeo de origen no se sube al repositorio: está en el Drive del cliente y se copia a `assets/clip/focus.mp4`.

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

### 1. Un coche, tres modos
Todo el vídeo cuenta una sola idea: un depósito escondido en un sitio donde nadie mira. Por eso el coche aparece una y otra vez y lo dibujé una sola vez, bien, con tres modos:
- **Sólido:** con la librea, para presentar el coche.
- **Radiografía:** la carrocería en gris translúcido y, dentro, el sistema iluminado. Se puede resaltar una pieza (motor, tubo, válvula o depósito) y apagar las demás.
- **Alambre:** solo el contorno, para el cierre.

El sistema sigue el esquema del cliente (`esquema del deposito secreto del ford para los renders.png`): motor y turbo delante, válvula bajo el pilar A, tubo por el estribo y depósito en el paragolpes trasero. El tubo se traza con una animación de dibujo y el aire corre por él en dos colores:
- **ámbar** cuando entra en el depósito;
- **naranja fuego** cuando vuelve a la admisión.

### 2. El perfil del Focus, calcado del plano del cliente
Este fue el punto que más vueltas dio (ver «Iteraciones»). La versión final está calcada punto a punto del plano de perfil que dibujó el cliente:
- la escala es la batalla real: 627 px del plano = 2.615 mm, o sea 4,17 mm por píxel;
- las ruedas, el suelo, el morro, el parabrisas, el techo, la luneta, la trasera y el alerón de cuello de cisne salen de sus coordenadas;
- también salen del plano las puertas, la línea de cintura, el nervio de hombro, el estribo, las aletas ensanchadas, el faro, la toma inferior con lamas, el retrovisor, la toma del techo y las dos antenas;
- las llantas son de 16 radios con 5 tuercas, como en el plano.

En el plano el morro está a la izquierda; aquí está reflejado para que el coche avance hacia la derecha, que es el sentido de lectura de todos los esquemas del vídeo (del motor, delante, al depósito, detrás).

La librea es la del Focus de 2003 sin ningún rótulo ni logotipo:
- zaga azul marino bajo la cintura;
- bandas azul y amarilla en diagonal detrás de la puerta;
- estría azul sobre el faro;
- estribo gris.

### 3. Una idea por plano
- **El planteamiento:** el título; el Focus de 2003; «la parte trasera», con el depósito que aparece en la radiografía; el tubo de la trasera al motor; «no era una trampa burda»; la zona gris del reglamento.
- **La física del anti-lag:**
  - el circuito del turbo (compresor, intercooler, mariposa, motor y turbina);
  - la sobrepresión que se acumula al levantar el pie;
  - el depósito como «pulmón».
- **El depósito:**
  - el tanque de titanio en perspectiva, con sus soldaduras, tabiques interiores y el corte con el aire dentro;
  - el tubo de 30 mm y unos 4 m;
  - la válvula.
- **El ciclo:**
  - la carga (al levantar, el exceso va al depósito);
  - la descarga (al pisar, la reserva entra de inmediato);
  - las decenas de ciclos por tramo, en una gráfica de presión.
- **La física real:** las dos cifras (45 litros, 4 metros) y luego, cada una cuando la nombra la voz, las cuatro pegas:
  - el volumen que llenar;
  - las pérdidas de carga;
  - las variaciones térmicas;
  - el peso.
- **El debate y la prohibición:**
  - el aire ya había pasado por la brida restrictora;
  - la letra del reglamento frente a su espíritu;
  - los criterios de la FIA;
  - la prohibición;
  - la carrera armamentística.
- **El cierre:** el coche en alambre, «a veces…», el último tramo del vídeo y el logotipo con «Suscríbete».

### 4. El vídeo de Drive: dos marcas de agua
`videofordfocursrs.mp4` es 1080p a 50 fps y lleva **dos** marcas de agua abajo: «ITALIANSUPERCARVIDEO» a la izquierda y «19BOZZY92» a la derecha, entre y = 1040 y 1074. Las quito con un recorte (`crop=1830:1030:45:0`) y vuelvo a escalar a 1600×900, sin difuminar nada encima. Además:
- convertí los tramos a 30 fps para que casen con la animación;
- descarté el final del vídeo (desde el segundo 229): es una pantalla de redes sociales del autor.

Los tramos son:
- la llegada;
- un derrape;
- una curva en un tramo revirado;
- el coche en circuito;
- el final de noche.

En cada tramo suena el audio real del coche:
- 4 dB por debajo del nivel de los primeros vídeos, como pediste en el del Lancia;
- el tramo de la entrada, otros 5 dB más bajo, para no tapar la locución que lee el título.

La música baja 10 dB en los tramos y la voz no se toca.

### 5. Identidad
- **Paleta:** el negro mate de los últimos vídeos, papel, y el ámbar, el naranja y el rojo del logotipo de EVO HERITAGE.
  - Ámbar: lo legal y lo que se mide, y el aire que entra al depósito.
  - Naranja fuego: el aire que vuelve y el anti-lag.
  - Azul: solo el aire frío de la admisión.
  - Los colores de la librea solo aparecen en el coche.
- **Tipografía:** Red Hat Display con tres niveles: etiqueta en mayúsculas espaciadas, titular y apoyo.
- **Rejilla:** margen de 140 px. Los titulares van arriba a la izquierda y el coche o el esquema en los dos tercios inferiores. Las cámaras de cada plano están ajustadas para que nunca se pisen.
- **Entrada:** el logotipo y debajo el título en dos líneas centradas («El tanque secreto que Ford / escondió en el Focus RS»), a la vez que lo lee la voz.
- **Cierre:** el logotipo, con «Suscríbete» pulsado cuando la voz lo dice.

### 6. Música, distinta de las anteriores
Do menor a 80 BPM. El motivo es la carga y la descarga del depósito:
- una campanita que sube nota a nota durante cuatro tiempos (se llena) y baja de golpe (se vacía);
- un pulso grave suave en corcheas con puntillo, como una válvula;
- cuerdas cálidas, pad y piano.

Por capítulos:
- **Física:** armonía más técnica.
- **Debate de la FIA y prohibición:** se oscurece.
- **Cierre:** se abre a Mi bemol.

Los cortes de capítulo llevan su golpe, y los barridos, sus transiciones.

## Qué descarté
- **Difuminar las marcas de agua:** deja una mancha que se nota; el recorte es limpio y apenas pierde encuadre.
- **La pantalla de redes del final del vídeo de Drive** (ver punto 4).
- **Copiar el esquema del cliente tal cual:** lo usé como referencia para colocar las piezas, pero el coche y el sistema están redibujados en código.
- **Rótulos y logotipos en la librea:** ni Ford ni patrocinadores; solo los colores.
- **Diecinueve imágenes:**
  - los esquemas del turbo y del depósito, y la brida: el sistema y el circuito dibujados los sustituyen;
  - los anexos J y K: son escaneos de texto que no se leen en vídeo; el plano de la letra del reglamento lo cuenta mejor;
  - las fotos de asistencia, taller y maletero, y varias de tramos y saltos, que repetían lo que ya contaban las cinco elegidas o los tramos de vídeo.

## Iteraciones
1. **Material:** revisé los dos ZIP de imágenes, descargué el vídeo de Drive, localicé las dos marcas de agua y la pantalla final y elegí cinco tramos.
2. **Locución:** guion en 67 cláusulas y alineación con la toma (sílabas detectadas / guion = 0,87), con la lectura de RS, WRC 03, 2003, 45, anti-lag y World Rally Cars.
3. **Escenas y montaje:** 34 planos con su transición, sincronizados con la voz; revisión de 68 fotogramas en hojas de contactos y comprobación de que ningún instante de la línea de tiempo da error.
4. **Maquetación:** los titulares pisaban el coche en varios planos; bajé las cámaras. Recoloqué etiquetas que se salían del cuadro y, en el circuito, el depósito que tapaba el escape.
5. **El perfil del coche, cuatro veces:**
   1. Primera versión con la cabina demasiado atrás y un capó largo.
   2. Rehecha tras «dibujaste mal el perfil, fíjate bien» y la foto de perfil.
   3. Calcada de la ilustración de perfil puro.
   4. Calcada punto a punto del plano a línea del cliente («haz el render exactamente así»). Con ella reubiqué motor, turbo, tubo y depósito para que encajen en la carrocería nueva y corregí dos encuadres que cambiaron con el coche.
6. **Plano «Física real»:** durante cuatro segundos solo había una etiqueta mientras la voz decía «45 litros… cuatro metros de tubería»; añadí las dos cifras grandes, que dejan paso a la lista.
7. **Render, mezcla y hoja de contactos final.**

## Tiempo total
Unas 2 h 30 min de trabajo, incluidas las cuatro versiones del perfil. Es una estimación: el reloj del contenedor no es fiable para medirlo con exactitud.
