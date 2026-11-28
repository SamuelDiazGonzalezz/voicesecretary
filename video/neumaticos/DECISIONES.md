# La evolución de los neumáticos en el rally: decisiones de producción

Documental de ingeniería de 8:12 en 16:9 sobre el neumático de rally, para el canal EVO HERITAGE. Usa:
- la locución del cliente (8:05);
- 15 de sus 16 imágenes;
- seis tramos de `videocentralita.mp4` (Google Drive del cliente) que **no** salen en el vídeo de las centralitas, uno de ellos al empezar y otro al final, como pidió.

Los mecanismos se dibujan y se animan por código, fotograma a fotograma, con una función `seek(t)`. La música, tranquila, de documental, está sintetizada desde cero. No hay `Math.random` sin semilla: todo lo «aleatorio» (grava, barro, burbujas, clavos, enlaces moleculares) sale de un generador con semilla.

**Entrega**

| Archivo | Qué es |
|---|---|
| `out/neumaticos.mp4` | Máster: 1920×1080, 30 fps, H.264 High, AAC 320 kbps, −14 LUFS |
| `out/hoja-de-contactos.jpg` | Un fotograma cada 5 s del máster |
| `out/vo-map.json` | Las 107 cláusulas del guion con su inicio y su fin en la toma |
| `out/tmp/tyre.js` | Los componentes nuevos de este vídeo (neumático en 3D, sección por capas, lonas, malla, huella, microvista…) |
| `out/tmp/shots.js` | Los 59 planos y el montaje |
| `src/scenes.js` | Todo lo anterior montado (desde `out/tmp/*.js`) |
| `src/timeline.js`, `src/vo.js` | Tiempos, secciones de la música y mapa de la locución |
| `scripts/clips.json` | Los seis tramos del vídeo |
| `audio/music.mjs` | Arreglo y diseño sonoro; los instrumentos están en `video/musica/synth.mjs` |
| `scripts/mix.mjs` | Mezcla: voz, música (que baja en los tramos de vídeo) y sonido real de los coches |

El vídeo de origen no se sube al repositorio: está en el Drive del cliente y se copia a `assets/clip/rally.mp4`.

Para reproducirlo todo:
1. `ffmpeg -i vo/take.mp3 -ac 1 -ar 16000 vo/take16.wav`
2. `python3 -I scripts/align.py vo/take16.wav vo/guion.txt out/vo-map.json`
3. `node scripts/vo-js.mjs`
4. `npm run images`
5. `npm run music`
6. `node scripts/render.mjs`
7. `npm run mix`
8. `npm run contact`

---

## Qué decidí y por qué

### 1. Un neumático que se puede abrir
El guion promete «desmontar los compuestos y analizar la arquitectura de las carcasas». La pieza central es una **sección transversal del neumático montado**, dibujada por capas reales y con física:
- banda de rodadura con su dibujo (tacos y huecos), cinturón de aramida, dos cinturones de acero, carcasa, flancos con refuerzo de aramida, revestimiento interior estanco, talones con el núcleo de alambre y la llanta con sus pestañas;
- **vista explosionada:** las capas se separan y se rotulan una a una;
- la misma función enseña, cambiando parámetros:
  - la carcasa diagonal que cede ante la torsión y se calienta;
  - el flanco reforzado que recibe una piedra a 140 km/h y vuelve a su forma;
  - el gran perfil de tierra que «respira» como primer elemento de la suspensión;
  - la roca que deforma la cima;
  - el pinchazo por pellizco (la llanta aplasta la goma contra la piedra);
  - la mousse que sigue sosteniendo la rueda cuando la presión cae a cero;
  - las lonas rediseñadas de los Rally1, que evitan que el flanco colapse.
- **Neumático en 3D:** rueda con su banda de tacos, flanco y llanta en proyección axonométrica, girando, con la banda calculada celda a celda.

