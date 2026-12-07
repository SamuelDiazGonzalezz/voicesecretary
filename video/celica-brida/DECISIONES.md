# La trampa mecánica más brillante de la historia del automovilismo: decisiones de producción

Documental de ingeniería de 8:48 en 16:9 para el canal EVO HERITAGE, sobre la brida retráctil del Toyota Celica GT-Four ST205 de 1995. Usa:
- la locución del cliente (8:43), que empieza leyendo el título;
- 9 de sus 18 imágenes;
- seis tramos de `videotrampacelica.mp4` (Google Drive del cliente): uno al empezar (el Celica acercándose al atardecer), cuatro repartidos por los capítulos y otro al final (el Celica alejándose por la carretera).

Los mecanismos se dibujan y se animan por código, fotograma a fotograma, con una función `seek(t)`. La música, tranquila, de documental, está sintetizada desde cero. No hay `Math.random` sin semilla: todo lo «aleatorio» (las partículas de aire en la tobera, el rayado de corte) es determinista.

**Entrega**

| Archivo | Qué es |
|---|---|
| `out/celica-brida.mp4` | Máster: 1920×1080, 30 fps, H.264 High, AAC 320 kbps, −14 LUFS |
| `out/hoja-de-contactos.jpg` | Un fotograma cada 5 s del máster |
| `out/vo-map.json` | Las 128 cláusulas del guion con su inicio y su fin en la toma |
| `out/tmp/cel.js` | El Celica ST205 de perfil, en milímetros reales, y su radiografía con el turbo y la brida |
| `out/tmp/brida.js` | La brida retráctil en sección (carcasa, casquillo, brida de 34 mm, Belleville, manguera, abrazadera, precinto, calibre, rodete del compresor y flujos), la arandela Belleville y la tobera de flujo estrangulado |
| `out/tmp/scn1.js`, `out/tmp/scn2.js` | Las escenas dibujadas |
| `out/tmp/shots.js` | Los 55 planos y el montaje |
| `src/scenes.js` | Todo lo anterior montado (`./build.sh`) |
| `src/timeline.js`, `src/vo.js` | Tiempos, secciones de la música y mapa de la locución |
| `scripts/clips.json` | Los seis tramos del vídeo |
| `audio/music.mjs` | Arreglo y diseño sonoro; los instrumentos están en `video/musica/synth.mjs` |
| `scripts/mix.mjs` | Mezcla: voz, música (que baja en los tramos de vídeo) y sonido real del coche |

El vídeo de origen no se sube al repositorio: está en el Drive del cliente y se copia a `assets/clip/celica.mp4`.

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

### 1. La pieza protagonista, dibujada como un plano de ingeniería
Todo el vídeo gira alrededor de una sola pieza, así que la dibujé una vez, bien, y la animo con parámetros. Es una sección completa (mitad superior y su simétrica), con el rayado de corte de los planos técnicos. La geometría sale de los esquemas del cliente (el de la época con «three Belleville washers», 34, 50, 55 y 57 mm y los 5 mm de recorrido):
- la carcasa de doble pared, con el labio que hace de asiento;
- el casquillo deslizante con la brida de 34 mm en ámbar, el único elemento en color de marca;
- tres arandelas Belleville en cono alterno, detrás del casquillo;
- la manguera de goma corrugada con su borde rígido segmentado y la abrazadera, cuyo tornillo gira al apretar;
- el precinto de la FIA con su alambre;
- el rodete del compresor girando;
- el calibre pasa / no pasa.

Con la misma función se cuenta toda la historia, sin cambiar de dibujo:
- **Legal:** sin manguera, los muelles empujan la brida hacia delante.
- **Trampa:** al apretar la abrazadera, el borde rígido empuja el conjunto 5 mm, las Belleville se comprimen (se tiñen de rojo) y se abre la ranura anular. Por ella entra el aire extra, en rojo, mientras el aire legal pasa en azul por la garganta.
- **Inspección:** se afloja la abrazadera, se retira el tubo, la brida vuelve con un «clic» y entra el calibre.
- **Desgaste:** la brida no retorna del todo y queda una holgura acotada.
- **El comisario:** la empuja a mano y cede.
- **París:** la pieza desmontada en despiece.

### 2. Un Celica ST205 que se reconozca
Después de tus referencias corregí el perfil. El primero parecía un sedán: techo largo, cola baja y alerón pequeño. El ST205 tiene:
- un techo corto y alto que cae en una luneta muy tendida (fastback);
- una cola más alta y corta;
- un alerón grande sobre placas laterales altas, casi a la altura del techo;
- un morro redondo con el abultamiento de los faros;
- la ventanilla trasera afilada que acaba en punta sobre la rueda trasera;
- aletas ensanchadas y llantas de seis radios.

La librea Castrol (el barrido rojo y verde de la aleta trasera y la coma roja que rodea el faro) va sin ningún logotipo. Las medidas parten de las reales: batalla de 2.540 mm, unos 4,42 m de largo y 1,3 m de alto.

### 3. Una idea por plano
- **La física:**
  - de Grupo B a Grupo A;
  - los 600 CV que la brida corta;
  - el recorrido del aire (filtro → brida → compresor → intercooler → motor);
  - el agujero que se cierra de 38 a 34 mm;
  - una tobera con Mach 1 en la garganta;
  - la curva de caudal que se aplana («ni una molécula más»).
- **Los números:**
  - el círculo de 34 mm con π · 17² = 907,9 mm²;
  - el anillo de la ranura que suma más de un 25 %;
  - el círculo discontinuo de 39-40 mm equivalente;
  - la presión de soplado que se mantiene arriba;
  - el +50 CV con la curva de par.