### 2. Cada capítulo con su mecanismo
- **Huella de contacto:** la rueda se aplasta sobre el suelo y la huella aparece en planta, «lo que la palma de una mano».
- **Circuito frente a rally:** un circuito liso, y después la misma rueda sobre hielo negro, asfalto hirviendo y grava suelta.
- **Carcasa diagonal frente a radial:** lonas cruzadas frente a hilos a 90°.
- **Deriva lateral:** la llanta gira con el volante y la huella (y el coche) la siguen con retraso.
- **Evacuación:**
  - el dibujo de calle se llena de barro y la rueda queda lisa;
  - los tacos atraviesan la capa blanda hasta la compacta;
  - los huecos de vaciado expulsan el barro hacia los lados.
- **Grupo B:** la malla de aramida y acero trenzado tejiéndose (por encima, por debajo), y la misma malla dentro de los flancos y la cima.
- **Clavos:** taco en sección con un clavo de tungsteno de 20 mm que perfora el hielo y lo agrieta, con el agarre lateral. La comparación con el F1 se muestra con barras sin cifras, porque el guion no da números.
- **Era moderna:**
  - la gama del súper blando al duro;
  - el tramo seco que se inunda a mitad;
  - el **grooving:** la cuchilla calefactada talla canales fila a fila;
  - el aquaplaning: la cuña de agua levanta la rueda, y con canales el agua sale por ellos;
  - **adhesión molecular en microvista:** la goma baja y se amolda a la rugosidad del asfalto, con sus cadenas de polímero y los puntos de adhesión.
- **Tierra:**
  - llanta de 18″ frente a la de 15″ con el mismo diámetro exterior, para que se vea cuánto perfil gana;
  - el neumático y la suspensión como muelles en serie;
  - el salto a 160 km/h con la roca oculta;
  - el flanco que se lleva casi toda la energía (barras de flanco, llanta y trapecios, sin cifras).
- **Degradación:**
  - el taco que se lija contra la grava;
  - la ventana de 90-110 °C;
  - **los puentes de azufre del vulcanizado que se rompen con el calor** (desvulcanización);
  - el blistering, con burbujas bajo la superficie y tacos que se desprenden en jirones;
  - los sensores de las válvulas con el aviso al piloto (interfaz genérica, colores del canal).
- **Rally1:**
  - el coche con la batería y +100 kilos;
  - el círculo de fricción que crece;
  - las lonas de aramida que dejan de colapsar;
  - caucho natural certificado y materiales renovables.
- **Cierre:** las cuatro huellas de contacto en el coche, de la goma de calle a la aramida, y «gestionar la fricción».

### 3. El vídeo de Drive, sin repetir
Comparé uno a uno los tramos usados en el vídeo de las centralitas (037, Escort a los 31 s, Quattro, el tramo nocturno, Impreza, Puma y C3) y elegí otros distintos:
- **al empezar:** el Volkswagen Polo con camuflaje cebra (0:00 del original), bajo «De nada sirve tener un motor de 500 caballos…»;
- un Ford Escort blanco (7:00) para «neumáticos derivados de la calle», a cámara lenta;
- un **Lancia Delta S4 Martini** (3:09) para el Grupo B;
- un **Mitsubishi Lancer Evo** derrapando (7:08) para el compuesto de asfalto;
- un Fiat 131 amarillo a cámara lenta (0:51) para el desgaste;
- **al final:** el **Audi Sport Quattro S1** (5:34) para «Solemos mirar los alerones…».

**Marca de agua «PALBO»:** igual que en las centralitas, solo uso el cuadro por encima de y = 958, así que la esquina inferior derecha no aparece nunca. Además, recorté el principio o el final de dos tramos (Escort y S1) donde había un cambio de plano o personas cruzando delante.

**Sonido real:** en cada tramo suena el audio del propio vídeo. La música baja unos 10 dB y la voz no se toca.

### 4. Identidad
- **Tipografía y rejilla:** Red Hat Display y la rejilla de la serie (margen de 140 px). Texto a la izquierda y mecanismo a la derecha.
- **Colores con significado:**
  - **amarillo = aramida, agarre y datos**;
  - **gris acero = cinturones, clavos y llanta**;
  - **azul = aire, agua e hielo**;
  - **naranja y rojo = calor, desgaste y daño**;
  - **marrón = barro y tierra**.
- **Capítulos:** cada época abre con una foto y la regla inferior de fechas (años 60, 70, 80, 90, WRC y Rally1).