- **La historia:**
  - el protocolo en tres pasos;
  - las barras de velocidad punta;
  - el 3 de noviembre en París;
  - la sanción de 1995 y 1996 en una línea de tiempo;
  - «tolerancias micrométricas, muelles de disco y pura astucia física».

### 4. El vídeo de Drive
`videotrampacelica.mp4` es 1080p y **no lleva marca de agua** abajo a la derecha. Sí tiene dos cosas que evité:
- **Rótulos propios** al principio («TOYOTA CELICA GT-FOUR Group A», entre los segundos 7 y 16).
- **Los teléfonos** del cartel «FOR SALE» de las ventanillas.

El primer montaje usaba un derrape en el que se leían esos números; lo cambié por el Celica acercándose de frente. Los tramos son:
- la llegada al atardecer;
- el coche que se acerca;
- el vano motor con el conducto de admisión dorado;
- dos tomas a bordo;
- la salida por la carretera.

En cada tramo suena el audio del propio vídeo, 4 dB por debajo del nivel de los vídeos anteriores (como pediste en el del Lancia). El de la entrada va otros 5 dB más bajo para no tapar la locución.

### 5. Identidad
- **Paleta:** el negro mate de los últimos vídeos, papel, y el rojo, naranja y ámbar del logotipo de EVO HERITAGE.
  - Ámbar: la brida, lo legal y lo que se mide.
  - Rojo: la trampa (el aire extra, las Belleville comprimidas y la sanción).
  - Azul: solo el aire legal.
- **Tipografía:** Red Hat Display con tres niveles: etiqueta en mayúsculas espaciadas, titular y apoyo.
- **Rejilla:** margen de 140 px. Los titulares, arriba a la izquierda, y la pieza en los dos tercios inferiores, para que nunca se pisen.
- **Entrada:** el logotipo y debajo el título en dos líneas centradas, a la vez que lo lee la voz.
- **Cierre:** el logotipo, «Suscríbete» pulsado cuando la voz lo dice y la pregunta del guion.

### 6. Música, distinta de las anteriores
Sol menor a 72 BPM. El motivo sale de «digna de un relojero»: un tic-tac de campanita y pizzicato en corcheas muy suaves, como el escape de un reloj, bajo un piano que canta y cuerdas cálidas.
- **Cataluña:** el pulso se vuelve grave.
- **París:** se oscurece.
- **Cierre:** se abre a Si bemol.

Los sonidos están sincronizados con la pieza: la abrazadera que se aprieta y se afloja, el «clic» de la brida, el aire por la ranura y la descalificación.

## Qué descarté
- **Tramos del vídeo con teléfonos legibles o con rótulos ajenos** (ver punto 4).
- **La gráfica del banco de potencia** (`dinamometro`): es de otro motor y lleva marcas de terceros; preferí dibujar la presión de soplado y el par con lo que dice el guion.
- **Copiar el esquema de la época tal cual:** lo usé como referencia para la geometría, pero la pieza está redibujada entera en código.
- **Poner caras a Kankkunen y Auriol:** no hay fotos suyas identificables; sus nombres van sobre fotos del Celica de 1995 y sobre una toma a bordo.
- **Citas literales que el guion no da:** la frase de Mosley va entre comillas tal como la resume el guion. La postura de Toyota va como «según Toyota…», no como cita.
- **Nueve imágenes:**
  - el banco de potencia, el motor suelto, la foto de las arandelas y los tres esquemas (la pieza dibujada los sustituye);
  - dos fotos de saltos y la del Subaru, que repetían lo que ya contaban otras.

## Iteraciones
1. **Material:** revisé el ZIP, descargué el vídeo de Drive, comprobé que no tiene marca de agua y localicé los tramos con rótulos o teléfonos.
2. **Locución:** guion en 128 cláusulas y alineación con la toma (sílabas detectadas / guion = 0,94), con la lectura de 34, 907,9, 3S-GTE, ST205…
3. **La brida:** primera sección completa y comprobación de los cinco estados (legal, trampa, sin manguera con calibre, despiece y flujos).
4. **El coche:**
   - **Primera versión:** parecía un sedán.
   - **Tras tus referencias:** techo corto, luneta tendida, cola alta, alerón grande con placas laterales, morro redondo, ventanilla trasera en punta y llantas de seis radios.
5. **Planos:** escribí los 55 planos y comprobé la línea de tiempo entera sin errores.
6. **Primera revisión (110 fotogramas):**
   - la brida se salía del encuadre o pisaba los títulos en diez planos; rehice las cámaras para que la pieza viva en los dos tercios inferiores;
   - «30 años» y «Sofisticada · Elegante · Audaz» se solapaban;
   - los textos de 1995 y 1996 se montaban;
   - un plano se quedaba sin texto durante nueve segundos;
   - el tramo del derrape tenía teléfonos legibles.
7. **Segunda revisión** de los planos corregidos.
8. **Música, render, mezcla y hoja de contactos final.**

## Tiempo total
Alrededor de 1 h 25 min desde el encargo:
- 10 min de material y alineación;
- 30 min de la brida, el Celica (y su corrección con tus referencias) y los 55 planos;
- 10 min de revisión y correcciones (dos pasadas de fotogramas sueltos);
- 5 min de música;
- 30 min de render, mezcla y revisión de la hoja de contactos.

## Material de terceros
- **Fotografías y esquemas:** los proporcionó el cliente (`videotoyota.zip`).
- **Vídeo:** el cliente lo dejó en su Google Drive (`videotrampacelica.mp4`).
- **Logotipo:** EVO HERITAGE, del cliente.
- **Locución:** la generó el cliente (ElevenLabs).
- **Fuente:** Red Hat Display, de Red Hat (SIL Open Font License).