### 5. Música, distinta de las anteriores
En **Re mayor a 84 BPM**:
- el motivo es un **«rodar»**, un ostinato de piano en tresillos que sube y baja por el acorde como una rueda que gira (dos tiempos en la narración, el compás entero en las partes técnicas);
- pads cálidos, contrabajo largo y una nota de melodía por compás;
- campana grave en las partes técnicas y un crecimiento de cuerdas en cada época;
- **diseño sonoro sincronizado:** la sección que se despieza, la piedra contra el flanco, el clavo que entra en el hielo, la cuchilla que talla, el aterrizaje del salto, la roca, los +100 kilos y el botón de suscribirse.

---

## Qué descarté

- **La imagen de telemetría con «Sonoma Raceway»:** es de un circuito y de una interfaz de terceros. Los sensores de temperatura los dibujé yo, con los colores del canal.
- **Cifras inventadas:** solo aparecen las del guion (500 CV, 50 m, 140 km/h, 20 mm, 30 grados, 40.000 km, 18 y 15 pulgadas, 160 km/h, 90-110 °C, 3,9 kWh, 100 kilos). El agarre del F1 frente a los clavos, el reparto de energía en el golpe y las propiedades de los compuestos van sin números.
- **Partículas de relleno:** cada punto en pantalla es algo: grava, barro, clavos, gotas de lluvia, burbujas del blistering o enlaces moleculares.
- **Interfaces de marcas reales:** la monitorización es genérica. Michelin, Dunlop y Pirelli solo aparecen como texto, porque las nombra el guion, o en las fotos del cliente.

---

## Iteraciones

1. **Material:**
   - el vídeo ya estaba descargado del Drive (videocentralita.mp4, 7:27);
   - revisé de nuevo los tramos que no usé en las centralitas, a 2 fotogramas por segundo, y extraje los seis elegidos;
   - revisé cada uno al principio, en medio y al final.
2. **Guion y alineación:** 107 cláusulas, 2.652 sílabas detectadas frente a 2.748 del guion.
3. **Comprobación automática:** al montar, dos funciones se llamaban igual (la sección de freno del vídeo de los frenos y la del neumático); renombré la del neumático. Después recorrí toda la línea de tiempo cada 0,37 s: sin errores.
4. **v0, dos fotogramas por plano (116).** Corregí:
   - **la rueda de perfil**, que tenía dientes de sierra en lugar de tacos: ahora es una silueta redonda con ranuras, flanco con nervio y llanta de diez radios;
   - **el dibujo de calle**, que no se veía; y el barro que lo cubre hasta dejar la huella lisa;
   - **la malla de aramida**, que pisaba el titular;
   - **la vista explosionada**, con los rótulos fuera del cuadro;
   - **el clavo**, demasiado pequeño;
   - **el grooving**, que repetía el título dos planos seguidos;
   - **la ventana de temperatura**, que empezaba sin título;
   - **el blistering**, que era un bloque naranja: ahora es goma oscura con la superficie caliente;
   - **el coche lateral**, demasiado bajo de techo, con la batería mal colocada.
5. **v1:** volví a revisar los 116 fotogramas y corregí el rótulo del círculo de fricción y las cotas del desgaste.
6. **Render** a 60 fps por tramos de 60 s (con reintento), mezcla, hoja de contactos y revisión del máster.

## Tiempo total

Unas 4 horas y media desde el encargo:
- 30 min de material y alineación;
- 1 h 45 min de los componentes y los 59 planos;
- 40 min de revisión y correcciones;
- 15 min de música y mezcla;
- unos 60 min de render.

## Material de terceros

- **Fotografías:** las proporcionó el cliente (`video_neumaticos_iamgenes.zip`).
- **Vídeo de tramos:** el cliente lo dejó en su Google Drive (`videosevoheritage/videocentralita.mp4`). Su marca de agua queda fuera del encuadre.
- **Logotipo:** EVO HERITAGE, del cliente.
- **Locución:** la generó el cliente (ElevenLabs).
- **Fuente:** Red Hat Display, de Red Hat (SIL Open Font License).
